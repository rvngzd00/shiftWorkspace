import { NextResponse } from 'next/server'
import {
  randomBytes,
  randomUUID,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import { z } from 'zod'
import {
  database,
  records,
  publicData,
  transaction,
  limit,
  cleanup,
  digest,
} from '../../../lib/store'
import {
  schemas,
  quote,
  mutation,
  validId,
  languages,
} from '../../../lib/schema'
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function read(req) {
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return null
  const reader = req.body?.getReader()
  if (!reader) return null
  let size = 0,
    chunks = []
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > 65536) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString())
  } catch {
    return null
  }
}
function verify(input, hash) {
  if (
    typeof input !== 'string' ||
    input.length > 256 ||
    !hash?.match(/^[0-9a-f]{32}:[0-9a-f]{128}$/)
  )
    return false
  const [salt, expected] = hash.split(':')
  return timingSafeEqual(
    scryptSync(input, salt, 64),
    Buffer.from(expected, 'hex'),
  )
}
async function handle(req, context) {
  const path = (await context.params).path
  const url = path.join('/'),
    method = req.method,
    origin = req.headers.get('origin')
  const publicRoute = url === 'quotes' || url === 'public/content'
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Origin' }
  if (publicRoute && origin && origin === process.env.WEB_ORIGIN)
    Object.assign(headers, {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
    })
  const send = (data, status = 200) =>
    NextResponse.json(data, { status, headers })
  const error = (status, code, fieldErrors = []) =>
    send({ code, fieldErrors }, status)
  const invalid = (result) =>
    error(
      400,
      'validation',
      result?.error?.issues.map((v) => v.path.join('.')),
    )
  const limited = () => error(429, 'rate_limit')
  const unavailable = () => error(503, 'unavailable')
  if (
    method !== 'GET' &&
    (!origin ||
      origin !==
        (publicRoute ? process.env.WEB_ORIGIN : process.env.ADMIN_ORIGIN))
  )
    return error(403, 'origin')
  if (method === 'OPTIONS') return send({})
  try {
    const db = database()
    cleanup(db)
    if (url === 'health' && method === 'GET') return send({ ok: true })
    if (url === 'public/content' && method === 'GET') {
      const lang = req.nextUrl.searchParams.get('locale') || 'lv'
      if (!Object.hasOwn(languages, lang)) return invalid()
      return send(publicData(db, lang))
    }
    if (url === 'quotes' && method === 'POST') {
      if (process.env.QUOTES_ENABLED !== 'true') return unavailable()
      if (limit(db, 'intake', 30)) return limited()
      const key = req.headers.get('idempotency-key')
      const result = quote.safeParse(await read(req))
      if (!result.success || !z.uuid().safeParse(key).success)
        return invalid(result)
      const q = result.data,
        payload = JSON.stringify(q),
        fingerprint = digest(payload)
      return transaction(db, () => {
        const old = db
          .prepare('SELECT id,fingerprint FROM quotes WHERE nonce=?')
          .get(key)
        if (old)
          return old.fingerprint === fingerprint
            ? send({ id: old.id, status: 'received' }, 201)
            : error(409, 'duplicate_key')
        const enabled = publicData(db, q.locale).services
        if (
          !q.serviceIds.every((id) =>
            enabled.some(
              (s) => s.id === id && s.vehicleTypes.includes(q.vehicleType),
            ),
          )
        )
          return error(400, 'validation', ['serviceIds'])
        if (limit(db, 'sender:' + digest(q.contact[q.contact.method]), 4))
          return limited()
        const id = randomUUID()
        db.prepare('INSERT INTO quotes VALUES (?,?,?,?,?,?)').run(
          id,
          payload,
          'received',
          Date.now(),
          key,
          fingerprint,
        )
        return send({ id, status: 'received' }, 201)
      })
    }
    const hash = process.env.ADMIN_HASH,
      identity = digest(hash || '')
    const token = digest(req.cookies.get('shift_session')?.value || '')
    const cookie = {
      sameSite: 'strict',
      secure: process.env.SECURE_COOKIE !== 'false',
      httpOnly: true,
      path: '/',
    }
    if (url === 'login' && method === 'POST') {
      if (limit(db, 'login', 10)) return limited()
      const input = await read(req)
      if (!verify(input?.password, hash)) return error(401, 'login')
      const secret = randomBytes(32).toString('hex')
      db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(
        digest(secret),
        identity,
        Date.now() + 8 * 3600000,
      )
      const r = send({ ok: true })
      r.cookies.set('shift_session', secret, { ...cookie, maxAge: 28800 })
      return r
    }
    const authorized =
      !!hash &&
      !!db
        .prepare(
          'SELECT 1 FROM sessions WHERE token=? AND identity=? AND expires>?',
        )
        .get(token, identity, Date.now())
    if (url === 'session' && method === 'GET') return send({ authorized })
    if (!authorized) return error(401, 'unauthorized')
    if (url === 'logout' && method === 'POST') {
      db.prepare('DELETE FROM sessions WHERE token=?').run(token)
      const r = send({ ok: true })
      r.cookies.set('shift_session', '', { ...cookie, maxAge: 0 })
      return r
    }
    const audit = (action, subject) =>
      db
        .prepare('INSERT INTO audit VALUES(?,?,?)')
        .run(action, subject, Date.now())
    if (url === 'admin/content' && method === 'GET') return send(records(db))
    if (url === 'admin/audit' && method === 'GET')
      return send(
        db.prepare('SELECT * FROM audit ORDER BY created DESC LIMIT 100').all(),
      )
    if (url === 'admin/quotes' && method === 'GET')
      return send(
        db
          .prepare('SELECT id,status,created FROM quotes ORDER BY created DESC')
          .all(),
      )
    const [admin, resource, group, id] = path
    if (admin === 'admin' && resource === 'quotes' && path.length === 3) {
      const row = db
        .prepare('SELECT id,status,created,payload FROM quotes WHERE id=?')
        .get(group)
      if (!row) return error(404, 'missing')
      if (method === 'GET')
        return send({ ...row, payload: JSON.parse(row.payload) })
      if (method === 'PATCH') {
        const input = z
          .strictObject({ status: z.enum(['received', 'contacted', 'closed']) })
          .safeParse(await read(req))
        if (!input.success) return invalid(input)
        db.prepare('UPDATE quotes SET status=? WHERE id=?').run(
          input.data.status,
          group,
        )
        audit(input.data.status, group)
        return send(input.data)
      }
    }
    if (
      admin === 'admin' &&
      resource === 'content' &&
      path.length === 4 &&
      validId(group, id)
    ) {
      if (method === 'GET') {
        const row = records(db).find((r) => r.category === group && r.id === id)
        return row ? send(row) : error(404, 'missing')
      }
      if (['PUT', 'DELETE'].includes(method)) {
        const parsed = (
          method === 'PUT'
            ? mutation
            : z.strictObject({ version: z.int().positive() })
        ).safeParse(await read(req))
        if (!parsed.success) return invalid(parsed)
        const { data, version, approved, ownerApproved } = parsed.data
        return transaction(db, () => {
          const row = db
            .prepare('SELECT version FROM records WHERE category=? AND id=?')
            .get(group, id)
          if ((row?.version || 0) !== version) return error(409, 'version')
          if (method === 'DELETE') {
            db.prepare('DELETE FROM records WHERE category=? AND id=?').run(
              group,
              id,
            )
            audit('delete', group + '/' + id)
            return send({ ok: true })
          }
          const result = schemas[group].safeParse(data)
          if (!result.success) return invalid(result)
          if (
            group === 'services' &&
            id !== 'wash' &&
            data.vehicleTypes.includes('motorcycle')
          )
            return invalid()
          if (
            approved &&
            (!ownerApproved || (group === 'gallery' && !data.cleared))
          )
            return error(400, 'approval')
          if (approved && group === 'projects') {
            const gallery = records(db, true).filter(
              (r) => r.category === 'gallery' && r.data.cleared,
            )
            if (!data.assetIds.every((a) => gallery.some((g) => g.id === a)))
              return error(400, 'rights')
          }
          db.prepare(
            'INSERT INTO records VALUES (?,?,?,?,?,?,?) ON CONFLICT(category,id) DO UPDATE SET data=excluded.data,approved=excluded.approved,ownerApproved=excluded.ownerApproved,version=excluded.version,updated=excluded.updated',
          ).run(
            group,
            id,
            JSON.stringify(result.data),
            +approved,
            +ownerApproved,
            version + 1,
            Date.now(),
          )
          audit(approved ? 'approve' : 'draft', group + '/' + id)
          return send({ version: version + 1 }, version ? 200 : 201)
        })
      }
    }
    return error(404, 'missing')
  } catch {
    return unavailable()
  }
}
export {
  handle as GET,
  handle as POST,
  handle as PUT,
  handle as PATCH,
  handle as DELETE,
  handle as OPTIONS,
}
