import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator } from '@playwright/test'
import { PerspectiveCamera, Vector3 } from 'three'
import { setRoomCamera } from '../frontend/src/atlas/motion'
import { topicOptions } from '../backend/src/topics'

import { shelfSlot, wallSurveyCenter } from '../frontend/src/atlas/roomLayout'

test.use({ launchOptions: { args: ['--enable-webgl', '--enable-unsafe-swiftshader'] } })

const fund = topicOptions[0]
const mining = topicOptions[2]
const data = topicOptions[4]

function volume(room: Locator, topic: string) {
  return room.getByRole('region', { name: '文献年代索引' }).getByRole('button', { name: new RegExp(topic) })
}

async function shelfHit(canvas: Locator, index: number) {
  const bounds = await canvas.boundingBox()
  if (!bounds) throw new Error('The WebGL canvas is missing')
  const camera = new PerspectiveCamera(32, 1, .22, 55)
  setRoomCamera(camera, bounds.width, bounds.height)
  const center = new Vector3(...shelfSlot(index))
  center.z += .35
  center.project(camera)
  return { x: bounds.x + (center.x + 1) * bounds.width / 2, y: bounds.y + (1 - center.y) * bounds.height / 2 }
}

test('WebGL 书脊命中、实册取阅、来源详情、快速切册与合书', async ({ page }) => {
  test.setTimeout(80000)
  await page.setViewportSize({ width: 1280, height: 840 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const response = await page.request.get('/api/v1/documents?' + new URLSearchParams({ topic: fund }))
  expect(response.ok()).toBeTruthy()
  const { total, items } = await response.json()
  const first = items[0]
  await page.goto('/documents')
  const room = page.getByRole('region', { name: '文献图鉴收藏室' })
  const canvas = room.locator('canvas[data-atlas-webgl=ready]')
  await expect(canvas).toBeVisible({ timeout: 30000 })
  const hit = await shelfHit(canvas, 0)
  await page.mouse.move(hit.x, hit.y)
  const label = room.getByRole('complementary', { name: '馆藏读签' })
  await expect(label).toContainText(fund, { timeout: 15000 })
  await expect(label).toContainText(`馆藏 ${total} 条文献`)
  await expect(label).toContainText(first.sourceName)
  await page.mouse.click(hit.x, hit.y)
  await expect(room.getByRole('button', { name: '解开绸带与蜡封' })).toBeFocused()
  await room.getByRole('button', { name: '解开绸带与蜡封' }).click()
  const desk = room.getByRole('region', { name: '图鉴阅读台' })
  await expect(desk.locator('[data-book-open]')).toHaveAttribute('data-book-open', 'true', { timeout: 20000 })
  await expect(desk).toContainText(`${total} 条文献`)
  await desk.getByRole('button', { name: new RegExp(first.title.slice(0, 8)) }).click()
  await expect(desk.getByRole('heading', { name: first.title, exact: true })).toBeVisible()
  await expect(desk.getByRole('link', { name: '打开原始出处' })).toHaveAttribute('href', first.sourceUrl)
  await expect(desk.getByRole('heading', { name: '正文摘录' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(desk.getByRole('heading', { name: '图鉴目录' })).toBeVisible()
  await expect(desk.locator('[data-atlas-record]').first()).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(room.getByRole('button', { name: '馆藏目录', exact: true })).toBeFocused()
  await volume(room, data).click()
  await room.getByRole('button', { name: '解开绸带与蜡封' }).click()
  await expect(desk.locator('[data-book-open]')).toHaveAttribute('data-book-open', 'true', { timeout: 20000 })
  await expect(page).toHaveURL(url => url.searchParams.get('topic') === data)
  await expect(desk.getByRole('button', { name: '合书归架' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(desk).toHaveCount(0)
  await expect(room.getByRole('button', { name: '馆藏目录', exact: true })).toBeFocused()
  await expect(page).toHaveURL(url => !url.searchParams.has('topic'))
})

test('键盘巡览、减动效、旧链接和独立文献页共享收藏室', async ({ page }) => {
  test.setTimeout(65000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/documents')
  const room = page.getByRole('region', { name: '文献图鉴收藏室' })
  await volume(room, fund).focus()
  await page.keyboard.press('Enter')
  const desk = room.getByRole('region', { name: '图鉴阅读台' })
  await expect(room.getByRole('button', { name: '解开绸带与蜡封' })).toBeFocused()
  await page.keyboard.press('Enter')
  const row = desk.locator('[data-atlas-record]').first()
  await expect(row).toBeVisible()
  const id = (await row.getAttribute('data-atlas-record'))!
  await row.press('Enter')
  await expect(page).toHaveURL(url => url.searchParams.get('record') === id)
  await page.goto('/documents?' + new URLSearchParams({ mode: 'research', q: '跨境', record: id, topic: fund }))
  await expect(page).toHaveURL(url => !url.searchParams.has('mode') && url.searchParams.get('record') === id && url.searchParams.get('q') === '跨境' && url.searchParams.get('topic') === fund)
  await expect(page.getByRole('group', { name: '文献浏览模式' })).toHaveCount(0)
  await expect(desk.getByRole('heading', { name: '正文摘录' })).toBeVisible()
  await page.reload()
  await expect(desk.getByRole('heading', { name: '正文摘录' })).toBeVisible()
  await desk.getByRole('link', { name: '打开独立文献页' }).click()
  await expect(page).toHaveURL(url => url.pathname === '/documents/' + id)
  await page.reload()
  await page.getByRole('link', { name: '返回文献库' }).click()
  await expect(page).toHaveURL(url => url.pathname === '/documents' && url.searchParams.get('record') === id)
  await expect(desk.getByRole('button', { name: '返回目录' })).toBeVisible()
})

test('390px 触屏取书、USGS 折页、键盘关闭和焦点恢复', async ({ browser, baseURL }) => {
  test.setTimeout(65000)
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' })
  try {
    const page = await context.newPage()
    await page.goto('/documents')
    const room = page.getByRole('region', { name: '文献图鉴收藏室' })
    const canvas = room.locator('canvas[data-atlas-webgl=ready]')
    await expect(canvas).toBeVisible({ timeout: 25000 })
    const hit = await shelfHit(canvas, 2)
    await page.touchscreen.tap(hit.x, hit.y)
    await expect(page).toHaveURL(url => url.searchParams.get('topic') === mining)
    await room.getByRole('button', { name: '解开绸带与蜡封' }).tap()
    const fold = room.getByRole('button', { name: /南美洲地质图/ })
    await fold.tap()
    const diagram = page.getByRole('dialog', { name: '南美洲地质图折页' })
    await expect(diagram.locator('.atlas-map-on')).toBeVisible()
    expect(await diagram.locator('img').evaluate(img => img.naturalWidth)).toBe(3600)
    await expect(diagram.getByRole('link', { name: /美国地质调查局/ })).toHaveAttribute('href', 'https://pubs.usgs.gov/publication/mf868A')
    await page.keyboard.press('Escape')
    await expect(diagram).toBeHidden()
    await expect(fold).toBeFocused()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(scan.violations.map(({ id }) => id)).toEqual([])
  } finally {
    await context.close()
  }
})

test('WebGL 不可用时仍可取阅文献，且复用 API 分页深链', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type: string, ...args: unknown[]) {
      if (/webgl/.test(type)) return null
      return Reflect.apply(getContext, this, [type, ...args])
    } as typeof getContext
  })
  await page.goto('/documents?' + new URLSearchParams({ mode: 'explore', topic: fund, page: '999' }))
  const room = page.getByRole('region', { name: '文献图鉴收藏室' })
  await expect(room.locator('.atlas-scene, .atlas-seal-actions')).toHaveCount(0)
  const response = await page.request.get('/api/v1/documents?' + new URLSearchParams({ topic: fund, pageSize: '8' }))
  const { total, pageSize } = await response.json()
  const finalPage = Math.max(1, Math.ceil(total / pageSize))
  await expect(page).toHaveURL(url => url.searchParams.get('page') === (finalPage > 1 ? String(finalPage) : null))
  await expect(room.getByRole('heading', { name: '图鉴目录' })).toBeVisible()
  await expect(room.locator('[data-atlas-record]').first()).toBeVisible()
})

test('Atlas 壳覆盖视口，纸页接管目录，浮动索引和检索共用业务路由', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/documents')
  await expect(page.locator('.site-header, .strata-backdrop')).toHaveCount(0)
  const canvas = page.locator('canvas[data-atlas-webgl]')
  await expect(canvas).toBeVisible({ timeout: 25000 })
  const bounds = (await canvas.boundingBox())!
  expect(bounds.width).toBe(1440)
  expect(bounds.height).toBe(900)
  const room = page.getByRole('region', { name: '文献图鉴收藏室' })
  const hit = await shelfHit(canvas, 2)
  await page.mouse.click(hit.x, hit.y)
  await room.getByRole('button', { name: '解开绸带与蜡封' }).click()
  const paper = room.getByRole('region', { name: '图鉴阅读台' })
  await expect(paper).toBeVisible()
  await expect(paper).toHaveAttribute('data-leaf-ready', 'true')
  await expect(paper.locator('..')).toHaveAttribute('data-projected', 'true', { timeout: 20000 })
  const projected = await paper.evaluate(node => ({
    x: getComputedStyle(node).getPropertyValue('--right-x'),
    h: getComputedStyle(node).getPropertyValue('--right-h'),
  }))
  expect(parseFloat(projected.x)).toBeGreaterThan(40)
  expect(parseFloat(projected.h)).toBeGreaterThan(40)
  await paper.getByRole('button', { name: '合书归架' }).click()
  const index = page.getByRole('button', { name: '图鉴总索引' })
  await index.click()
  const catalog = page.getByRole('dialog', { name: '图鉴总索引' })
  await expect(catalog.getByRole('navigation').getByRole('link')).toHaveCount(5)
  await expect(catalog.getByRole('link', { name: /档案编目室/ })).toHaveAttribute('href', '/registry')
  await expect(catalog.getByRole('link', { name: /证据研究室/ })).toHaveAttribute('href', '/research')
  await expect(catalog.getByRole('link', { name: /风险地图/ })).toHaveAttribute('href', '/map?desk=1')
  await expect(catalog.getByRole('link', { name: /文献库/ })).toHaveAttribute('aria-current', 'page')
  await page.keyboard.press('Escape')
  await expect(catalog).toBeHidden()
  await expect(index).toBeFocused()
  await page.getByRole('button', { name: '检索', exact: true }).click()
  await page.getByRole('searchbox', { name: '检索文献关键词' }).fill('跨境')
  await page.getByRole('searchbox', { name: '检索文献关键词' }).press('Enter')
  await expect(page).toHaveURL(url => url.searchParams.get('q') === '跨境' && !url.searchParams.has('mode'))
  await expect(room.getByRole('heading', { name: '图鉴目录' })).toBeVisible()
  await expect(room.getByRole('navigation', { name: '一级主题分册' })).toHaveCount(0)
  await room.getByLabel('排序').selectOption('published-asc')
  const sorted = await (await page.request.get('/api/v1/documents?' + new URLSearchParams({ q: '跨境', sort: 'published-asc' }))).json()
  await expect(room.locator('[data-atlas-record]').first()).toContainText(sorted.items[0].title)
})

test('年代索引沿用真实日期，墙图命中与台灯有效，右页翻动后左页保留核查线索', async ({ page }) => {
  test.setTimeout(65000)
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const stats = await (await page.request.get('/api/v1/analytics')).json()
  const year = stats.months.at(-1).label.slice(0, 4)
  const dateRange = { dateFrom: year + '-01-01', dateTo: year + '-12-31' }
  const yearStats = await (await page.request.get('/api/v1/analytics?' + new URLSearchParams(dateRange))).json()
  await page.goto('/documents')
  const room = page.getByRole('region', { name: '文献图鉴收藏室' })
  const canvas = room.locator('canvas[data-atlas-webgl=ready]')
  await expect(canvas).toBeVisible({ timeout: 30000 })
  const ruler = room.getByRole('combobox', { name: '按发布年份筛选' })
  await expect(ruler.getByRole('option', { name: new RegExp(year + ' 年') })).toHaveCount(1)
  await ruler.selectOption(year)
  await expect(page).toHaveURL(url => url.searchParams.get('dateFrom') === dateRange.dateFrom && url.searchParams.get('dateTo') === dateRange.dateTo)
  await expect(room.getByRole('region', { name: '图鉴阅读台' })).toContainText(yearStats.total + ' 条文献')
  await room.getByRole('link', { name: '清除全部' }).click()
  await room.getByRole('button', { name: '收起目录' }).click()
  await expect(page).toHaveURL(url => !url.searchParams.has('dateFrom') && !url.searchParams.has('dateTo'))

  const bounds = (await canvas.boundingBox())!
  const camera = new PerspectiveCamera(32, 1, .22, 55)
  setRoomCamera(camera, bounds.width, bounds.height)
  await expect(canvas).toHaveAttribute('data-atlas-details', 'ready', { timeout: 25000 })
  const wall = new Vector3(...wallSurveyCenter).project(camera)
  await page.mouse.click(bounds.x + (wall.x + 1) * bounds.width / 2, bounds.y + (1 - wall.y) * bounds.height / 2)
  const inspection = page.getByRole('dialog', { name: '墙面地质图版' })
  await expect(inspection).toBeVisible()
  await expect(inspection.getByRole('img')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(inspection).toBeHidden()
  await expect(room.getByText('收藏室物件操作', { exact: true })).toBeFocused()
  await page.keyboard.press('Enter')
  const lamp = room.getByRole('button', { name: '台灯' })
  await lamp.click()
  await expect(lamp).toHaveAttribute('aria-pressed', 'true')
  await lamp.click()

  await volume(room, fund).click()
  await room.getByRole('button', { name: '解开绸带与蜡封' }).click()
  const desk = room.getByRole('region', { name: '图鉴阅读台' })
  const entry = desk.locator('[data-atlas-record]').first()
  await expect(entry).toBeVisible()
  await Promise.all([
    page.waitForFunction(() => document.querySelector<HTMLElement>('.atlas-room')?.dataset.pageTurning === 'true'),
    entry.click(),
  ])
  await expect(room).toHaveAttribute('data-page-turning', 'false')
  await expect(desk.getByRole('heading', { name: '正文摘录' })).toBeVisible()
  await expect(room.getByRole('complementary', { name: '图鉴左页' }).getByRole('heading', { name: '核查笔记' })).toBeVisible()
})
