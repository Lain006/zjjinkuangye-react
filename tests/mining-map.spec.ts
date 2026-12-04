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
  await expect(page.getByRole('heading', { name: '文献图鉴收藏室', exact: true })).toBeVisible()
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
  await expect(page.getByRole('button', { name: '全球总图' })).toHaveAttribute('aria-current', 'location')
  await expect(page.getByText(/GLOBAL MINING ATLAS|全球矿业合规勘探图/)).toHaveCount(0)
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
  const register = page.locator('#atlas-site-register-list')
  await page.getByRole('button', { name: '踏勘目录 · 8 处' }).click()
  const requested = page.waitForRequest(raster)
  await register.getByRole('button', { name: 'Veliki Krivelj 铜矿', exact: true }).click()
  await requested
  try {
    await page.getByRole('button', { name: '全球总图', exact: true }).click()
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

test('八处矿区标记按需打开有来源的业务档案，进入测绘后仍可核查', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/map')
  const markers = page.getByRole('button', { name: /矿区档案与区域测绘$/ })
  await expect(markers).toHaveCount(7)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  for (const marker of await markers.all()) {
    await marker.focus()
    await marker.press('Enter')
    const dossier = page.getByRole('dialog')
    await expect(dossier).toContainText('WGS84')
    await expect(dossier).toContainText('经营与权益')
    await expect(dossier).toContainText('2026-06-30')
    await dossier.getByText('项目资料出处').click()
    await expect(dossier.getByRole('link', { name: /项目概况/ })).toHaveAttribute('href', /zijinmining\.com/)
    if ((await marker.getAttribute('aria-label'))?.includes('Čukaru Peki')) {
      await dossier.getByRole('navigation', { name: '邻近矿区' }).getByRole('button', { name: /Čukaru Peki/ }).click()
      await expect(dossier).toHaveAccessibleName('Čukaru Peki Copper-Gold Mine')
    }
    await dossier.getByRole('button', { name: '合上矿区档案' }).click()
  }
  await markers.filter({ hasText: 'Enterprise' }).press('Enter')
  await page.getByRole('dialog').getByRole('button', { name: /进入区域测绘/ }).click()
  await expect(page).toHaveURL(/site=enterprise/)
  const enter = page.getByRole('button', { name: '进入地景 ↓' })
  await expect(enter).toBeEnabled({ timeout: 15_000 })
})

test('选择的区域测点在近地版画和水彩显色后保持经纬度', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/map?site=julong&view=survey')
  const enter = page.getByRole('button', { name: '进入地景 ↓' })
  await expect(enter).toBeEnabled({ timeout: 15_000 })
  const canvas = page.locator('canvas.atlas-relief')
  const box = (await canvas.boundingBox())!
  await canvas.click({ position: { x: box.width * .43, y: box.height * .57 } })
  await page.mouse.move(0, 0)
  await expect(page.getByRole('button', { name: '恢复矿区主测点' })).toBeAttached()
  const reading = page.locator('.atlas-coordinate')
  const picked = await reading.innerText()
  await enter.click()
  await expect(reading).toHaveText(picked)
  await page.getByRole('button', { name: '铺开彩色地景' }).click()
  await expect(reading).toHaveText(picked)
  await expect(page.locator('.atlas-scale')).toContainText(/km|m/)
})

test('总图墨线按真实共同主题下钻，地区名与原始地理数据分离', async ({ page, request }) => {
  await page.goto('/map')
  await expect(page.locator('.atlas-map-instruments')).toHaveCount(0)
  const sheet = page.getByRole('region', { name: '全球文献地图' })
  const taiwan = sheet.getByRole('button', { name: '中国台湾', exact: true })
  await taiwan.focus()
  await expect(page.locator('.atlas-map-slip')).toHaveText('中国台湾')
  await sheet.focus()
  await page.keyboard.press('+')
  await expect(sheet.locator('g[transform]').first()).toHaveAttribute('transform', /scale\(1\.22\)/)
  await page.keyboard.press('Home')
  const arc = sheet.locator('.atlas-document-arc').first()
  await arc.focus()
  await expect(page.locator('.atlas-map-slip')).toContainText('共同主题')
  await arc.press('Enter')
  const evidence = page.getByRole('region', { name: '文献关联依据' })
  await expect(evidence).toBeVisible()
  const entry = evidence.getByRole('link').first()
  const href = await entry.getAttribute('href')
  const filters = new URL(href!, 'http://test.invalid').searchParams
  for (const key of ['catalog', 'mapReturn']) filters.delete(key)
  const expected = await (await request.get('/api/v1/documents?' + filters)).json() as DocumentList
  await expect(entry).toContainText(expected.total + ' 条')
  await entry.click()
  await expect(page.locator('[data-atlas-record]').first()).toBeVisible()
  await expect(page.locator('.atlas-canvas canvas')).toHaveCount(0)
  await page.getByRole('link', { name: '返回全球勘探图' }).click()
  await expect(evidence).toBeVisible()
  await page.goto('/map?desk=1&q=中华民国&region=台湾')
  await expect(page.getByRole('textbox', { name: '文献检索' })).toHaveValue('中国台湾')
  await expect(page.getByRole('heading', { name: '中国台湾 · 已发布馆藏' })).toBeVisible()
  await expect(page.locator('.atlas-map-slip')).toHaveText('中国台湾')
})
