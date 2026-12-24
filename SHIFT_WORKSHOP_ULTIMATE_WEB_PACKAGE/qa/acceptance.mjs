import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import routes from '../content/navigation.json' with { type: 'json' }
import photos from '../assets/photography.json' with { type: 'json' }
import sharp from 'sharp'

const root = 'http://127.0.0.1:4173'
const dir = 'evidence/redesign/final/'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  let count = 0
  for (const { outputs } of Object.values(photos)) {
    for (const file of outputs) {
      const buffer = await fs.readFile('../' + file.path)
      assert.equal(buffer.length, file.bytes)
      const { width, height } = await sharp(buffer).metadata()
      assert.equal(width, file.width)
      assert.equal(height, file.height)
      count++
    }
  }
  console.log('Verified local photo files', count)
  for (const width of [1440, 320, 390]) {
    const mobile = width < 700
    const page = await browser.newPage({
      viewport: { width, height: mobile ? 844 : 900 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.setDefaultTimeout(5000)
    // Exercise the new-tab navigation without sending any visitor details to third parties.
    const external = []
    await page.context().route('**/*', (r) => {
      const req = r.request()
      if (!req.url().startsWith(root + '/')) {
        external.push(req.url())
        return r.fulfill({
          contentType: 'text/html',
          body: '<title>QA</title>',
        })
      }
      assert.equal(req.method(), 'GET')
      return r.continue()
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('pageerror', (e) => errors.push(e.message))
    await page.addInitScript(() =>
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => {
            window.testCopy = text
          },
        },
      }),
    )
    const el = (s) => page.locator(s).first()
    const click = async (s) => (mobile ? el(s).tap() : el(s).click())
    async function shot(key, fullPage = false) {
      await page.waitForTimeout(540)
      await page.screenshot({
        path: dir + width + '-' + key + '.png',
        fullPage,
      })
    }
    async function outbound(selector, url) {
      const popup = page.waitForEvent('popup')
      await click(selector)
      const tab = await popup
      await tab.waitForLoadState()
      assert.equal(tab.url(), url)
      assert.equal(external.pop(), url)
      await tab.close()
    }
    async function layout(state) {
      const bad = await page.evaluate(() => {
        let result = []
        if (document.documentElement.scrollWidth > innerWidth + 1)
          result.push('page')
        for (const node of document.querySelectorAll(
          'h1,h2,h3,.btn,.row,.summary,.checks label,form,.steps li,.tabs button,.vehicle button,dialog a',
        )) {
          const r = node.getBoundingClientRect()
          if (
            r.width &&
            (r.left < -2 ||
              r.right > innerWidth + 2 ||
              node.scrollWidth > node.clientWidth + 2)
          )
            result.push(node.outerHTML.slice(0, 110))
        }
        return result
      })
      assert.deepEqual(bad, [], state + ': ' + JSON.stringify(bad))
    }
    for (const lang of ['lv', 'en', 'ru']) {
      const words = JSON.parse(
        await fs.readFile('../content/' + lang + '.json'),
      )
      const base = root + '/' + lang
      await page.goto(base)
      await el('h1').waitFor()
      await page.evaluate(() => document.fonts.ready)
      const glyphs = await page.evaluate(async () => {
        const text = 'ĀČĒĢĪĶĻŅŠŪŽ āčēģīķļņšūž ЁёЙйЖЩЫ'
        return Promise.all(
          ['Oswald Variable', 'Onest Variable'].map(async (name) =>
            (await document.fonts.load('550 30px "' + name + '"', text)).map(
              (f) => f.status,
            ),
          ),
        )
      })
      for (const faces of glyphs)
        assert(faces.length >= 3 && faces.every((s) => s === 'loaded'))
      assert.equal(
        await el('header .call').getAttribute('href'),
        'tel:+37127339911',
      )
      if (mobile) {
        await click('.burger')
        await layout('drawer')
        if (lang === 'ru') await shot('menu')
      }
      await outbound(
        mobile ? 'dialog .instagram' : '.utils>.instagram',
        'https://www.instagram.com/shift_workshop/',
      )
      if (mobile) await page.keyboard.press('Escape')
      if (lang === 'lv' && width !== 320) {
        for (let i = 2; i <= 3; i++) {
          await click('.frames button:nth-of-type(' + i + ')')
          await el('.camera img').evaluate((img) => img.decode())
          await shot('photo-' + i)
        }
      }
      await click('.hero .primary')
      await page.waitForURL(base + '/contact')
      await click('header .brand')
      await page.waitForURL(base)
      for (const { route, key } of [...routes.slice(1), routes[0]]) {
        if (mobile) await click('.burger')
        const link =
          (mobile ? 'dialog nav' : '.bar > nav') +
          ' a[href="' +
          '/' +
          lang +
          (route === '/' ? '' : route) +
          '"]'
        if (!mobile) await el(link).hover()
        await click(link)
        await page.waitForURL(base + (route === '/' ? '' : route))
        await el('h1').waitFor()
        await page
          .locator(link + '[aria-current=page]')
          .waitFor({ state: 'attached' })
        assert.equal(await el(link).getAttribute('aria-current'), 'page')
        assert.equal(await el(link).textContent(), words[key])
        assert.equal(
          await el('meta[name=description]').getAttribute('content'),
          words['seo.description'],
        )
        if (route === '/services') {
          for (let i = 0; i < 7; i++) {
            const row = page.locator('.row').nth(i)
            await row.click()
            assert.equal(await row.getAttribute('aria-expanded'), 'true')
            await el('.catalog img').evaluate((img) => img.decode())
            await layout('row ' + i)
            if (i === 1 && lang === 'lv' && width !== 320)
              await shot('service-open', true)
          }
        }
        if (route === '/projects')
          await outbound(
            '.case .textlink',
            'https://www.autoyas.com/LV/Riga/108949584731916/Shift-Workshop',
          )
        if (route === '/experience') {
          await click('.tabs button:nth-child(2)')
          await click('.panel .add')
          await el('.controls input').press('Home')
          assert.equal(await el('.controls input').inputValue(), '0')
          await el('.controls input').press('End')
          assert.equal(await el('.controls input').inputValue(), '100')
          await click('.controls button')
          await layout('experiment')
        }
        if (route === '/contact') {
          const next = () => click('button[type=submit]')
          await next()
          assert.equal(
            await el('form [role=alert]').textContent(),
            words['quote.required'],
          )
          await el('[name=makeModel]').fill('DEMO')
          await el('[name=condition]').selectOption('heavy')
          await next()
          await layout('services')
          assert.equal(await page.locator('.checks input:checked').count(), 1)
          if (lang === 'lv') await shot('choices', true)
          await el('[name=preferredDate]').fill('2000-01-01')
          await next()
          assert.equal(
            await el('form [role=alert]').textContent(),
            words['quote.invalidDate'],
          )
          await el('[name=preferredDate]').fill('2032-01-02')
          await el('textarea').fill('QA')
          await next()
          await layout('review')
          await el('.field select').selectOption('email')
          await next()
          await layout('preview')
          assert.equal(
            (await el('form [role=status]').textContent()).trim(),
            words['quote.demoSuccess'],
          )
          await click('.preview button')
          assert(
            (await page.evaluate(() => window.testCopy)).includes(
              words['quote.email'],
            ),
          )
          assert.equal(
            await el('.preview p').textContent(),
            words['quote.copied'],
          )
          await click('.restart')
          await click('.vehicle button:last-child')
          await layout('motorcycle')
          assert.equal(await el('h1').textContent(), words['quote.titleBike'])
        }
      }
      await outbound(
        '.contact .instagram',
        'https://www.instagram.com/shift_workshop/',
      )
      await el('footer select').selectOption(lang === 'ru' ? 'lv' : 'ru')
      await page
        .locator(lang === 'ru' ? 'html[lang=lv]' : 'html[lang=ru]')
        .waitFor()
      assert.equal(
        await el('html').getAttribute('lang'),
        lang === 'ru' ? 'lv' : 'ru',
      )
      console.log(
        'PASS',
        width,
        lang,
        'navigation, outbound targets intercepted, localized metadata, font subsets, seven service details, light range, quote validation and copy payload',
      )
    }
    assert.deepEqual(external, [])
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log('PASS no page or console errors')
} finally {
  await browser.close()
}
