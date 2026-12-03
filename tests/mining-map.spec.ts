import { expect, test } from '@playwright/test'
import type { Analytics, DocumentList } from '../frontend/src/api'

test('地区文献索引按现有条件计数，区分全球标签和全部地区', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const global = await request.get('/api/v1/documents?' + new URLSearchParams({ region: '全球', pageSize: '30' }))
  expect(global.ok()).toBeTruthy()
  const globalDocs = await global.json() as DocumentList
  const catalogue = globalDocs.total ? globalDocs : await (await request.get('/api/v1/documents?pageSize=30')).json() as DocumentList
  const source = catalogue.items.find(item => item.publishDate)!
  expect(source).toBeTruthy()
  const filters = new URLSearchParams({ dateFrom: source.publishDate!, dateTo: source.publishDate!, sourceType: source.sourceType })
  const scope = await (await request.get('/api/v1/analytics?' + filters)).json() as Analytics
  const count = scope.regions.find(item => item.label === '全球')?.count ?? 0
  const query = new URLSearchParams(filters)
  query.set('region', '全球')
  await page.goto('/map?' + query)
  await page.getByRole('button', { name: /地区文献索引/ }).click()
  const desk = page.getByRole('complementary', { name: '证据索引' })
  const region = desk.getByRole('combobox', { name: '地区', exact: true })
  await expect(region).toHaveValue('全球')
  await expect(region.locator('option:checked')).toHaveText('全球 · ' + count + ' 条')
  if (globalDocs.total) {
    await desk.getByText(/全球、跨区域及未定位馆藏/).click()
    await expect(desk.getByRole('button', { name: '全球 · ' + count + ' 条', exact: true })).toHaveAttribute('aria-pressed', 'true')
  }
  await expect(desk.getByText('正式馆藏 · ' + count + ' 条')).toBeVisible()
  const library = desk.getByRole('link', { name: '以同一条件打开文献库' })
  await library.click()
  await expect(page).toHaveURL(url => url.pathname === '/documents' && [...query].every(([key, value]) => url.searchParams.get(key) === value))
  await page.getByRole('link', { name: '返回全球勘探图' }).click()
  await expect(region).toHaveValue('全球')
  await region.selectOption('')
  await expect(desk.getByRole('heading', { name: '全部地区 · 已发布馆藏' })).toBeVisible()
  await expect(desk.getByText('正式馆藏 · ' + scope.total + ' 条')).toBeVisible()
  await page.goBack()
  await expect(region).toHaveValue('全球')
})

test('风险地图与收藏室共享筛选，返回恢复证据页和地景', async ({ page, request }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const query = new URLSearchParams({ region: '中国', pageSize: '6' })
  const response = await request.get('/api/v1/documents?' + query)
  expect(response.ok()).toBeTruthy()
  const { total, items } = await response.json()
  expect(total).toBeGreaterThan(0)

  await page.goto('/documents?' + new URLSearchParams({ region: '中国', mode: 'research' }))
  await page.getByRole('link', { name: '在风险地图核查' }).click()
  await expect(page).toHaveURL(/\/map\?/)
  const desk = page.getByRole('complementary', { name: '证据索引' })
  await expect(desk.getByText('正式馆藏 · ' + total + ' 条')).toBeVisible()
  await page.getByRole('button', { name: items[0].title, exact: true }).click()
  await desk.getByRole('link', { name: '完整文献' }).click()
  await expect(page).toHaveURL(new RegExp('/documents/' + items[0].id))
  await page.getByRole('link', { name: '返回全球勘探图' }).click()
  await expect(desk.getByRole('button', { name: items[0].title, exact: true })).toHaveAttribute('aria-expanded', 'true')
  await page.getByRole('button', { name: '收起证据索引' }).click()
  await page.getByRole('button', { name: '地景踏勘', exact: true }).click()
  await expect(page.getByRole('button', { name: '铺开彩色地景' })).toBeVisible({ timeout: 15_000 })
  await page.getByRole('button', { name: '铺开彩色地景' }).click()
  await expect(page.getByRole('button', { name: '回到版画' })).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: '铺开彩色地景' })).toBeVisible()
  await page.goForward()
  await expect(page.getByRole('button', { name: '回到版画' })).toBeVisible()

  await page.getByRole('button', { name: /证据索引 · 馆藏/ }).click()
  await desk.getByRole('link', { name: '以同一条件打开文献库' }).click()
  await expect(page.getByRole('heading', { name: '文献图鉴收藏室，合规文献库' })).toBeVisible()
  await page.getByRole('link', { name: '返回全球勘探图' }).click()
  await expect(page.getByRole('button', { name: '回到版画' })).toBeVisible({ timeout: 15_000 })
  await expect(desk.getByText('正式馆藏 · ' + total + ' 条')).toBeVisible()
})

test('无 WebGL 时保留馆藏零记录、矿区原始资料和图鉴总索引', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (...args: Parameters<typeof getContext>) {
      if (String(args[0]).startsWith('webgl')) return null
      return getContext.apply(this, args)
    } as typeof getContext
  })
  await page.goto('/map?site=buritica&view=field&desk=1')
  await expect(page.getByRole('heading', { name: 'Buriticá 金矿', exact: true })).toBeVisible()
  await expect(page.getByRole('alert').getByText(/地表暂不可绘制/)).toBeVisible()
  const desk = page.getByRole('complementary', { name: '证据索引' })
  await expect(desk.getByText('正式馆藏 · 0 条')).toBeVisible()
  await expect(desk.getByRole('region', { name: '矿区专属来源' }).getByRole('link')).toHaveCount(2)
  await page.getByRole('button', { name: '图鉴总索引' }).click()
  await page.getByRole('dialog').getByRole('link', { name: /文献库/ }).click()
  await expect(page).toHaveURL(/\/documents$/)
  await page.getByRole('button', { name: '图鉴总索引' }).click()
  await page.getByRole('dialog').getByRole('link', { name: /风险地图/ }).click()
  await expect(page.getByRole('heading', { name: '全球矿业合规勘探图' })).toBeVisible()
})

test('跨场景快速切换时晚到的旧栅格不能覆盖当前地景', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const raster = '**/krivelj-surface-*.png'
  const held = Promise.withResolvers<void>()
  await page.route(raster, async route => {
    await held.promise
    await route.continue()
  })
  await page.goto('/map')
  const country = page.getByLabel('选国家或地区')
  const register = page.locator('#atlas-site-register-list')
  await country.selectOption('SRB')
  const requested = page.waitForRequest(raster)
  await register.getByRole('button', { name: 'Veliki Krivelj 铜矿', exact: true }).click()
  await requested
  try {
    await page.getByRole('button', { name: '全球总图', exact: true }).click()
    await country.selectOption('COL')
    await register.getByRole('button', { name: 'Buriticá 金矿', exact: true }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Buriticá 金矿' })).toBeVisible()
    await expect(page.getByText(/75\.8885°W/)).toBeVisible({ timeout: 15_000 })
  } finally {
    held.resolve()
  }
  await expect(page.getByRole('button', { name: '进入地景 ↓' })).toBeEnabled()
  await page.getByRole('button', { name: '进入地景 ↓' }).click()
  await expect(page.getByRole('button', { name: '铺开彩色地景' })).toBeVisible()
  await expect(page.getByText(/75\.8885°W/)).toBeVisible()
})
