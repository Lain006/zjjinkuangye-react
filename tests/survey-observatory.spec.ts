import { expect, test } from '@playwright/test'
import type { Analytics, ComplianceDocument } from '../frontend/src/api'

test('触屏筛选下钻后恢复图版，零记录主题保留为零', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    const { items } = await (await page.request.get('/api/v1/documents?pageSize=20')).json() as { items: ComplianceDocument[] }
    const entry = items.find(item => item.publishDate && item.sourceName.length > 3)!
    const query = new URLSearchParams({
      q: entry.sourceName, region: entry.region, dateFrom: entry.publishDate!, dateTo: entry.publishDate!,
    })
    const summary = await (await page.request.get('/api/v1/analytics?' + query)).json() as Analytics
    const count = summary.topics.find(({ label }) => label === entry.topic)!.count
    await page.goto('/analytics?' + query)
    const graphic = page.locator('.survey-engraving')
    await expect(graphic).toHaveAttribute('data-composition', 'compact')
    await expect(graphic).toHaveAttribute('data-tracing', 'false')
    await expect(page.locator('.vein-flow')).toHaveCount(0)
    await page.getByText('主题图例', { exact: true }).tap()
    const legend = page.getByRole('list', { name: '各主题文献数量与占比' })
    await legend.getByRole('button', { name: new RegExp('^' + entry.topic) }).tap()
    const drill = page.getByRole('link', { name: `查看所选主题文献（${entry.topic}）` })
    await drill.tap()
    await expect(page).toHaveURL(url => url.pathname === '/documents' && url.searchParams.get('topic') === entry.topic
      && [...query].every(([key, value]) => url.searchParams.get(key) === value))
    await expect(page.getByRole('region', { name: '图鉴阅读台' }).getByRole('status')).toContainText(count + ' 条文献')
    await page.goBack()
    await expect(page).toHaveURL(url => url.pathname === '/analytics' && url.searchParams.get('vein') === entry.topic
      && [...query].every(([key, value]) => url.searchParams.get(key) === value))
    await expect(drill).toBeVisible()
    await page.getByText('主题图例', { exact: true }).tap()
    await expect(legend.locator('[aria-pressed=true]')).toContainText(entry.topic)
    const zero = legend.locator('button[data-zero="true"]').first()
    await expect(zero.locator('.theme-share')).toHaveText('0%')
    await zero.tap()
    await expect(page.locator('.survey-reading strong')).toHaveText('0')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  } finally {
    await context.close()
  }
})

test('清除筛选保留同一张图版，真实分布在两个宽度之间平滑更新', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const region = '三亚·海南'
  const scoped = await (await page.request.get('/api/v1/analytics?' + new URLSearchParams({ region }))).json() as Analytics
  const all = await (await page.request.get('/api/v1/analytics')).json() as Analytics
  const topic = all.topics.find(item => {
    const count = scoped.topics.find(({ label }) => label === item.label)?.count ?? 0
    return Math.abs(item.count / all.total - count / scoped.total) > .05
  })!
  await page.goto('/analytics?' + new URLSearchParams({ region }))
  const svg = page.locator('.survey-engraving')
  await expect(svg).toHaveAttribute('data-tracing', 'false')
  const branch = svg.locator('.vein-branch').filter({ hasText: topic.label })
  const original = Number(await branch.getAttribute('data-width'))
  const svgHandle = await svg.elementHandle()
  const bundle = await svg.locator('.vein-branch').evaluateAll(nodes =>
    nodes.reduce((sum, node) => sum + Number(node.getAttribute('data-width')), 0))
  const widthsPromise = branch.evaluate(node => new Promise<number[]>(resolve => {
    const samples: number[] = []
    const observer = new MutationObserver(() => samples.push(Number(node.getAttribute('data-width'))))
    observer.observe(node, { attributes: true, attributeFilter: ['data-width'] })
    setTimeout(() => { observer.disconnect(); resolve(samples) }, 1700)
  }))
  await page.getByRole('button', { name: '清除筛选' }).click()
  await expect(page).toHaveURL('/analytics')
  const final = bundle * topic.count / all.total
  await expect.poll(async () => Number(await branch.getAttribute('data-width'))).toBeCloseTo(final, 5)
  const widths = await widthsPromise
  const [low, high] = [original, final].sort((a, b) => a - b)
  expect(widths.filter(value => value > low + .05 && value < high - .05).length).toBeGreaterThan(2)
  expect(await svg.evaluate((node, first) => first === node, svgHandle)).toBe(true)
})

test('数据服务出错可重试，真实空范围保留图例与清除入口', async ({ page }) => {
  await page.route('**/api/v1/analytics?*', route => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('/analytics?q=atlas-nonexistent-survey-scope')
  await expect(page.getByRole('alert')).toContainText('暂时无法读取数据分析')
  await page.getByRole('button', { name: '重试' }).click()
  await expect(page.getByText('当前范围无文献')).toBeVisible()
  await page.getByText('主题图例', { exact: true }).click()
  const legend = page.getByRole('list', { name: '各主题文献数量与占比' })
  await expect(legend.getByRole('button')).toHaveCount(7)
  await expect(legend.locator('button:not([data-zero="true"])')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '清除筛选' })).toBeVisible()
})
