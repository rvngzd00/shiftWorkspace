import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
const host = 'http://127.0.0.1:4173'
console.log(
  'Chrome',
  browser.version(),
  'cold cache, localhost preview, one run each',
)
try {
  for (const mobile of [false, true]) {
    const viewport = mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 }
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor: mobile ? 2 : 1,
      isMobile: mobile,
      hasTouch: mobile,
    })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    if (mobile) {
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false,
        latency: 80,
        downloadThroughput: 500000,
        uploadThroughput: 200000,
      })
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    }
    await page.addInitScript(() => {
      window.metrics = { lcp: 0, cls: 0, longTasks: [], events: [] }
      for (const [type, cb] of Object.entries({
        'largest-contentful-paint': (e) => {
          metrics.lcp = e.startTime
          metrics.target = e.url.split('/').pop() || e.element?.tagName
        },
        'layout-shift': (e) => {
          if (!e.hadRecentInput) metrics.cls += e.value
        },
        longtask: (e) => metrics.longTasks.push(e.duration),
        event: (e) => {
          if (e.interactionId) metrics.events.push(e.duration)
        },
      }))
        new PerformanceObserver((list) =>
          list.getEntries().forEach(cb),
        ).observe({ type, buffered: true, durationThreshold: 16 })
    })
    await page.goto(host + '/lv', { waitUntil: 'networkidle' })
    await page.waitForTimeout(1000)
    await page.locator('.light input').press('ArrowRight')
    await page.locator('.row').first().click()
    await page.waitForTimeout(600)
    console.log(
      JSON.stringify({
        viewport,
        network: mobile ? '4Mbps down, 80ms latency, CPU 4x' : 'unthrottled',
        ...(await page.evaluate(() => ({
          ...metrics,
          bytes: performance
            .getEntriesByType('resource')
            .reduce((n, e) => n + e.transferSize, 0),
          dpr: devicePixelRatio,
        }))),
      }),
    )
    await page.close()
  }
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const em = await browser.newPage({
    viewport: { width: 720, height: 450 },
    deviceScaleFactor: 2,
  })
  for (const l of ['ru', 'lv', 'en'])
    for (const p of ['', '/services', '/experience', '/projects', '/contact']) {
      await em.goto(host + '/' + l + p)
      await em.evaluate(() => document.fonts.ready)
      assert(
        await em.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
    }
  console.log(
    'PASS 200% viewport reflow equivalent 720x450 DPR 2, all 15 routes',
  )
  await page.setViewportSize({ width: 1920, height: 1050 })
  await page.goto(host + '/lv')
  await page.waitForTimeout(750)
  await page.screenshot({ path: 'evidence/redesign/final/lv1920-perf.png' })
} finally {
  await browser.close()
}
