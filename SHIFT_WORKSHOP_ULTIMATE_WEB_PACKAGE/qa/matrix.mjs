import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const get = (n) => JSON.parse(fs.readFileSync('../content/' + n + '.json'))
const langs = ['lv', 'en', 'ru'],
  widths = [320, 360, 375, 390, 414, 480, 768, 820, 1024, 1280, 1440, 1920]
const keys = Object.keys(get('lv')).sort()
for (const lang of langs) {
  const strings = get(lang)
  assert.deepEqual(Object.keys(strings).sort(), keys)
  assert(Object.values(strings).every((s) => s.trim()))
  assert(
    get('services')
      .filter((s) => s.enabledInDemo)
      .every((s) => s.title[lang] && s.description[lang]),
  )
}
assert.deepEqual(
  get('services')
    .filter((s) => s.enabledInDemo && s.vehicleTypes.includes('motorcycle'))
    .map((s) => s.id),
  ['wash'],
)
console.log(
  'PASS',
  keys.length,
  'keys in all languages, service compatibility and content',
)
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-webgl'],
})
const issues = [],
  rows = []
console.log(browser.version())
for (const lang of langs) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) issues.push([r.status(), r.url()])
  })
  for (const path of [
    '',
    '/services',
    '/experience',
    '/projects',
    '/contact',
    '/404',
  ]) {
    const r = await page.goto('http://127.0.0.1:4173/' + lang + path)
    assert.match(r.headers()['x-robots-tag'], /noindex/)
    const loc = get(lang)
    await page.locator('h1').first().waitFor()
    if (!path) assert.equal(await page.title(), loc['seo.title'])
    else
      assert(
        (await page.title()).includes(
          loc[
            get('navigation').find((v) => v.route === path)?.key || 'missing'
          ],
        ),
      )
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    await page.evaluate(async () => {
      for (const img of document.images) img.loading = 'eager'
      await Promise.all([...document.images].map((img) => img.decode()))
      await document.fonts.ready
    })
    for (const width of [...widths, 844]) {
      const height =
        width === 844
          ? 390
          : width < 768
            ? Math.max(740, (width * 2.15) | 0)
            : 900
      await page.setViewportSize({ width, height })
      const result = await page.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        )
        const q = (s) => [...document.querySelectorAll(s)],
          bad = []
        if (document.documentElement.scrollWidth > innerWidth + 1)
          bad.push('document overflow')
        for (const e of q(
          'a:not(.skip),button,input,textarea,select,h1,h2,h3,p,small,.car,.scene,.light,.row span,.copy,.actions,img',
        )) {
          const b = e.getBoundingClientRect()
          if (!b.width) continue
          if (b.left < -2 || b.right > innerWidth + 2) {
            if (!e.closest('.camera'))
              bad.push(e.tagName + ' bounds ' + e.className)
          }
          if (
            e.clientWidth > 0 &&
            e.scrollWidth > e.clientWidth + 2 &&
            !e.matches('select,input,img,.scene,.camera,.car')
          )
            bad.push(e.tagName + ' clipping ' + e.className)
        }
        if (q('img').some((i) => !i.alt || (i.complete && !i.naturalWidth)))
          bad.push('asset')
        if (
          document.body.innerText.includes('undefined') ||
          document.body.innerText.match(
            /\b(quote|hero|services|nav|case|paint|explorer)\.[a-z]/,
          )
        )
          bad.push('translation')
        for (const el of q(
          '.tabs button,.frames button,.vehicle button,.light input,.controls input',
        )) {
          const r = el.getBoundingClientRect()
          if (r.width < 44 || r.height < 44)
            bad.push('touch size ' + el.outerHTML.slice(0, 48))
        }
        const a = q('.hero .actions')[0]?.getBoundingClientRect(),
          c = q('.instruments')[0]?.getBoundingClientRect()
        if (a && c.top < a.bottom - 1) bad.push('instruments overlap')
        return { bad, scrollWidth: document.documentElement.scrollWidth }
      })
      const entry = { lang, path, width, height, ...result }
      rows.push(entry)
      if (result.bad.length) issues.push(entry)
    }
    console.log(
      lang,
      path || 'home',
      rows.length,
      'rows',
      issues.length,
      'issues',
    )
  }
  await page.close()
}
await browser.close()
fs.writeFileSync(
  'evidence/redesign/matrix.json',
  JSON.stringify({ rows, issues }, null, 2),
)
console.log('issues', issues.slice(0, 12))
assert.equal(issues.length, 0)
console.log('PASS', rows.length, 'checks')
