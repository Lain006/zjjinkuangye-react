import { expect, test } from '@playwright/test'
import type { ResearchIndex } from '../frontend/src/evidenceChamber/model'

test('第四展位和旧入口共用研究室，未知词与读取失败均可恢复', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?object=evidence')
  await page.getByRole('link', { name: '进入证据研究室' }).click()
  await expect(page.getByRole('heading', { name: '证据研究室', exact: true })).toBeVisible()
  for (const alias of ['keywords', 'graph']) {
    await page.goto('/' + alias + '?keyword=missing-research-term')
    await expect(page).toHaveURL(/\/research\?term=missing-research-term$/)
    await expect(page.getByRole('heading', { name: /未找到该研究词|尚无可公开的研究词/ })).toBeVisible()
  }
  await page.route('**/api/v1/research', route => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('/research')
  await expect(page.getByRole('alert')).toContainText('暂时无法读取研究词')
  await page.getByRole('button', { name: '重新读取' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await expect(page.getByRole('button', { name: '研究词索引' })).toBeEnabled()
})

test('从真实关联读到正文及独立详情，刷新保留研究现场', async ({ page, request }) => {
  const response = await request.get('/api/v1/research')
  expect(response.ok()).toBeTruthy()
  const index: ResearchIndex = await response.json()
  if (!index.keywords.length) {
    await page.goto('/research')
    await expect(page.getByRole('heading', { name: '尚无可公开的研究词' })).toBeVisible()
    return
  }
  const first = index.keywords[0]
  const docs = index.documents.filter(doc => doc.keywords.some(k => k.term === first.term))
  expect(docs.length).toBe(first.count)
  const catalogue = await request.get('/api/v1/documents?' + new URLSearchParams({ keyword: first.term }))
  expect((await catalogue.json()).total).toBe(first.count)
  let sceneRequests = 0
  await page.route('**/assets/RoomScene-*.js', route => { sceneRequests++; return route.abort() })
  const query = new URLSearchParams({ term: first.term, doc: docs[0].id, q: first.term.slice(0, 1), cam: '0.0120,0.0180,1.1400' })
  const source = '/research?' + query
  await page.goto(source)
  await page.getByRole('link', { name: '阅读文献正文' }).click()
  const desk = page.getByRole('region', { name: '图鉴阅读台' })
  await expect(desk.getByRole('heading', { name: docs[0].title, exact: true })).toBeVisible()
  await page.reload()
  await desk.getByRole('link', { name: '打开独立文献页' }).click()
  await page.reload()
  await page.getByRole('link', { name: '返回证据研究室' }).click()
  await expect(page).toHaveURL(source)
  await expect(page.getByRole('region', { name: '证据手记' })).toBeVisible()
  expect(sceneRequests).toBe(0)
})

test('词表检索、选择与完整关系可用浏览器前进后退还原', async ({ page, request }) => {
  const index: ResearchIndex = await (await request.get('/api/v1/research')).json()
  test.skip(index.keywords.length < 2, '需要至少两个真实研究词')
  const [first, second] = index.keywords
  await page.goto('/research?' + new URLSearchParams({ term: first.term }))
  await page.getByRole('button', { name: '研究词索引' }).click()
  const field = page.getByRole('textbox', { name: '按名称查找研究词' })
  await field.fill('this-keyword-is-unlisted')
  await expect(page.getByRole('dialog')).toContainText('没有与')
  await field.fill(second.term)
  await page.locator('.ec-term-list button').filter({ has: page.getByText(second.term, { exact: true }) }).click()
  await expect(page.locator('.ec-hub strong')).toHaveText(second.term)
  await page.goBack()
  await expect(field).toHaveValue(second.term)
  await page.goForward()
  await expect(page.locator('.ec-hub strong')).toHaveText(second.term)
  await page.getByRole('button', { name: '全部关系' }).click()
  await expect(page.locator('.ec-related-list li')).toHaveCount(second.count)
  await page.reload()
  await expect(page.getByRole('dialog')).toContainText(second.term + '的完整关系')
  await page.getByRole('link', { name: '打开筛选目录' }).click()
  await expect(page.getByRole('region', { name: '图鉴阅读台' }).getByRole('status')).toHaveText(second.count + ' 条文献')
  await page.getByRole('link', { name: '返回证据研究室' }).click()
  await expect(page.locator('.ec-related-list li')).toHaveCount(second.count)
})
