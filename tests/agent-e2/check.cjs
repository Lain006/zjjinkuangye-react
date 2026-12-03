// Run against the local preview and its read-only Atlas API. Optional argument: JSON report destination.
const assert = require('node:assert/strict')
const { writeFile } = require('node:fs/promises')
const { dirname, join } = require('node:path')
const { chromium, expect: playwrightExpect } = require('@playwright/test')
const { AxeBuilder } = require('@axe-core/playwright')

const address = new URL(process.env.E2_PREVIEW_URL || 'http://127.0.0.1:5262/reference/agent-e2/')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname)) throw Error('E2 checks require a local preview')
const report = { preview: address.href, measuredUTC: new Date().toISOString(), checks: [] }
const timeout = 25_000
const expect = playwrightExpect.configure({ timeout })

async function checkAccessibility(page, viewport) {
  const analysis = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  const issues = analysis.violations.map(rule => ({id:rule.id,targets:rule.nodes.map(node=>node.target)}))
  assert.deepEqual(issues, [], viewport + ' accessibility findings: ' + JSON.stringify(issues))
}

function lookup(phrase, record) {
  const url = new URL(address)
  url.searchParams.set('q', phrase)
  if (record) url.searchParams.set('record', record)
  return url.href
}
async function run() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge' })
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    page.setDefaultTimeout(timeout)
    const failureLog = []
    const thirdParty = new Set()
    let visitedExperiment = true
    page.on('pageerror', error => { if (visitedExperiment) failureLog.push(error.message) })
    page.on('request', request => {
      const url = new URL(request.url())
      if (visitedExperiment && ['http:', 'https:'].includes(url.protocol) && url.origin !== address.origin) thirdParty.add(url.origin)
    })
    const index = await (await context.request.get(new URL('/api/v1/research', address).href)).json()
    const all = await (await context.request.get(new URL('/api/v1/documents?pageSize=50', address).href)).json()
    const term = '跨境资金'
    const expected = index.documents.filter(doc => doc.keywords.some(edge => edge.term === term))
    assert.ok(expected.length > 1)
    const doc = expected.find(item => item.keywords.some(edge => edge.term === term && edge.kind === 'source-index'))
    assert.ok(doc)
    const region = page.getByRole('region', { name: '馆藏查证结果' })
    const field = page.getByRole('searchbox', { name: '查找研究词、政策或文献' })
    async function submit(value) {
      await field.fill(value)
      await field.press('Enter')
      await expect(page).toHaveURL(url => url.searchParams.get('q') === value)
    }
    const rows = region.locator('[data-document-id]')
    const row = region.locator('[data-document-id="' + doc.id + '"]')
    const toggle = row.getByRole('button', { name: new RegExp(doc.sourceName) }).first()
    await page.goto(lookup(term))
    await expect(rows).toHaveCount(expected.length, { timeout })
    assert.deepEqual((await rows.evaluateAll(items => items.map(item => item.dataset.documentId))).sort(), expected.map(item => item.id).sort())
    assert.equal(await page.locator('canvas').count(), 0)
    report.checks.push('研究词直达、真实文献 ID 对照、直接查证不加载三维图版')
    const figure = region.getByRole('figure',{name:'共同文献测绘'})
    const pairs = index.keywords.filter(k => k.term !== term).map(k => ({
      term:k.term, shared:expected.filter(item => item.keywords.some(edge => edge.term === k.term)).map(item=>item.id)
    })).filter(pair => pair.shared.length).sort((a,b)=>b.shared.length-a.shared.length || a.term.localeCompare(b.term,'zh-CN')).slice(0,3)
    await expect(figure.getByRole('button')).toHaveCount(pairs.length)
    for (const pair of pairs) {
      const link = figure.getByRole('link',{name:`核对${term}与${pair.term}的 ${pair.shared.length} 篇共同文献`})
      await expect(link).toHaveText(pair.shared.length + ' 篇')
      const href = new URL(await link.getAttribute('href'),address)
      assert.equal(href.searchParams.get('pair'), pair.term)
    }
    if (process.argv[2]) await page.screenshot({path:join(dirname(process.argv[2]),'graph-desktop.png')})
    await figure.getByRole('button',{name:'继续查证'+pairs[0].term}).press('Enter')
    await expect(page).toHaveURL(lookup(pairs[0].term))
    await page.goBack()
    visitedExperiment = false
    await figure.getByRole('link').first().click()
    const pairSheet = page.getByRole('dialog')
    await expect(pairSheet.getByRole('heading',{name:`共同文献 ${pairs[0].shared.length} 篇`})).toBeVisible()
    const sharedIds = await pairSheet.locator('[data-document-id]').evaluateAll(items=>items.map(item=>item.dataset.documentId))
    assert.deepEqual(sharedIds.sort(),pairs[0].shared.sort())
    await page.goBack()
    visitedExperiment = true
    report.checks.push('同篇词图的排名和篇数、回原研究室逐篇核对两词、键盘切换查证对象')
    await toggle.focus()
    await toggle.press('Enter')
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(page).toHaveURL(lookup(term, doc.id))
    await page.reload()
    await expect(row.getByRole('blockquote')).toHaveText(doc.excerpt, {timeout})
    await row.locator('summary').press('Enter')
    const edge = doc.keywords.find(edge => edge.term === term)
    await expect(row.getByRole('link', { name: edge.locator })).toHaveAttribute('href', edge.sourceUrl)
    await checkAccessibility(page,'1440×900')
    report.checks.push('键盘展开、刷新恢复、真实摘录与索引位置')
    const read = row.getByRole('link', {name:'阅读馆藏正文'})
    const href = new URL(await read.getAttribute('href'), address)
    assert.equal(href.searchParams.get('record'), doc.id)
    assert.equal(new URL(href.searchParams.get('researchReturn'), address).searchParams.get('term'), term)
    visitedExperiment = false
    await read.click()
    await expect(page.getByRole('heading', {name:doc.title,exact:true})).toBeVisible({timeout})
    await expect(page.getByRole('link', {name:'返回证据研究室'})).toHaveAttribute('href', href.searchParams.get('researchReturn'))
    await page.goBack()
    visitedExperiment = true
    await expect(row.getByRole('blockquote')).toHaveText(doc.excerpt, {timeout})
    report.checks.push('直接阅读全文、冻结模块快捷返回、浏览器后退恢复实验批注')
    const related = doc.keywords.find(edge => edge.term !== term)
    await row.getByRole('button',{name:related.term,exact:true}).click()
    await expect(page).toHaveURL(lookup(related.term))
    await page.goBack()
    await expect(toggle).toHaveAttribute('aria-expanded','true')
    await submit('碳边境调节机制')
    await expect(region.getByRole('link',{name:'名称出处'})).toHaveAttribute('href',/ec\.europa\.eu/)
    await submit('三亚市投资促进局')
    const textHits = await (await context.request.get(new URL('/api/v1/documents?' + new URLSearchParams({q:'三亚市投资促进局'}), address).href)).json()
    await expect(rows).toHaveCount(textHits.total)
    await expect(figure).toHaveCount(0)
    await submit(doc.topic)
    await expect(rows).toHaveCount(all.items.filter(item=>item.topic===doc.topic).length)
    await expect(figure).toHaveCount(0)
    await submit('E2-此馆藏不存在-20261203')
    await expect(region.getByText('没有找到与当前条件匹配的公开馆藏。')).toBeVisible()
    await region.getByRole('button',{name:'查看全部馆藏'}).click()
    await expect(rows).toHaveCount(all.items.length)
    report.checks.push('同篇编目、已核别名、全文、政策主题、空结果与全馆')
    const temporaryFailure = route => route.fulfill({ status:503, contentType:'application/json',body:'{}' })
    for (const [pattern,button] of [['**/api/v1/research','重试研究索引'],['**/api/v1/documents?*','重试馆藏查询']]) {
      await page.route(pattern, temporaryFailure)
      await page.goto(lookup(term))
      const retry = region.getByRole('alert').getByRole('button',{name:button})
      await expect(retry).toBeVisible({timeout})
      await page.unroute(pattern, temporaryFailure)
      await retry.click()
      await expect(rows).toHaveCount(expected.length)
    }
    report.checks.push('索引与查询请求失败、手动重试恢复真实结果')
    for (const width of [390,320]) {
      const mobile = await browser.newContext({ viewport:{width,height:844}, isMobile:true,hasTouch:true,reducedMotion:'reduce' })
      const phone = await mobile.newPage()
      await phone.goto(lookup(term,doc.id))
      await expect(phone.getByRole('list',{name:'查证命中'}).getByRole('listitem').first()).toBeInViewport()
      await expect(phone.getByRole('link',{name:'阅读馆藏正文'})).toBeVisible({timeout})
      if (width === 390) await checkAccessibility(phone,'390×844')
      if (width === 390 && process.argv[2]) await phone.getByRole('figure',{name:'共同文献测绘'})
        .screenshot({path:join(dirname(process.argv[2]),'graph-mobile.png')})
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth))
      assert.equal(await phone.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true)
      await phone.getByRole('button',{name:'返回矿区图版'}).tap()
      const point = phone.locator('.plate-key').getByRole('button',{name:/矿区代表点/})
      await point.tap()
      await phone.getByRole('button',{name:/在馆藏查「紫金矿业」/}).tap()
      await expect(phone).toHaveURL(url => url.searchParams.get('q') === '紫金矿业' && url.searchParams.get('points') === 'mine')
      await expect(phone.getByRole('region',{name:'馆藏查证结果'}).locator('[data-document-id]')).toHaveCount(index.keywords.find(k=>k.term==='紫金矿业').count,{timeout})
      assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth))
      await phone.reload()
      await phone.getByRole('button',{name:'返回矿区图版'}).tap()
      await expect(point).toHaveAttribute('aria-pressed','true')
      await mobile.close()
      report.checks.push(width+'px 触屏图例、取样到真实馆藏、减少动态、无横向溢出')
    }
    assert.deepEqual(failureLog, [])
    assert.deepEqual([...thirdParty], [])
    report.checks.push('实验查证期间无页面异常或外部模型请求')
    report.checks.push('1440×900 与 390×844 展开证据的 axe WCAG 2/2.1 A、AA 自动扫描')
    report.browser = browser.version()
    report.published = all.total
    await context.close()
  } finally { await browser.close() }
}
run().then(async () => {
  const json = JSON.stringify(report, null, 2) + '\n'
  if (process.argv[2]) await writeFile(process.argv[2],json)
  process.stdout.write(json)
}).catch(error => { console.error(error); process.exitCode=1 })
