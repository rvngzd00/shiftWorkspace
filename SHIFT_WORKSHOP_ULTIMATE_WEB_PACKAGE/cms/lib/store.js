import { DatabaseSync } from 'node:sqlite'
import { createHash } from 'node:crypto'
import { seed, schemas } from './schema'
export const digest = (value) =>
  createHash('sha256').update(value).digest('hex')
export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = fn()
    db.exec('COMMIT')
    return result
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}
export function database() {
  if (globalThis.shiftStore) return globalThis.shiftStore
  const db = new DatabaseSync(process.env.DB_PATH || 'shift.sqlite')
  db.exec(
    'PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA secure_delete=ON',
  )
  transaction(db, () => {
    if (db.prepare('PRAGMA user_version').get().user_version === 0) {
      db.exec(`
 CREATE TABLE records (category TEXT,id TEXT,data TEXT,approved INTEGER,ownerApproved INTEGER,version INTEGER,updated INTEGER,PRIMARY KEY(category,id));
 CREATE TABLE sessions (token TEXT PRIMARY KEY,identity TEXT,expires INTEGER);
 CREATE TABLE quotes (id TEXT PRIMARY KEY,payload TEXT,status TEXT,created INTEGER,nonce TEXT UNIQUE,fingerprint TEXT);
 CREATE TABLE audit (action TEXT,subject TEXT,created INTEGER);
 CREATE TABLE limits (name TEXT PRIMARY KEY,expires INTEGER,hits INTEGER);
 PRAGMA user_version=1;`)
      const stmt = db.prepare('INSERT INTO records VALUES (?,?,?,0,0,1,?)')
      seed((type, id, data) =>
        stmt.run(
          type,
          id,
          JSON.stringify(schemas[type].parse(data)),
          Date.now(),
        ),
      )
    }
  })
  globalThis.shiftStore = db
  return db
}
export function cleanup(db) {
  const days = Number(process.env.RETENTION_DAYS || 30)
  if (!Number.isInteger(days) || days < 1) throw Error('Invalid retention')
  const now = Date.now()
  db.prepare('DELETE FROM quotes WHERE created<?').run(now - days * 86400000)
  db.prepare('DELETE FROM sessions WHERE expires<?').run(now)
  db.prepare('DELETE FROM limits WHERE expires<?').run(now)
  db.prepare('DELETE FROM audit WHERE created<?').run(now - 90 * 86400000)
}
export function limit(db, name, max) {
  const { hits } = db
    .prepare(
      'INSERT INTO limits VALUES(?,?,1) ON CONFLICT(name) DO UPDATE SET hits=hits+1 RETURNING hits',
    )
    .get(name, Date.now() + 60000)
  return hits > max
}
export function records(db, approved = false) {
  return db
    .prepare(
      'SELECT * FROM records' +
        (approved ? ' WHERE approved=1 AND ownerApproved=1' : '') +
        ' ORDER BY rowid',
    )
    .all()
    .map((row) => ({
      ...row,
      approved: !!row.approved,
      ownerApproved: !!row.ownerApproved,
      data: JSON.parse(row.data),
    }))
}
export function publicData(db, lang) {
  const list = records(db, true)
  const group = (k) => list.filter((r) => r.category === k)
  const get = (k, id = 'main') => group(k).find((r) => r.id === id)?.data
  const localized = (data) => ({
    title: data.title[lang],
    description: data.description[lang],
  })
  const contact = get('contact'),
    hours = get('hours')
  return {
    strings: get('translations', lang) || null,
    services: group('services').map(({ id, data }) => ({
      id,
      ...localized(data),
      vehicleTypes: data.vehicleTypes,
      price: data.price ? { cents: data.price.cents, currency: 'EUR' } : null,
    })),
    projects: group('projects').map(({ id, data }) => ({
      id,
      ...localized(data),
      date: data.date,
      source: data.source,
      gallery: data.assetIds
        .map((a) => get('gallery', a))
        .filter((g) => g?.cleared)
        .map((g) => ({ path: g.localPath, kind: g.kind, alt: g.alt[lang] })),
    })),
    contact:
      contact && hours
        ? {
            phone: contact.phone,
            instagram: contact.instagram,
            postcode: contact.postcode,
            address: contact.address[lang],
            hours: hours.description[lang],
          }
        : null,
    seo: get('seo') ? localized(get('seo')) : null,
    updatedAt: Math.max(0, ...list.map((r) => r.updated)),
  }
}
