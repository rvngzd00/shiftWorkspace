import { chromium } from 'playwright'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = mkdtempSync(join(tmpdir(), 'shift-zoom-'))
writeFileSync(
  dir + '/manifest.json',
  JSON.stringify({
    name: 'Temporary localhost QA zoom',
    version: '1.0',
    manifest_version: 3,
    background: { service_worker: 'zoom.js' },
    host_permissions: ['http://127.0.0.1/*'],
  }),
)
writeFileSync(
  dir + '/zoom.js',
  'chrome.runtime.onInstalled.addListener(()=>{})',
)
const ctx = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  headless: true,
  args: ['--disable-extensions-except=' + dir, '--load-extension=' + dir],
  viewport: { width: 1440, height: 900 },
})
try {
  const worker =
    ctx.serviceWorkers()[0] ||
    (await ctx.waitForEvent('serviceworker', { timeout: 5000 }))
  const page = ctx.pages()[0]
  for (const lang of ['ru', 'lv', 'en'])
    for (const path of [
      '',
      '/services',
      '/experience',
      '/projects',
      '/contact',
    ]) {
      await page.goto('http://127.0.0.1:4173/' + lang + path)
      const zoom = await worker.evaluate(async () => {
        const [tab] = await chrome.tabs.query({ active: true })
        await chrome.tabs.setZoom(tab.id, 2)
        return chrome.tabs.getZoom(tab.id)
      })
      await page.waitForTimeout(300)
      await page.evaluate(() => document.fonts.ready)
      const state = await page.evaluate(() => ({
        innerWidth,
        scrollWidth: document.documentElement.scrollWidth,
        dpr: devicePixelRatio,
      }))
      console.log(lang, path, zoom, state)
      assert.equal(zoom, 2)
      assert.equal(state.innerWidth, 720)
      assert.equal(state.scrollWidth, 720)
      if (lang === 'ru' && !path)
        await page.screenshot({ path: 'evidence/redesign/final/zoom200.png' })
    }
  console.log('PASS Chromium native 200% zoom')
} finally {
  await ctx.close()
  rmSync(dir, { recursive: true, force: true })
}
