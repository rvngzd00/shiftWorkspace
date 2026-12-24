import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome' })
const dir = 'evidence/' + process.argv[2] + '/'
for (const [lang, width, height] of [
  ['lv', 1440, 900],
  ['lv', 1920, 1080],
  ['en', 1440, 900],
  ['ru', 1440, 900],
  ['lv', 390, 844],
  ['ru', 320, 740],
  ['en', 1280, 900],
  ['ru', 1024, 768],
  ['lv', 820, 900],
]) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: width < 900,
  })
  page.on('pageerror', console.log)
  for (const route of width === 1440 || width === 390
    ? ['', 'services', 'experience', 'projects', 'contact']
    : ['']) {
    await page.goto(
      'http://127.0.0.1:4173/' + lang + (route ? '/' + route : ''),
    )
    await page.locator('h1').first().waitFor()
    await page.evaluate(async () => {
      for (const img of document.images) img.loading = 'eager'
      await Promise.all([...document.images].map((img) => img.decode()))
      await document.fonts.ready
    })
    await page.waitForTimeout(route ? 480 : 750)
    const shot = (id, fullPage = false) =>
      page.screenshot({
        path: dir + lang + width + '-' + id + '.png',
        fullPage,
      })
    if (!route) await shot('hero')
    if (width === 1440 || width === 390) await shot(route || 'home', true)
    if (route === 'experience')
      for (const el of ['explorer', 'lab'])
        await page
          .locator('.' + el)
          .screenshot({ path: dir + lang + width + '-' + el + '.png' })
  }
  await page.close()
}
await browser.close()
