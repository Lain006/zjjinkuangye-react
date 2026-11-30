import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/**
 * React V2 (ASSAY ATLAS) regression suite.
 *
 * These tests exercise the public evidence workflow and the maintenance console
 * against the real Express + PostgreSQL stack. They assert business outcomes and
 * the signature interactions of the new design, not pixel positions.
 */

const publicAxe = ['/', '/documents', '/analytics']

async function openAnalytics(page: Page) {
  await page.goto('/analytics')
  await expect(page.locator('.analysis-total strong')).toBeVisible()
}

test.describe('public evidence platform', () => {
  test('home shows real counts and the seven-layer core instrument', async ({ page, request }) => {
    const analytics = await (await request.get('/api/v1/analytics')).json()
    expect(analytics.total).toBeGreaterThan(0)
    await page.goto('/')
    await expect(page.locator('.hero-stats dd').first()).toHaveText(String(analytics.total))
    await expect(page.locator('.core-row')).toHaveCount(7)
    await expect(page.locator('.core-ledger-title')).toContainText('层')

    // Selecting a sampled stratum drives the readout and the drill callout.
    await page.locator('.core-row', { hasText: '跨境资金与金融合规' }).click()
    await expect(page.locator('.core-readout-topic')).toHaveText('跨境资金与金融合规')
    await expect(page.locator('.core-readout')).toContainText('条公开文献')

    // A barren stratum reports the truth instead of inventing records.
    await page.locator('.core-row', { hasText: '贸易与海关合规' }).click()
    await expect(page.locator('.core-readout')).toContainText('该层暂无公开文献')

    // Keyboard: the ledger is a list of real buttons.
    await page.locator('.core-row').nth(0).focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('.core-readout-topic')).toHaveText('跨境资金与金融合规')
  })

  test('home search and entries link into the evidence library', async ({ page }) => {
    await page.goto('/')
    await page.getByLabel('搜索合规文献').fill('跨境')
    await page.getByLabel('搜索合规文献').press('Enter')
    await expect(page).toHaveURL(/\/documents\?q=/)
    await expect(page.locator('.result-item').first()).toBeVisible()
  })

  test('library search, facet filtering and deep links stay supported', async ({ page, request }) => {
    const facets = await (await request.get('/api/v1/documents?pageSize=1')).json()
    const region = facets.facets.regions[0]
    await page.goto('/documents')
    await expect(page.locator('.result-item')).toHaveCount(Math.min(8, facets.total))

    await page.getByLabel('地区').selectOption(region.label)
    await page.getByRole('button', { name: '应用筛选' }).click()
    await expect(page.locator('.chip')).toContainText(region.label)
    await expect(page.locator('.results-count')).toHaveText(region.count + ' 条')

    // Removing the chip restores the whole range.
    await page.locator('.chip').click()
    await expect(page.locator('.results-count')).toHaveText(facets.total + ' 条')
    await expect(page).not.toHaveURL(/region=/)

    // An out-of-range page is corrected instead of showing an empty screen.
    await page.goto('/documents?page=99')
    await expect(page).not.toHaveURL(/page=99/)
  })

  test('document detail keeps provenance and returns to the library', async ({ page, request }) => {
    const list = await (await request.get('/api/v1/documents?pageSize=1')).json()
    const doc = list.items[0]
    await page.goto('/documents')
    await page.getByRole('link', { name: doc.title }).first().click()
    await expect(page.locator('.evidence-record h1')).toHaveText(doc.title)
    await expect(page.locator('.record-provenance')).toContainText(doc.sourceName)
    await expect(page.locator('.record-body')).toContainText('正文摘录')
    await expect(page.locator('.record-catalog')).toContainText('编目记录')
    await page.getByRole('link', { name: /返回文献库/ }).click()
    await expect(page).toHaveURL(/\/documents/)
  })

  test('analytics reads the real range and keeps every exhibit keyboard reachable', async ({ page, request }) => {
    const analytics = await (await request.get('/api/v1/analytics')).json()
    await openAnalytics(page)
    await expect(page.locator('.analysis-total strong')).toHaveText(String(analytics.total))
    await expect(page.locator('.legend-name')).toHaveCount(analytics.topics.length)

    // Tabs implement the standard arrow-key pattern.
    await page.getByRole('tab', { name: /主题/ }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', { name: /时间/ })).toHaveAttribute('aria-selected', 'true')
    await expect(page.locator('.profile-axis button')).toHaveCount(12)

    await page.getByRole('tab', { name: /地区/ }).click()
    await expect(page.locator('.globe-regions button')).toHaveCount(analytics.regions.length)
    await expect.poll(async () => page.locator('.globe-frame').getAttribute('data-mode')).not.toBe('loading')
    const mode = await page.locator('.globe-frame').getAttribute('data-mode')
    expect(['webgl', 'fallback']).toContain(mode)
    const canvas = page.locator('.globe-annotations')
    const box = await canvas.boundingBox()
    expect(box && box.width > 200 && box.height > 180).toBeTruthy()
    // The readout follows the selected region.
    await page.locator('.globe-regions button').nth(1).click()
    await expect(page.locator('.globe-readout-label')).toHaveText(analytics.regions[1].label)
  })
})

test.describe('maintenance console', () => {
  test('signs in, archives and republishes a record, and the audit trail follows', async ({ page, request }) => {
    test.setTimeout(90000)
    const password = process.env.PW_TEST_ADMIN_PASSWORD
    expect(password, 'PW_TEST_ADMIN_PASSWORD must match the server password').toBeTruthy()
    const list = await (await request.get('/api/v1/documents?pageSize=1')).json()
    const doc = list.items[0]

    await page.goto('/admin')
    // A wrong password is refused with the API message, not a silent failure.
    await page.getByLabel('维护密码').fill('definitely-wrong-password')
    await page.getByRole('button', { name: '登录维护台' }).click()
    await expect(page.getByRole('alert')).toContainText('密码')
    // Rate limiting allows a retry after the refusal.
    await page.getByLabel('维护密码').fill(password)
    await page.getByRole('button', { name: '登录维护台' }).click()
    await expect(page.getByRole('tab', { name: '资料目录' })).toBeVisible()

    await page.getByPlaceholder('查找资料').fill(doc.title)
    await page.getByPlaceholder('查找资料').press('Enter')
    const row = page.locator('.admin-table tbody tr').filter({ hasText: doc.title })
    await expect(row).toBeVisible()

    await page.getByRole('button', { name: '归档《' + doc.title + '》' }).click()
    await page.getByRole('button', { name: '确认归档' }).click()
    await expect(row).toContainText('已归档')
    await expect.poll(async () => {
      const publicList = await (await request.get('/api/v1/documents?pageSize=50')).json()
      return publicList.items.some((item: { id: string }) => item.id === doc.id)
    }).toBe(false)

    await page.getByRole('button', { name: '发布《' + doc.title + '》' }).click()
    await page.getByRole('button', { name: '确认发布' }).click()
    await expect(row).toContainText('已发布')
    await expect.poll(async () => {
      const publicList = await (await request.get('/api/v1/documents?pageSize=50')).json()
      return publicList.items.some((item: { id: string }) => item.id === doc.id)
    }).toBe(true)

    await page.getByRole('tab', { name: '操作记录' }).click()
    await expect(page.locator('.admin-audit__feed')).toContainText('发布资料')

    await page.getByRole('button', { name: /退出登录/ }).click()
    await expect(page.getByRole('button', { name: '登录维护台' })).toBeVisible()
  })
})

test.describe('accessibility', () => {
  for (const width of [1440, 390]) {
    test('axe scan at ' + width + 'px', async ({ page }) => {
      await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 })
      for (const route of publicAxe) {
        await page.goto(route)
        await page.waitForTimeout(1200)
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
        expect(results.violations, route + ' violations').toEqual([])
      }
      await page.goto('/admin')
      await page.waitForTimeout(600)
      const admin = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
      expect(admin.violations, '/admin violations').toEqual([])
    })
  }
})