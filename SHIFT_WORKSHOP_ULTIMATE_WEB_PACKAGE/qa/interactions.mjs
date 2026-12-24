import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--disable-webgl'],
})
const host = 'http://127.0.0.1:4173',
  issues = [],
  writes = []
try {
  for (const touch of [false, true]) {
    const page = await browser.newPage({
      viewport: touch
        ? { width: 390, height: 844 }
        : { width: 1440, height: 900 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: touch ? 'reduce' : 'no-preference',
    })
    page.setDefaultTimeout(4500)
    page.on('pageerror', (e) => issues.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text())
    })
    await page.route('**/*', (route) => {
      const r = route.request()
      if (r.method() !== 'GET' || !r.url().startsWith(host + '/')) {
        writes.push(r.method() + ' ' + r.url())
        return route.abort()
      }
      return route.continue()
    })
    const el = (s) => page.locator(s).first(),
      act = async (l) => (touch ? l.tap() : l.click()),
      click = (s) => act(el(s))
    const lang = async (l) => {
      await page.locator('header select').selectOption(l)
      await page.waitForURL(host + '/' + l + '**')
    }
    const snap = (name) =>
      page.screenshot({
        path:
          'evidence/redesign/final/' +
          (touch ? 'touch-' : 'desktop-') +
          name +
          '.png',
        fullPage: true,
      })
    const fill = (s, v) => el(s).fill(v)
    const next = () => click('button[type=submit]')
    await page.goto(host)
    await page.waitForURL(host + '/lv')
    assert.equal(
      await page.evaluate(
        () => document.createElement('canvas').getContext('webgl') === null,
      ),
      true,
    )
    await page.waitForTimeout(720)
    const light = el('.light input')
    if (touch) {
      await click('.burger')
      await page.locator('dialog[open]').waitFor()
      await page.keyboard.press('Escape')
      assert(await el('.burger').evaluate((e) => e === document.activeElement))
      await click('.scene')
      await page.touchscreen.tap(
        (await light.boundingBox()).x + 15,
        (await light.boundingBox()).y + 18,
      )
      assert(+(await light.inputValue()) < 35)
      assert.equal(
        await el('.camera').evaluate((e) => getComputedStyle(e).transform),
        'none',
      )
    } else {
      await page.mouse.click(840, 380)
      assert(+(await light.inputValue()) < 50)
      await light.fill('50')
      await light.press('ArrowRight')
      assert.equal(await light.inputValue(), '51')
    }
    for (const [i, name] of ['silver', 'machine', 'tail'].entries()) {
      await act(page.locator('.frames button').nth(i))
      await page
        .locator('.camera.' + name + ' img')
        .evaluate((img) => img.decode())
      assert.equal(
        await page
          .locator('.frames button')
          .nth(i)
          .getAttribute('aria-pressed'),
        'true',
      )
    }
    await lang('en')
    await click('.hero .actions a:last-child')
    await page.waitForURL('**/en/experience')
    const tabs = page.locator('.tabs button')
    for (const [i, title] of [
      'Car & motorcycle washing',
      'Paint polishing',
      'Interior deep cleaning',
      'Tyre change',
      'Technical inspection preparation',
    ].entries()) {
      if (!touch) await tabs.nth(i).press('Enter')
      else await tabs.nth(i).tap()
      assert.equal(await tabs.nth(i).getAttribute('aria-pressed'), 'true')
      assert.equal(await el('.panel h3').textContent(), title)
      await act(tabs.nth(i))
    }
    await act(tabs.nth(1))
    assert.equal(await page.locator('.panel article').count(), 2)
    for (let i = 0; i < 3; i++) await click('.panel .add')
    assert.match(await el('.panel .primary').textContent(), /\(1\)/)
    await snap('paint')
    await click('.vehicle button:last-child')
    assert.equal(await tabs.count(), 0)
    assert.equal(await el('.panel .add').getAttribute('aria-pressed'), 'false')
    await click('.panel .add')
    await click('.vehicle button:first-child')
    await act(tabs.nth(2))
    await click('.panel .add')
    assert.match(await el('.panel .primary').textContent(), /\(2\)/)
    console.log(
      'PASS',
      touch ? 'touch' : 'keyboard and pointer',
      'hero, all zones, add/remove, eligibility, deduplication',
    )
    const range = el('.controls input')
    await range.press('ArrowRight')
    assert.equal(await range.inputValue(), '55')
    const sample = el('.sample')
    await sample.scrollIntoViewIfNeeded()
    const bounds = await sample.boundingBox()
    let y = bounds.y + bounds.height / 2,
      x = bounds.x + bounds.width * 0.75
    if (touch) {
      const c = await page.context().newCDPSession(page)
      for (const [type, dx] of [
        ['touchStart', -60],
        ['touchMove', 0],
        ['touchEnd', 0],
      ])
        await c.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y }],
        })
    } else {
      await page.mouse.move(x - 100, y)
      await page.mouse.down()
      await page.mouse.move(x, y, { steps: 10 })
      await page.mouse.up()
    }
    assert.equal(await range.inputValue(), '75')
    await sample.screenshot({
      path:
        'evidence/redesign/final/' +
        (touch ? 'mobile' : 'wide') +
        '-inspection.png',
    })
    await click('.lab .choices button:last-child')
    assert(await sample.evaluate((e) => e.classList.contains('wide')))
    await click('.lab .textlink')
    assert.equal(await range.inputValue(), '75')
    await sample.screenshot({
      path:
        'evidence/redesign/final/' +
        (touch ? 'mobile' : 'wide') +
        '-marked.png',
    })
    await click('.lab .choices button:last-child')
    assert.equal(await range.inputValue(), '75')
    assert.equal(await page.locator('.material div').count(), 0)
    await sample.screenshot({
      path:
        'evidence/redesign/final/' + (touch ? 'mobile' : 'wide') + '-clean.png',
    })
    await click('.controls button')
    assert.equal(await range.inputValue(), '50')
    console.log(
      'PASS beam drag, arrows, shared position, clean/marked and reset',
    )
    await click('.panel .primary')
    await next()
    assert(
      await el('[name=makeModel]').evaluate(
        (e) => document.activeElement === e,
      ),
    )
    await fill('[name=makeModel]', 'DEMO')
    await next()
    assert(
      await el('[name=condition]').evaluate(
        (e) => document.activeElement === e,
      ),
    )
    await page.selectOption('[name=condition]', 'normal')
    await next()
    assert.equal(await page.locator('.checks input:checked').count(), 2)
    await lang('ru')
    assert.equal(await page.locator('.checks input:checked').count(), 2)
    await fill('[name=preferredDate]', '2000-01-01')
    await next()
    assert(
      await el('[name=preferredDate]').evaluate(
        (e) => document.activeElement === e,
      ),
    )
    await fill('[name=preferredDate]', '2035-01-01')
    await fill('textarea', 'QA')
    await next()
    await snap('review-ru')
    await click('.summary button')
    assert.equal(await el('[name=makeModel]').inputValue(), 'DEMO')
    await next()
    await next()
    await lang('en')
    await next()
    assert.match(await el('form [role=status]').innerText(), /Nothing was sent/)
    await snap('preview-en')
    assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), [
      'language',
    ])
    await click('form .restart')
    await click('.vehicle button:last-child')
    await fill('[name=makeModel]', 'DEMO')
    await page.selectOption('[name=condition]', 'unsure')
    await next()
    assert.equal(await page.locator('.checks input').count(), 1)
    await next()
    assert.match(await el('[role=alert]').innerText(), /at least one/)
    await click('.checks input')
    await next()
    await next()
    await el('form [role=status]').waitFor()
    console.log(
      'PASS route and locale persistence, focused errors, dates, review/edit, preview, motorcycle only, no stored draft',
    )
    await page.goto(host)
    await page.waitForURL(host + '/en')
    if (touch) {
      await click('.burger')
      await click('dialog nav a:nth-child(2)')
    } else await click('header nav a:nth-child(2)')
    await click('.row')
    await click('.detail .add')
    await lang('lv')
    assert.equal(await el('.detail .add').getAttribute('aria-pressed'), 'true')
    await page.goBack()
    await page.waitForURL('**/en/services')
    await page.goForward()
    await page.waitForURL('**/lv/services')
    await page.close()
  }
  console.log(
    'network writes or external calls',
    writes,
    'console/runtime errors',
    issues,
  )
  assert.deepEqual(issues, [])
  assert.deepEqual(writes, [])
  const fallback = await browser.newPage({
    viewport: { width: 320, height: 740 },
  })
  await fallback.addInitScript(() => {
    CSS.supports = () => false
  })
  await fallback.route('**/photos/**', (r) => r.abort())
  await fallback.goto(host + '/ru')
  await fallback.locator('.scene [role=status]').waitFor()
  await fallback.locator('.comparison img').first().waitFor()
  await fallback.locator('.tabs button').last().click()
  assert.equal(await fallback.locator('.panel h3').count(), 2)
  console.log(
    'PASS static comparison, failed image fallback and tab-only operation',
  )
} finally {
  await browser.close()
}
