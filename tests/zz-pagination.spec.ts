import { randomUUID } from 'node:crypto'
import { expect, test } from '@playwright/test'
import { createPool, transaction } from '../backend/src/db.ts'

test('四页文献与百条以上的审计记录可直接跳页，两个工作区各自记页', async ({ page, baseURL }) => {
  test.setTimeout(60_000)
  const databaseUrl = process.env.DATABASE_URL ?? 'postgresql://zj_course@127.0.0.1:55432/zj_course'
  test.skip(!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(databaseUrl).hostname), '分页压力数据使用本地测试库')
  const token = 'pagination-' + randomUUID().slice(0, 8)
  const api = '/api/v1/admin'
  const headers = { Origin: baseURL! }
  const input = {
    title: `${token} 课程分页核对资料及超长标题排版校验`,
    sourceName: '本地分页检验来源',
    sourceType: '政府动态',
    region: '三亚·海南',
    category: '资金',
    topic: '跨境资金与金融合规',
    summary: '验证真实分页。'.repeat(30),
    evidenceLocator: '测试正文第一段',
    excerpt: '本批独立样件用于核对公开目录与审计分页。',publishDate:'2026-07-27',
    analysis: '分页验收资料。',
  }
  const documents = Array.from({ length: 101 }, (_, index) => ({
    ...input, title: `${input.title} ${index + 1}`, sourceUrl: `https://example.com/${token}/${index + 1}`,
  }))
  const login = await page.request.post(api + '/session', { headers, data: { password: process.env.PW_TEST_ADMIN_PASSWORD } })
  expect(login.ok()).toBeTruthy()
  try {
    for (const batch of [documents.slice(0, 100), documents.slice(100)]) {
      const imported = await page.request.post(api + '/documents/import', { headers, data: { documents: batch } })
      expect(await imported.json()).toEqual({ created: batch.length, skipped: 0 })
    }
    const { items } = await (await page.request.get(`${api}/documents?q=${token}&pageSize=27`)).json()
    expect(items).toHaveLength(27)
    for (const { id, revision } of items) {
      const checked = await page.request.patch(`${api}/documents/${id}?registry=1`, {headers,
        data:{revision,fields:{},check:{state:'excerpt-verified',basis:'核对测试正文第一段。'}}})
      expect(checked.ok()).toBeTruthy()
      const version=(await checked.json()).revision
      expect((await page.request.post(`${api}/documents/${id}/publish`, { headers:{...headers,'If-Match':`"${version}"`} })).ok()).toBeTruthy()
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/documents?q=${token}`)
    const results = page.locator('.atlas-index > li')
    await expect(results).toHaveCount(8)
    await expect(results.first().getByRole('link', { name: '原文' })).toBeVisible()
    await page.getByLabel('跳到文献页码').fill('4')
    await page.getByRole('button', { name: '跳页' }).click()
    await expect(page).toHaveURL(url => url.searchParams.get('page') === '4')
    await expect(results).toHaveCount(3)
    await expect(page.getByRole('heading', { name: '图鉴目录' })).toBeFocused()
    await results.first().locator('[data-atlas-record]').click()
    await page.getByRole('button', { name: '返回目录' }).click()
    await expect(page).toHaveURL(url => url.searchParams.get('page') === '4')
    await page.goto(`/documents?q=${token}&page=999`)
    await expect(page).toHaveURL(url => url.searchParams.get('page') === '4')
    await page.getByRole('button', { name: '检索', exact: true }).click()
    await page.getByRole('searchbox', { name: '检索文献关键词' }).press('Enter')
    await expect(page).toHaveURL(url => !url.searchParams.has('page'))
    await expect(results).toHaveCount(8)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

    await page.goto('/admin')
    const catalog = page.getByRole('button', { name: '直接索引' })
    const audit = async () => {
      await page.getByRole('button',{name:'收件',exact:true}).click()
      await page.getByRole('button',{name:'操作审计'}).click()
    }
    await catalog.click()
    const keyword = page.getByRole('searchbox', { name: '查找件目' })
    await keyword.fill(token)
    await page.getByLabel('跳到资料页码').fill('3')
    await page.getByRole('button', { name: '跳页' }).click()
    const rows = page.locator('.rg-index-list button')
    await expect(rows).toHaveCount(10)
    await expect(page.getByRole('status')).toContainText('第 3 /')
    const firstTitle=await rows.first().textContent()
    await page.keyboard.press('Escape')
    await audit()
    await page.getByLabel('跳到操作记录页码').fill('11')
    await page.getByRole('button', { name: '跳页' }).click()
    const history = await (await page.request.get(api + '/audit?page=11')).json()
    expect(history.total).toBeGreaterThan(100)
    expect(history.items).toHaveLength(10)
    const entries=page.getByRole('list',{name:'操作审计记录'}).getByRole('listitem')
    await expect(entries).toHaveCount(10)
    await expect(entries.first()).toContainText(history.items[0].documentTitle)
    await page.keyboard.press('Escape')
    await catalog.click()
    await expect(keyword).toHaveValue(token)
    await expect(page.getByLabel('跳到资料页码')).toHaveValue('3')
    await expect(rows.first()).toHaveText(firstTitle!)
    await page.keyboard.press('Escape')
    await audit()
    await expect(page.getByLabel('跳到操作记录页码')).toHaveValue('11')
    await expect(entries.first()).toContainText(history.items[0].documentTitle)
  } finally {
    const pool = createPool(databaseUrl)
    const urls = documents.map(document => document.sourceUrl)
    try {
      await transaction(pool, async client => {
        // Only remove records and audit events created by this browser test.
        await client.query(`DELETE FROM document_audit USING documents
          WHERE document_id = documents.id AND source_url = ANY($1::text[])`, [urls])
        await client.query('DELETE FROM documents WHERE source_url = ANY($1::text[])', [urls])
      })
    } finally {
      await pool.end()
    }
  }
})
