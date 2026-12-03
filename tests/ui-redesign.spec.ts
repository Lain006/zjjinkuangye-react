import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { topicOptions } from '../backend/src/topics'

test('正式手记序章可暂停并记住选择，减少动态时直接打开巡览', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  const journal = page.locator('.journal')
  await expect(journal).toHaveAttribute('data-chapter', 'opening')
  const pause = page.getByRole('button', { name: '暂停', exact: true })
  await pause.focus()
  await page.keyboard.press('Enter')
  await expect(journal).toHaveAttribute('data-motion', 'paused')
  const unfold = () => journal.evaluate(node => getComputedStyle(node).getPropertyValue('--unfold'))
  const stopped = await unfold()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  expect(await unfold()).toBe(stopped)
  await page.reload()
  const resume = page.getByRole('button', { name: '继续', exact: true })
  await expect(resume).toBeVisible()
  await resume.click()
  await expect(journal).toHaveAttribute('data-motion', 'running')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(journal).toHaveAttribute('data-chapter', 'gallery')
  await expect(page.getByRole('button', { name: '减少动态', exact: true })).toBeDisabled()
})

test('预览与所选来源一致，打开详情后可以返回原检索', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const query = new URLSearchParams({ category: '跨境资金' })
  const { items } = await (await page.request.get('/api/v1/documents?' + query)).json()
  const doc = items[1]
  await page.goto('/documents?' + query)
  const desk = page.getByRole('region', { name: '图鉴阅读台' })
  await desk.getByRole('button', { name: new RegExp(doc.title.slice(0, 8)) }).click()
  await expect(desk.getByRole('link', { name: '打开原始出处' })).toHaveAttribute('href', doc.sourceUrl)
  await desk.getByRole('link', { name: '打开独立文献页' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(doc.title)
  await page.getByRole('link', { name: '返回文献库' }).click()
  await expect(page).toHaveURL(url => url.searchParams.get('category') === '跨境资金')
})

test('主题图例和 API 一致，键盘点选并带条件下钻', async ({ page }) => {
  const query = new URLSearchParams({ region: '三亚·海南' })
  const { topics, total } = await (await page.request.get('/api/v1/analytics?' + query)).json()
  const percent = new Intl.NumberFormat('zh-CN', { style: 'percent', maximumFractionDigits: 1 })
  await page.goto('/analytics?' + query)
  await page.getByRole('heading', { name: '证据矿脉剖面' }).waitFor()
  await expect(page.getByRole('tab', { name: '数量列表' })).toHaveCount(0)
  await page.getByText('主题图例', { exact: true }).click()
  const legend = page.getByRole('list', { name: '各主题文献数量与占比' })
  await expect(legend.getByRole('button')).toHaveCount(topicOptions.length)
  for (const label of topicOptions) {
    const count = topics.find((topic: { label: string; count: number }) => topic.label === label)?.count ?? 0
    const button = legend.getByRole('button', { name: new RegExp('^' + label) })
    await expect(button.locator('.theme-count')).toHaveText(String(count))
    await expect(button.locator('.theme-share')).toHaveText(percent.format(count / total))
  }
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(scan.violations.filter(v => v.impact === 'critical' || v.impact === 'serious')).toEqual([])
  const { label, count } = topics[0]
  await legend.getByRole('button', { name: new RegExp('^' + label) }).press('Enter')
  await expect(page.locator('.vein-pulse')).toHaveCSS('animation-name', 'survey-seam-flow')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.vein-pulse')).toHaveCount(0)
  await page.getByRole('link', { name: `查看所选主题文献（${label}）` }).click()
  await expect(page).toHaveURL(url => url.searchParams.get('topic') === label && url.searchParams.get('region') === '三亚·海南')
  await expect(page.getByRole('region', { name: '图鉴阅读台' }).getByRole('status')).toContainText(count + ' 条文献', { timeout: 20000 })
})

test('矿脉自动换支、悬停优先且不改变选中主题，暂停后静止', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/analytics')
  const idle = page.locator('.vein-flow--idle')
  const hover = page.locator('.vein-flow--hover')
  const selected = page.locator('.survey-legend [aria-pressed=true]')
  await expect(selected).toHaveCount(1)
  const selection = (await selected.textContent()) ?? ''
  await expect(idle).toHaveCount(1)
  const initialPath = await idle.getAttribute('d')
  await expect.poll(async () => {
    const path = await idle.evaluateAll(nodes => nodes[0]?.getAttribute('d'))
    return Boolean(path && path !== initialPath)
  }, { timeout: 5500 }).toBe(true)
  const branch = page.locator('.vein-branch[role="button"]').last()
  await branch.locator('.vein-end').hover()
  await expect(hover).toHaveCount(1)
  await expect(branch.locator('.vein-flow--hover')).toHaveCount(1)
  await expect(idle).toHaveCount(0)
  await expect(selected).toHaveText(selection)
  const preview = await branch.getAttribute('data-label')
  await expect(page.locator('.survey-reading h2')).toHaveText(preview!)
  await expect(page.getByRole('link', { name: `查看所选主题文献（${preview}）` })).toBeVisible()
  await page.getByRole('button', { name: '暂停全站动效' }).click()
  await expect(page.locator('.vein-flow')).toHaveCount(0)
  await page.getByRole('button', { name: '播放全站动效' }).click()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator('.vein-flow')).toHaveCount(0)
})

test('矿脉按真实占比分拆，连续选择后铜线连到相符的文献', async ({ page }) => {
  const { topics, total }: { topics: { label: string; count: number }[]; total: number } =
    await (await page.request.get('/api/v1/analytics')).json()
  await page.goto('/analytics')
  const branches = page.getByRole('group', { name: '按文献数量分岔的主题矿脉' })
  await expect(branches.getByRole('button')).toHaveCount(topics.length)
  const widths = await branches.locator('.vein-branch').evaluateAll(groups =>
    groups.map(node => ({ label: node.getAttribute('data-label'), width: Number(node.getAttribute('data-width')) })))
  const fullWidth = widths.reduce((sum, group) => sum + group.width, 0)
  for (const category of topics) {
    expect(widths.find(group => group.label === category.label)!.width / fullWidth).toBeCloseTo(category.count / total, 5)
    const branch = branches.getByRole('button', { name: new RegExp(`^选择主题 ${category.label}，${category.count} 条`) })
    await branch.locator('.vein-end').click()
    await expect(branch).toHaveAttribute('aria-pressed', 'true')
    const readout = page.locator('.survey-legend [aria-pressed=true]')
    await expect(readout).toContainText(category.label)
    expect(await readout.evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0)
  }
  const chosen = topics[0]
  const target = branches.getByRole('button', { name: new RegExp(`^选择主题 ${chosen.label}，${chosen.count} 条`) })
  await target.focus()
  await page.keyboard.press('Space')
  await expect(target).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: `查看所选主题文献（${chosen.label}）` }).click()
  await expect(page).toHaveURL(url => url.pathname === '/documents' && url.searchParams.get('topic') === chosen.label)
  await expect(page.getByRole('region', { name: '图鉴阅读台' }).getByRole('status')).toContainText(chosen.count + ' 条文献', { timeout: 20000 })
  await expect(page.locator('.route-carry path')).toHaveAttribute('d', /^M /)
  const row = page.locator('[data-atlas-record]').first()
  await row.click()
  await expect(page.getByRole('link', { name: '打开原始出处' })).toHaveAttribute('href', /^https?:/)
  await page.goBack()
  await page.goBack()
  await expect(page).toHaveURL(url => url.pathname === '/analytics' && url.searchParams.get('vein') === chosen.label)
  await expect(page.getByRole('heading', { level: 1, name: '证据矿脉剖面' })).toBeVisible()
  await expect(page.getByRole('tablist')).toHaveCount(0)
  await expect(page.locator('.survey-legend [aria-pressed=true]')).toContainText(chosen.label)
})

test('旧时间分析保留日期和地区，收藏室可按月份或单日核对真实文献', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { items } = await (await page.request.get('/api/v1/documents?pageSize=20')).json()
  const entry = items.find((item: { publishDate: string | null }) => item.publishDate)
  const range = new URLSearchParams({ region: entry.region, dateFrom: entry.publishDate, dateTo: entry.publishDate })
  const { total } = await (await page.request.get('/api/v1/documents?' + range)).json()
  await page.goto('/analytics?view=time&' + range)
  await expect(page).toHaveURL(url => url.pathname === '/documents' && !url.searchParams.has('view')
    && [...range].every(([key, value]) => url.searchParams.get(key) === value))
  const desk = page.getByRole('region', { name: '图鉴阅读台' })
  await expect(desk.getByRole('status')).toContainText(total + ' 条文献')
  await page.getByRole('button', { name: /^筛选/ }).click()
  const dialog = page.getByRole('dialog', { name: '筛选文献' })
  await expect(dialog.getByLabel('起始')).toHaveValue(entry.publishDate)
  await expect(dialog.getByLabel('结束')).toHaveValue(entry.publishDate)
  await dialog.getByLabel('按月选取').fill('2024-02')
  await expect(dialog.getByLabel('起始')).toHaveValue('2024-02-01')
  await expect(dialog.getByLabel('结束')).toHaveValue('2024-02-29')
  await dialog.getByRole('button', { name: '应用筛选' }).click()
  const february = new URLSearchParams({ region: entry.region, dateFrom: '2024-02-01', dateTo: '2024-02-29' })
  await expect(page).toHaveURL(url => [...february].every(([key, value]) => url.searchParams.get(key) === value))
  const februaryDocs = await (await page.request.get('/api/v1/documents?' + february)).json()
  await expect(desk.getByRole('status')).toContainText(februaryDocs.total + ' 条文献')
})

test('未指定时间的旧入口进入年代轴，年月书签恢复相交日期', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/analytics?view=time')
  await expect(page).toHaveURL('/documents')
  await expect(page.getByRole('combobox', { name: '按发布年份筛选' })).toBeVisible()
  await page.goto('/analytics?view=time&year=2024&month=2&dateFrom=2024-02-11')
  await expect(page).toHaveURL(url => url.pathname === '/documents' && url.searchParams.get('dateFrom') === '2024-02-11'
    && url.searchParams.get('dateTo') === '2024-02-29')
  await page.goBack()
  await expect(page).toHaveURL('/documents')
})

test('旧地区分析进入地图证据索引，下钻保留原地区与日期', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const { items } = await (await page.request.get('/api/v1/documents?pageSize=20')).json()
  const entry = items.find((item: { publishDate: string | null }) => item.publishDate)
  const range = new URLSearchParams({ region: entry.region, dateFrom: entry.publishDate, dateTo: entry.publishDate })
  const { total } = await (await page.request.get('/api/v1/documents?' + range)).json()
  await page.goto('/analytics?view=regions&' + range)
  await expect(page).toHaveURL(url => url.pathname === '/map' && url.searchParams.get('desk') === '1'
    && [...range].every(([key, value]) => url.searchParams.get(key) === value))
  const evidence = page.getByRole('complementary', { name: '证据索引' })
  await expect(evidence.getByLabel('地区', { exact: true })).toHaveValue(entry.region)
  await expect(evidence.getByText('正式馆藏 · ' + total + ' 条')).toBeVisible()
  await evidence.getByRole('link', { name: '以同一条件打开文献库' }).click()
  await expect(page).toHaveURL(url => url.pathname === '/documents'
    && [...range].every(([key, value]) => url.searchParams.get(key) === value))
  await expect(page.getByRole('region', { name: '图鉴阅读台' }).getByRole('status')).toContainText(total + ' 条文献')
  await page.goBack()
  await expect(evidence.getByText('正式馆藏 · ' + total + ' 条')).toBeVisible()
})

test('无效分析视图回到矿脉并保持筛选', async ({ page }) => {
  await page.goto('/analytics?view=invalid&region=' + encodeURIComponent('中国'))
  await expect(page.getByRole('heading', { name: '证据矿脉剖面' })).toBeVisible()
  await expect(page.getByRole('tablist')).toHaveCount(0)
  const link = page.getByRole('link', { name: '查看范围内文献' })
  await expect(link).toHaveAttribute('href', /^\/documents\?region=/)
  const destination = new URL((await link.getAttribute('href'))!, page.url())
  expect(destination.searchParams.get('region')).toBe('中国')
})

test('点光会转向最后落点，暂停和减少动态都能跨页生效', async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 850 })
  await page.goto('/admin')
  await page.getByRole('navigation', { name: '主导航' }).waitFor()
  await page.mouse.click(14, 165)
  await page.mouse.click(10, 255)
  const pool = page.locator('.stage-spotlight .lamp-pool')
  await expect.poll(() => pool.evaluate((element: SVGGElement) => {
    const transforms = element.transform.baseVal
    if (!transforms.numberOfItems) return null
    const { e, f } = transforms.getItem(0).matrix
    return [Math.round(e * 1000) / 1000, Math.round(f * 1000) / 1000]
  })).toEqual([10, 255])
  await expect(page.locator('.stage-spotlight')).toHaveCSS('opacity', '0')
  await page.getByRole('button', { name: '暂停全站动效' }).click()
  await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '文献库' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-motion', 'paused')
  await expect(page.locator('.stage-spotlight')).toHaveCount(0)
  await expect(page.locator('.expedition-shell')).toHaveAttribute('data-motion', 'paused')
  await page.reload()
  await expect(page.getByRole('button', { name: '播放全站动效' })).toBeVisible()
})

test('维护目录在窄屏保留行操作，桌面与移动均可读取标题及按钮', async ({ page, baseURL }, testInfo) => {
  if (!baseURL) throw new Error('需要端到端测试站点')
  const response = await page.request.post('/api/v1/admin/session', {
    headers: { Origin: baseURL }, data: { password: process.env.PW_TEST_ADMIN_PASSWORD },
  })
  expect(response.ok()).toBe(true)
  await page.goto('/admin')
  await page.getByRole('group', { name: '按资料状态筛选' }).getByRole('button', { name: '已发布' }).click()
  const table = page.getByRole('table', { name: '资料目录' })
  const action = table.getByRole('button', { name: /^归档《/ }).first()
  for (const width of [320, 390, 740, 741, 768, 1020, 1021, 1440]) {
    await page.setViewportSize({ width, height: width <= 740 ? 844 : 900 })
    await expect(action).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    if (width === 390 || width === 1440) {
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await page.screenshot({ path: testInfo.outputPath(`maintenance-${width}.png`) })
      const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      expect(scan.violations).toEqual([])
    }
  }
})
