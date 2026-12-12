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
const sizes = [[1440, 900], [1280, 800], [1024, 768], [768, 1024], [390, 844], [320, 720]]
const pages = ['/', '/hmi', '/plc', '/vision', '/cases', '/electrical', '/learn']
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
    const name = path.slice(1) || 'home'
    await screenshot(name)
    if (name === 'home') {
      await page.locator('.station-strip button').nth(1).click()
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
