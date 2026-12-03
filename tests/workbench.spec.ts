import { randomUUID } from 'node:crypto'
import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const admin = '/api/v1/admin'
const base = 'http://127.0.0.1:3101'

test('正式手记连接收藏室，专题深链接可核对原始出处', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=gallery&object=library')
  await page.locator('.journal-destination').getByRole('link', { name: '进入文献收藏室' }).click()
  await expect(page).toHaveURL('/documents')
  await expect(page.getByRole('heading', { name: '文献图鉴收藏室', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '检索', exact: true }).click()
  await page.getByRole('searchbox', { name: '检索文献关键词' }).fill('紫金')
  await page.getByRole('searchbox', { name: '检索文献关键词' }).press('Enter')
  await expect(page).toHaveURL(url => url.pathname === '/documents' && url.searchParams.get('q') === '紫金')
  await page.goto('/documents?category=' + encodeURIComponent('跨境资金') + '&page=999999')
  await expect(page).toHaveURL((url) => url.searchParams.get('category') === '跨境资金' && !url.searchParams.has('page'))
  const response = await page.request.get('/api/v1/documents?category=' + encodeURIComponent('跨境资金'))
  const { items } = await response.json()
  await page.goto('/documents/' + items[0].id)
  await expect(page.getByRole('heading', { name: items[0].title, exact: true })).toBeVisible()
  await expect(page.getByRole('main')).toBeFocused()
  await expect(page.getByRole('link', { name: '打开原始出处' })).toHaveAttribute('href', items[0].sourceUrl)
})

test('320px 手记的五个空间和证据矿脉入口', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/')
  const index = page.getByRole('navigation', { name: '选择研究空间' })
  await expect(index.getByRole('button')).toHaveText(['I', 'II', 'III', 'IV', 'V'])
  await page.keyboard.press('End')
  await expect(index.getByRole('button', { name: '档案编目室' })).toHaveAttribute('aria-current', 'step')
  await expect(page.getByRole('button', { name: '下一件' })).toBeDisabled()
  await page.keyboard.press('Home')
  await expect(page.getByRole('button', { name: '上一件' })).toBeDisabled()
  await index.getByRole('button', { name: '证据矿脉图' }).click()
  await expect(index.getByRole('button', { name: '证据矿脉图' })).toHaveAttribute('aria-current', 'step')
  await expect(page.locator('[data-orbit-item="veins"]')).toHaveAttribute('data-front', 'true')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await page.getByRole('button', { name: '聚焦证据矿脉图' }).click()
  await page.locator('.journal-destination').getByRole('link', { name: '查阅证据矿脉剖面' }).click()
  await expect(page).toHaveURL('/analytics')
  await expect(page.getByRole('heading', { name: '证据矿脉剖面' })).toBeVisible()
})

test('旧首页展位定位到现行空间并带上地区查询', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=gallery&object=instruments')
  await expect(page).toHaveURL(url => url.searchParams.get('object') === 'veins')
  await expect(page.locator('.journal-destination a')).toHaveAttribute('href', '/analytics')
  await page.goto('/?space=mining&region=' + encodeURIComponent('全球'))
  await expect(page).toHaveURL(url => url.searchParams.get('object') === 'map' && !url.searchParams.has('space'))
  await page.locator('.journal-destination a').click()
  await expect(page).toHaveURL(url => url.pathname === '/map' && url.searchParams.get('region') === '全球' && url.searchParams.get('desk') === '1')
  await page.goBack()
  await expect(page.getByRole('button', { name: '退出聚焦' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page).not.toHaveURL(/object=|space=/)
  await page.goto('/assets/beneath-the-surface-VWPBa_bU.html?lang=zh')
  await expect(page).toHaveURL('/map?site=zijinshan&view=survey')
  await expect(page.getByRole('heading', { level: 1, name: '紫金山金铜矿' })).toBeVisible()
})

test('正式手记保留全幅图版和轨道聚焦的浏览器历史', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?view=gallery')
  await page.getByRole('link', { name: '全幅图版' }).click()
  await expect(page.locator('.journal')).toHaveAttribute('data-chapter', 'plate')
  await expect(page.locator('.jm-geographic svg').first()).toBeVisible()
  await page.getByRole('link', { name: '返回手记' }).click()
  await expect(page.locator('.journal')).toHaveAttribute('data-chapter', 'gallery')
  await page.getByRole('button', { name: '聚焦图鉴收藏室' }).click()
  await expect(page).toHaveURL(url => url.searchParams.get('object') === 'library')
  await page.goBack()
  await expect(page.locator('.journal')).toHaveAttribute('data-focused', 'false')
  await expect(page.getByRole('navigation', { name: '选择研究空间' })).toBeVisible()
})

test('测试资料保存、发布、独立会话可查与归档', async ({ page, browser, playwright }) => {
  const visitor = await playwright.request.newContext({ baseURL: base })
  const writes = { Origin: base }
  const suffix = randomUUID()
  const title = '课程验证 跨境资金 ' + suffix.slice(0, 8)
  const input = {
    title,
    sourceName: '课程验证来源',
    sourceUrl: 'https://example.com/course-verification/' + suffix,
    sourceType: '政府动态',
    region: '三亚·海南',
    category: '跨境资金',
    summary: '仅用于验证开发环境写入及公开检索。',
    excerpt: '独立测试稿记载，本件用于验证课程文献公开检索。',
    evidenceLocator: '测试原文第1段',
    analysis: '验证文献发布所需的课程分析字段。',
    publishDate: '2026-07-27',
  }
  expect((await visitor.post(admin + '/documents', { headers: writes, data: input })).status()).toBe(401)
  const signedIn = await page.request.post(admin + '/session', { headers: writes, data: { password: process.env.PW_TEST_ADMIN_PASSWORD } })
  expect(signedIn.ok()).toBeTruthy()
  const created = await page.request.post(admin + '/documents', { headers: writes, data: input })
  expect(created.status()).toBe(201)
  const { id } = await created.json()
  expect((await page.request.post(admin + '/documents', { headers: writes, data: input })).status()).toBe(409)

  try {
    expect((await visitor.get('/api/v1/documents/' + id)).status()).toBe(404)
    const openAnalytics = await page.context().newPage()
    await openAnalytics.goto('/analytics?q=' + encodeURIComponent(title))
    await expect(openAnalytics.getByText('当前范围无文献')).toBeVisible()
    await page.goto('/admin?file='+id)
    await expect(page).toHaveURL('/registry?file='+id)
    await page.getByText('发布与 AI 授权',{exact:true}).click()
    await expect(page.getByRole('button',{name:'正式发布'})).toBeDisabled()
    await page.getByRole('button',{name:'编辑核验表'}).click()
    await page.getByLabel('本次核验状态').selectOption('excerpt-verified')
    await page.getByLabel('核验依据',{exact:true}).fill('隔离库课程测试原稿第1段与摘录一致。')
    await page.getByRole('button',{name:'保存草稿'}).click()
    await expect(page.getByText('已保存 · 服务器确认')).toBeVisible()
    await page.getByRole('button',{name:'返回卷宗'}).click()
    await page.getByText('发布与 AI 授权',{exact:true}).click()
    await page.getByRole('button',{name:'正式发布'}).click()
    await expect.poll(async () => (await visitor.get('/api/v1/documents/' + id)).status()).toBe(200)
    await expect(openAnalytics.getByRole('heading', { name: '证据矿脉剖面' })).toBeVisible()
    await openAnalytics.getByText('主题图例', { exact: true }).click()
    await expect(openAnalytics.locator('.survey-legend').getByRole('button', { name: /^跨境资金与金融合规/ })
      .locator('.theme-count')).toHaveText('1')
    await openAnalytics.close()

    const clean = await browser.newContext({ baseURL: base })
    try {
      const anonymous = await clean.newPage()
      await anonymous.goto('/documents/' + id)
      await expect(anonymous.getByRole('heading', { name: title })).toBeVisible()
      await expect(anonymous.getByRole('link', { name: '打开原始出处' })).toHaveAttribute('href', input.sourceUrl)
      await anonymous.goto('/analytics')
      const topic = '跨境资金与金融合规'
      await anonymous.getByText('主题图例', { exact: true }).click()
      await anonymous.getByRole('list', { name: '各主题文献数量与占比' }).getByRole('button', { name: new RegExp('^' + topic) }).click()
      await anonymous.getByRole('link', { name: `查看所选主题文献（${topic}）` }).click()
      await expect(anonymous).toHaveURL(/\/documents\?topic=/)
      const data = await (await visitor.get('/api/v1/documents?q=' + encodeURIComponent(title))).json()
      expect(data.items.map((item: {id: string}) => item.id)).toEqual([id])
    } finally {
      await clean.close()
    }
    await page.getByRole('button', { name: '撤回至草稿' }).click()
    await expect.poll(async () => (await visitor.get('/api/v1/documents/' + id)).status()).toBe(404)
    await page.getByRole('button', { name: '归档卷宗' }).click()
    await expect(page.getByText('卷宗已归档。')).toBeVisible()
    await expect.poll(async () => (await visitor.get('/api/v1/documents/' + id)).status()).toBe(404)
    const audit = await (await page.request.get(admin + '/audit')).json()
    expect(audit.items.filter((entry: {documentId: string}) => entry.documentId === id).map((entry: {action: string}) => entry.action)).toEqual(['archive','withdraw','publish','update','create'])
  } finally {
    await visitor.dispose()
  }
})

test('检索故障有重试入口并重新载入实际结果', async ({ page }) => {
  const api = '**/api/v1/documents*'
  await page.route(api, (route) => route.abort('failed'), { times: 1 })
  await page.goto('/documents')
  const retry = page.getByRole('button', { name: '重试' })
  await expect(retry).toBeVisible()
  await retry.click()
  await expect(retry).toBeHidden()
  await page.getByRole('button', { name: '馆藏目录', exact: true }).click()
  await expect(page.getByRole('button', { name: /伴企扬帆出海/ })).toBeVisible()
})

test('窄屏筛选、键盘关闭、可访问性和视口宽度', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/documents')
    await expect(page.getByRole('heading', { name: '文献图鉴收藏室', exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width + 1)
  }
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(scan.violations.filter(({ impact }) => impact === 'critical' || impact === 'serious')).toEqual([])
  await page.setViewportSize({ width: 390, height: 844 })
  const filters = page.getByRole('button', { name: '筛选', exact: true })
  await filters.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: '筛选文献' })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(filters).toBeFocused()
})

test('管理员从 Excel、CSV 与旧版 JSON 导入待核验草稿', async ({ page }) => {
  const api = '/api/v1/admin'
  const token = randomUUID().slice(0, 8)
  const source = 'https://example.com/import/' + token
  const fixture = {
    title: '批量导入验证 ' + token, sourceName: '来源验证', sourceUrl: source,
    sourceType: '政策文件', region: '国际', category: '跨境资金', collectDate: '2026-11-23',
  }
  const login = await page.request.post(api + '/session', { headers: { Origin: base }, data: { password: process.env.PW_TEST_ADMIN_PASSWORD } })
  expect(login.ok()).toBeTruthy()
  await page.goto('/admin')
  const { utils, write } = await import('xlsx')
  const workbook = utils.book_new()
  utils.book_append_sheet(workbook, utils.json_to_sheet([fixture]), '合规数据')
  const files = [
    { name: '资料.xlsx', mimeType: 'application/octet-stream', buffer: write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer },
    { name: '资料.xls', mimeType: 'application/octet-stream', buffer: write(workbook, { type: 'buffer', bookType: 'biff8' }) as Buffer },
    { name: '资料.csv', mimeType: 'text/csv', buffer: Buffer.from('\uFEFF' + utils.sheet_to_csv(workbook.Sheets['合规数据'])) },
    { name: '资料.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify([{ ...fixture, id: 33, status: 'published' }])) },
  ]
  for (const [index, file] of files.entries()) {
    await page.getByRole('button', { name:'收件', exact:true }).click()
    await page.getByRole('button', { name: '批量导入', exact: true }).click()
    await page.getByLabel('选择导入文件').setInputFiles(file)
    await expect(page.getByText(fixture.title + ' · 国际')).toBeVisible()
    await page.getByRole('button', { name: '导入为草稿' }).click()
    await expect(page.getByRole('status').filter({ hasText: index === 0 ? '导入草稿 1 件' : '重复跳过 1 件' })).toBeVisible()
  }
  const list = await page.request.get(api + '/documents?q=' + token)
  const {items} = await list.json()
  expect(items.map((item: {status: string}) => item.status)).toEqual(['draft'])
  const publicList = await (await page.request.get('/api/v1/documents?q=' + token)).json()
  expect(publicList.total).toBe(0)
})
