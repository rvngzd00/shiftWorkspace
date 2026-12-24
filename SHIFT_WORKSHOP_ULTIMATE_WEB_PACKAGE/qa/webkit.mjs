import { webkit } from 'playwright'
import assert from 'node:assert/strict'
const browser = await webkit.launch()
console.log('Playwright WebKit', browser.version())
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', (e) => errors.push(e.message))
  for (const locale of ['lv', 'en', 'ru']) {
    for (const route of [
      '',
      '/services',
      '/experience',
      '/projects',
      '/contact',
    ]) {
      await page.goto('http://127.0.0.1:4173/' + locale + route)
      await page.locator('h1').waitFor()
      await page.evaluate(() => document.fonts.ready)
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
      if (route === '/experience') {
        await page.locator('.tabs button').nth(1).tap()
        assert.equal(await page.locator('.panel article').count(), 2)
        await page.locator('.panel .add').first().tap()
        await page.locator('.panel .primary').tap()
        await page.fill('input[name=makeModel]', 'QA')
        await page.selectOption('select[name=condition]', 'normal')
        await page.locator('[type=submit]').tap()
        assert.equal(await page.locator('.checks input:checked').count(), 1)
        await page.locator('[type=submit]').tap()
        await page.locator('[type=submit]').tap()
        await page.locator('form [role=status]').waitFor()
      }
    }
    console.log(
      'PASS',
      locale,
      'five routes and touch selection through demo preview',
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
