import { chromium, request } from 'playwright'
import { randomBytes, randomUUID, scryptSync } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = mkdtempSync(join(tmpdir(), 'shift-')),
  password = randomBytes(28).toString('hex'),
  salt = randomBytes(16).toString('hex')
const base = 'http://127.0.0.1:3086',
  web = 'http://127.0.0.1:5186'
const env = {
  ...process.env,
  ADMIN_HASH: salt + ':' + scryptSync(password, salt, 64).toString('hex'),
  ADMIN_ORIGIN: base,
  WEB_ORIGIN: web,
  DB_PATH: join(dir, 'test.sqlite'),
  SECURE_COOKIE: 'false',
  NEXT_TELEMETRY_DISABLED: '1',
}
const api = await request.newContext({ baseURL: base }),
  browser = await chromium.launch({ channel: 'chrome' })
let server, frontend
async function start(live) {
  server = spawn(
    process.execPath,
    [
      'node_modules/next/dist/bin/next',
      'start',
      '-H',
      '127.0.0.1',
      '-p',
      '3086',
    ],
    {
      cwd: '../cms',
      env: { ...env, QUOTES_ENABLED: String(live) },
      stdio: 'inherit',
    },
  )
  for (let i = 0; i < 60; i++) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    if (server.exitCode !== null) throw Error('server failed')
    const r = await api.get('/api/health').catch(() => null)
    if (r) {
      assert.equal(r.status(), 200)
      return
    }
  }
  throw Error('startup')
}
async function call(path, method = 'GET', data, status = 200, headers = {}) {
  const res = await api.fetch('/api/' + path, {
    method,
    headers: { Origin: base, ...headers },
    data,
  })
  const payload = await res.json()
  assert.equal(
    res.status(),
    status,
    path + ' unexpected status ' + res.status() + ' ' + (payload.code || ''),
  )
  return payload
}
const live = { Origin: web, 'Idempotency-Key': randomUUID() }
const input = {
  locale: 'lv',
  makeModel: 'DEMO',
  condition: 'normal',
  vehicleType: 'car',
  serviceIds: ['wash'],
  contact: { name: 'Example', method: 'email', email: 'qa@example.invalid' },
  consent: true,
}
const post = (q, status = 400, h = {}) =>
  call('quotes', 'POST', q, status, {
    ...live,
    'Idempotency-Key': randomUUID(),
    ...h,
  })
try {
  await start(false)
  await call('admin/content', 'GET', undefined, 401)
  await call('admin/quotes', 'GET', undefined, 401)
  await call('login', 'POST', { password: 'invalid' }, 401)
  await call('login', 'POST', { password: 'invalid' }, 403, {
    Origin: 'https://example.invalid',
  })
  await post(input, 503)
  assert.equal((await call('public/content')).services.length, 0)
  console.log(
    'PASS anonymous denial, bad credentials, origin, intake disabled, draft-only seed',
  )
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const res = await page.goto(base)
  assert.match(res.headers()['x-robots-tag'], /noindex/)
  await page.waitForLoadState('networkidle')
  await page.locator('header select').selectOption('1')
  await page.locator('input').fill(password)
  await page.locator('form button').click()
  await page.locator('aside button').nth(1).click()
  const desc = page.locator('textarea[lang=en]').nth(1)
  await desc.waitFor()
  await page.screenshot({
    path: 'evidence/redesign/final/cms.png',
    fullPage: true,
  })
  await desc.fill('QA only')
  await page.locator('section .primary').click()
  await page.getByText('Saved', { exact: true }).waitFor()
  assert(
    (await page.context().cookies()).some(
      (c) => c.httpOnly && c.sameSite === 'Strict',
    ),
  )
  await page.locator('header button').click()
  await page.locator('form').waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS browser sign-in, session cookie, language, edit draft, sign-out, no page/console errors',
  )
  await call('login', 'POST', { password })
  const rows = await call('admin/content')
  assert.equal(rows.length, 14)
  const wash = rows.find((r) => r.id === 'wash')
  assert.equal(wash.data.description.en, 'QA only')
  const publish = (row, version = row.version) => ({
    data: row.data,
    version,
    approved: true,
    ownerApproved: true,
  })
  const url = 'admin/content/services/'
  await call(
    url + 'wash',
    'PUT',
    { ...publish(wash), ownerApproved: false },
    400,
  )
  await call(
    url + 'wash',
    'PUT',
    { ...publish(wash), data: { ...wash.data, price: 10 } },
    400,
  )
  const gallery = {
    data: {
      localPath: '/media/test.webp',
      kind: 'actual',
      source: 'qa',
      alt: { en: 'test', ru: 'тест', lv: 'tests' },
      rights: 'qa',
      cleared: false,
    },
    version: 0,
    approved: true,
    ownerApproved: true,
  }
  await call('admin/content/gallery/test', 'PUT', gallery, 400)
  await call(
    'admin/content/gallery/test',
    'PUT',
    { ...gallery, approved: false, ownerApproved: false },
    201,
  )
  await call('admin/content/gallery/test', 'DELETE', { version: 1 })
  await call(
    url + 'sample',
    'PUT',
    {
      ...publish(wash, 0),
      data: { ...wash.data, vehicleTypes: ['car'] },
      approved: false,
    },
    201,
  )
  await call(url + 'sample', 'DELETE', { version: 1 })
  for (const r of rows)
    await call('admin/content/' + r.category + '/' + r.id, 'PUT', publish(r))
  await call(url + 'wash', 'PUT', publish(wash), 409)
  assert.equal((await call('public/content?locale=ru')).services.length, 7)
  console.log(
    'PASS CRUD, approval, gallery rights, verified-price restriction, version conflict and localized public data',
  )
  server.kill()
  await once(server, 'exit')
  await start(true)
  assert.equal((await call(url + 'wash')).data.description.en, 'QA only')
  console.log('PASS SQLite persistence across process restart')
  for (const overrides of [
    { serviceIds: ['film'] },
    { serviceIds: ['wash', 'wash'] },
    { serviceIds: ['polish'], vehicleType: 'motorcycle' },
    { preferredDate: '2020-03-01' },
    { preferredDate: '2027-02-30' },
    { consent: false },
    { contact: { method: 'phone', phone: 'abc', name: 'test' } },
  ])
    await post({ ...input, ...overrides })
  await post(input, 403, { Origin: base })
  const receipt = await post(input, 201, live)
  assert.deepEqual(await post(input, 201, live), receipt)
  await post({ ...input, notes: 'Changed' }, 409, live)
  assert.deepEqual(Object.keys(receipt).sort(), ['id', 'status'])
  await call('admin/quotes/' + receipt.id, 'PATCH', { status: 'contacted' })
  assert.equal((await call('admin/quotes/' + receipt.id)).status, 'contacted')
  for (let i = 0; i < 3; i++) await post(input, 201)
  await post(input, 429)
  assert(
    !JSON.stringify(await call('public/content')).includes(
      'qa@example.invalid',
    ),
  )
  console.log(
    'PASS validation, 201, replay, conflict, private status change, rate limit, public-data isolation',
  )
  frontend = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', '--port', '5186'],
    {
      cwd: '../web',
      env: {
        ...process.env,
        VITE_PUBLIC_DEMO_MODE: 'false',
        VITE_CMS_URL: base,
      },
      stdio: 'inherit',
    },
  )
  for (let i = 0; i < 40; i++) {
    if (await fetch(web).catch(() => null)) break
    await page.waitForTimeout(200)
  }
  await page.goto(web + '/en/contact')
  await page.fill('[name=makeModel]', 'QA')
  await page.selectOption('[name=condition]', 'normal')
  await page.click('form [type=submit]')
  await page.locator('.checks input').first().check()
  await page.click('form [type=submit]')
  await page.fill('[name=name]', 'QA')
  await page.selectOption('.field select', 'email')
  await page.fill('[name=email]', 'private-test@example.invalid')
  await page.check('.consent input')
  const responses = [400, 429, 503],
    ids = []
  await page.route(base + '/api/quotes', async (route) => {
    if (route.request().method() !== 'POST') return route.continue()
    ids.push(route.request().headers()['idempotency-key'])
    if (responses.length)
      return route.fulfill({
        status: responses.shift(),
        json: {},
        headers: { 'Access-Control-Allow-Origin': web },
      })
    await new Promise((resolve) => setTimeout(resolve, 150))
    return route.continue()
  })
  for (const expected of [
    'Check the details',
    'Too many requests',
    'Could not send',
  ]) {
    await page.click('[type=submit]')
    await page.locator('[role=alert]').filter({ hasText: expected }).waitFor()
  }
  await page.locator('[type=submit]').dblclick()
  await page
    .locator('form [role=status]')
    .filter({ hasText: 'Request received' })
    .waitFor()
  assert.equal(new Set(ids).size, 1)
  assert.equal(ids.length, 4)
  console.log(
    'PASS production adapter on isolated localhost, mocked 400/429/503, retry with one key, double-click, actual 201',
  )
  await call('logout', 'POST', {})
  await call('admin/quotes/' + receipt.id, 'GET', undefined, 401)
  console.log('PASS logout revocation')
} finally {
  frontend?.kill()
  server?.kill()
  await api.dispose()
  await browser.close()
  rmSync(dir, { recursive: true, force: true })
}
