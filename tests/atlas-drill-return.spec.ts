import { expect, test } from '@playwright/test'
import { topicOptions } from '../backend/src/topics'

const topic = topicOptions[0]
const returnLabel = '返回证据矿脉剖面'

test('书架资源失败时，矿脉直达、阅读、刷新与十次往返仍可用', async ({ page, request }) => {
  test.setTimeout(90000)
  const conditions = new URLSearchParams({ region: '三亚·海南', q: '跨境', dateFrom: '2020-01-01', dateTo: '2026-12-03', vein: topic })
  const source = '/analytics?' + conditions
  const api = new URLSearchParams(conditions)
  api.delete('vein')
  api.set('topic', topic)
  const response = await request.get('/api/v1/documents?' + api)
  expect(response.ok()).toBeTruthy()
  const { total } = await response.json()
  expect(total).toBeGreaterThan(0)
  let sceneRequests = 0
  await page.route('**/assets/RoomScene-*.js', route => {
    sceneRequests++
    return route.abort('failed')
  })
  await page.goto(source)
  const desk = page.getByRole('region', { name: '图鉴阅读台' })
  for (let i = 0; i < 10; i++) {
    if (i === 2) await page.getByRole('button', { name: '暂停全站动效' }).click()
    if (i === 5) await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.locator('.survey-drill').click()
    await expect(desk.getByRole('status')).toHaveText(total + ' 条文献')
    await expect(page.locator('.atlas-scene, .atlas-seal-actions, .atlas-left-panel')).toHaveCount(0)
    if (i === 0 || i === 3) {
      await desk.locator('[data-atlas-record]').first().click()
      await expect(desk.getByRole('button', { name: '返回目录' })).toBeVisible()
      if (i === 0) {
        await desk.getByRole('button', { name: '返回目录' }).click()
        await desk.locator('[data-atlas-record]').first().click()
        await page.reload()
        await desk.getByRole('link', { name: '打开独立文献页' }).click()
        await page.reload()
      }
    }
    await page.getByRole('link', { name: returnLabel }).click()
    await expect(page).toHaveURL(source)
    await expect(page.locator('.survey-reading h2')).toHaveText(topic)
    if (i === 2) await expect(page.getByRole('button', { name: '播放全站动效' })).toBeVisible()
    if (i >= 5) await expect(page.getByRole('button', { name: '已减少动效' })).toBeDisabled()
  }
  expect(sceneRequests).toBe(0)
})

test('主题书签直接打开目录，外站来源地址不可返回', async ({ page }) => {
  await page.goto('/documents?' + new URLSearchParams({ topic, veinReturn: '//example.org/analytics', mapReturn: 'https://example.org/map' }))
  await expect(page.getByRole('heading', { name: '图鉴目录' })).toBeVisible()
  await expect(page.locator('.atlas-scene, .atlas-seal-actions')).toHaveCount(0)
  await expect(page.getByRole('link', { name: /返回证据矿脉剖面|返回全球勘探图/ })).toHaveCount(0)
})
