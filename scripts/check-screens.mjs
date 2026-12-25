/* global document, window */
import assert from 'node:assert/strict'
import console from 'node:console'
import { mkdir } from 'node:fs/promises'
import process from 'node:process'
import { URL } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const password = process.env.SITE_ACCESS_PASSWORD
if (!password) {
  console.error('请先在本机设置 SITE_ACCESS_PASSWORD，再运行 npm run check:screens。')
  process.exit(1)
}
const output = '.artifacts/preview'
const sizes = [[2560, 1440], [1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 844], [320, 720]]
// Visit vision before HMI to catch accidental dependencies on lazy-loaded HMI styles.
const pages = ['/', '/vision', '/lab', '/lab/gesture', '/lab/projects', '/hmi', '/plc', '/cases', '/electrical', '/learn']
const failures = []

async function check(page, width) {
  const screenshot = name => page.screenshot({ path: output + '/' + width + '-' + name + '.png' })
  page.on('pageerror', error => failures.push([width, error.name]))
  page.on('console', event => {
    if (event.type() === 'error') failures.push([width, 'console error', page.url().split('#')[1]])
  })
  page.on('requestfailed', request => failures.push([width, new URL(request.url()).pathname]))
  page.on('response', response => {
    if (response.status() >= 400) failures.push([width, response.status(), new URL(response.url()).pathname])
  })

  await page.goto('http://127.0.0.1:4173/')
  await page.waitForURL('**/site-access/index.html*')
  try {
    await page.locator('#access-password').fill(password)
    await page.locator('#access-submit').click()
    await page.locator('.site-header').waitFor()
  } catch {
    throw new Error('本地预览未通过访问验证。')
  }
  for (const path of pages) {
    await page.goto('http://127.0.0.1:4173/#' + path)
    const main = page.locator('main:not(.route-loading) h1').first()
    await main.waitFor()
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1300)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
    if (overflow) failures.push([width, path, 'overflow'])
    const name = path.slice(1).replaceAll('/', '-') || 'home'
    await screenshot(name)
    if (name === 'vision') {
      const layout = await page.locator('.vision-explorer').boundingBox()
      assert(layout && layout.width >= Math.min(width * 0.8, 1440))
      const card = await page.locator('.detail-block').first().boundingBox()
      assert(card && Math.abs(card.width - layout.width) <= 2)
      assert.equal(await page.locator('main a[href*="gesture"]').count(), 0)
      await page.locator('#vision-tab-halcon').click()
      await page.locator('.vision-pipeline__step').nth(2).click()
      await page.locator('.vision-preview img[src$="halcon-offline-roi.png"]').waitFor()
    }
    if (name === 'lab-projects') {
      const tabs = page.locator('.projects-gallery nav button')
      assert.equal(await tabs.count(), 8)
      for (const tab of await tabs.all()) {
        await tab.click()
        const preview = page.locator('.projects-gallery .image-viewer__preview img')
        await preview.evaluate(img => img.decode())
        assert.equal(await tab.getAttribute('aria-pressed'), 'true')
      }
      await tabs.last().press('ArrowRight')
      assert.equal(await tabs.first().getAttribute('aria-pressed'), 'true')
      const trigger = page.locator('.projects-gallery .image-viewer__preview')
      await trigger.click()
      const dialog = page.locator('dialog.image-viewer[open]')
      await dialog.waitFor()
      assert.equal(await dialog.locator('img').evaluate(async img => {
        await img.decode()
        return img.naturalWidth
      }), 2560)
      await dialog.getByRole('button', {name: '适应窗口'}).click()
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'detached' })
      assert(await trigger.evaluate(el => el === document.activeElement))
      await page.locator('.projects-end a').click()
      await page.locator('.lab-stack').waitFor()
    }
    if (name === 'lab') {
      await page.locator('main a[href="#/lab/projects"]').click()
      await page.locator('.projects-head a').click()
      await page.locator('main a[href="#/lab/gesture"]').click()
      await page.locator('.hand-screen').waitFor()
    }
    if (name === 'lab-gesture') {
      assert.equal(await page.locator('main a[href="#/lab"]').count(), 2)
      await page.locator('.hand-screen img').evaluate(image => image.decode())
      assert.equal(await page.locator('.hand-screen svg > circle').count(), 21)
      const tally = () => page.locator('.hand-audit td').allTextContents()
      assert.deepEqual(await tally(), ['49', '2', '6', '50', '1', '6'])
      await page.getByRole('slider', { name: '最低置信度' }).fill('60')
      assert.deepEqual(await tally(), ['48', '1', '8', '49', '0', '8'])
      await page.getByRole('slider', { name: '最低置信度' }).fill('100')
      await page.getByRole('heading', { name: '暂不判断' }).waitFor()
      await page.locator('.hand-reset').click()
      const photos = new Set()
      const tabs = page.locator('.hand-tabs button')
      assert.equal(await tabs.count(), 7)
      const scanner = page.locator('.hand-screen .photo-scan')
      const pending = Promise.withResolvers()
      await page.route('**/media/gesture-fist.webp', async route => {
        await pending.promise
        await route.continue()
      }, { times: 1 })
      try {
        await tabs.first().click()
        await scanner.waitFor()
        assert.equal(await page.locator('.hand-screen svg > circle').count(), 21)
      } finally {
        pending.resolve()
      }
      for (const tab of await tabs.all()) {
        await tab.click()
        const photo = page.locator('.hand-screen img')
        await photo.evaluate(image => image.decode())
        await scanner.waitFor({ state: 'detached' })
        photos.add(await photo.getAttribute('src'))
        assert.equal(await page.locator('.hand-screen svg > circle').count(), 21)
        assert.equal(await page.locator('.hand-answer span').innerText(), '手势和数量均正确')
        assert.equal(await page.locator('.hand-answer h2').innerText(), await page.locator('.hand-caption b').innerText())
      }
      assert.equal(photos.size, 7)
      await tabs.nth(2).click()
      const layer = page.locator('.hand-tools > span')
      assert.equal(await layer.innerText(), '人工参考')
      await page.getByRole('button', { name: '查看原始预测' }).click()
      assert.equal(await layer.innerText(), '原始预测')
      await page.getByRole('button', { name: '查看人工参考' }).click()
      assert.equal(await layer.innerText(), '人工参考')
      await page.locator('.hand-exits a[href="#/lab"]').click()
      await page.locator('.lab-card').waitFor()
      await page.goto('http://127.0.0.1:4173/#/vision/gesture')
      await page.waitForURL('**/#/lab/gesture')
      await page.locator('header .hand-back').click()
      await page.locator('.lab-card').waitFor()
    }
    if (name === 'electrical') {
      await page.locator('.electrical-trace__table button').last().click()
      await page.locator('.wire-result a[href$="plc-input.png"]').waitFor()
      assert.equal(await page.locator('.electrical-trace__nodes [data-highlight=true]').count(), 2)
    }
    if (name === 'home') {
      await page.locator('.station-strip button').nth(1).click()
      const ring = await page.locator('.ambient-pulse').evaluate(element => {
        const frames = element.getAnimations()[0]?.effect.getKeyframes()
        return { size: [element.offsetWidth, element.offsetHeight], scales: frames?.map(frame => Number(frame.scale)) }
      })
      assert.deepEqual(ring.size, [80, 80])
      if (ring.scales) {
        assert.ok(ring.scales[0] < ring.scales[1])
        assert.ok(ring.scales[1] < ring.scales[2])
        assert.equal(ring.scales.at(-1), 1)
      }
      assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue('--sky-turn')), '')
      const trace = page.locator('.trace')
      const steps = trace.locator('.trace-steps button')
      const states = () => trace.locator('.trace-signals strong').allTextContents()
      await steps.nth(5).click()
      assert.deepEqual(await states(), ['已接收', '通过', '接通', '未到位'])
      await steps.last().click()
      assert.deepEqual(await states(), ['已接收', '通过', '接通', '已到位'])
      await screenshot('trace-normal')
      await trace.getByRole('button', { name: '许可不足' }).click()
      assert.deepEqual(await states(), ['已接收', '未通过', '断开', '未到位'])
      await screenshot('trace-blocked')
      await trace.getByRole('button', { name: '查看源码' }).click()
      await trace.locator('pre code').filter({ hasText: 'ReadSnapshotAsync' }).waitFor()
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    }
    if (name === 'home' || name === 'plc') {
      await page.evaluate(() => window.scrollTo(0, 320))
      await page.locator('header[data-island]').waitFor()
      await page.waitForTimeout(350)
      await screenshot(name + '-scroll')
      await page.evaluate(() => window.scrollTo(0, 0))
    }
  }
  if (width < 900) {
    await page.locator('.nav-toggle').click()
    await screenshot('menu')
    await page.keyboard.press('Escape')
    assert(await page.locator('.nav-toggle').evaluate(el => el === document.activeElement))
  }
  await page.locator('.search-toggle').click()
  await page.getByRole('combobox').fill('PLC')
  await screenshot('search')
  await page.keyboard.press('Escape')
  await page.locator('dialog').waitFor({ state: 'detached' })
  assert(await page.locator('.search-toggle').evaluate(el => el === document.activeElement))
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('RS485')
  await page.keyboard.press('Enter')
  await page.locator('#eng-case-tab-case-03-rs485-differential-floating[aria-selected=true]').waitFor()
  await page.locator('dialog').waitFor({ state: 'detached' })
}

await mkdir(output, { recursive: true })
const server = await preview({ preview: { host: '127.0.0.1', port: 4173, strictPort: true, open: false } })
let browser
try {
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
  for (const [width, height] of sizes) {
    const page = await browser.newPage({ viewport: { width, height } })
    page.setDefaultTimeout(12000)
    await check(page, width)
    await page.close()
    console.log(width + ' × ' + height + ' 已检查')
  }
  assert.deepEqual(failures, [])
} finally {
  await browser?.close()
  await server.close()
}
