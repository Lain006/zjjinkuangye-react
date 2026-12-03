import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, expect } from '@playwright/test'
import theme from '../atlas-theme.cjs'

// Read-only. Point at the running isolated closeout preview to reproduce the course and bookmark checks.
const [origin='http://127.0.0.1:5308', out] = process.argv.slice(2)
assert.ok(out, '请提供证据输出目录')
await mkdir(out,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
const evidence=[]
try {
  for (const width of [1440,390]) {
    const context=await browser.newContext({viewport:{width,height:width===390?844:900},hasTouch:width===390,
      isMobile:width===390, deviceScaleFactor:width===390?2:1,reducedMotion:'reduce'})
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror', e=>errors.push(e.message))
    async function visit(path) {await page.goto(origin+path)}
    async function record(name, selector) {
      await expect(page.locator(selector).first()).toBeVisible()
      await theme.checkAtlas(page)
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,name)
      await page.screenshot({path:join(out,width+'-'+name+'.png')})
      evidence.push({width,name,url:page.url().replace(origin,''),title:await page.title(),errors:[...errors]})
      assert.deepEqual(errors,[])
    }

    await visit('/about')
    const dialog=page.getByRole('dialog',{name:'图鉴总索引'})
    await expect(dialog.locator('nav a')).toHaveCount(5)
    await expect(dialog.locator('details')).toHaveJSProperty('open',true)
    await record('preface','.expedition-preface p')
    await dialog.getByRole('button',{name:'关闭图鉴总索引'}).click()
    await expect(dialog).toBeHidden()
    assert.equal(new URL(page.url()).searchParams.has('about'),false)

    await visit('/guide?region=全球')
    const data=await (await page.request.get(origin+'/api/v1/analytics?region=全球')).json()
    const ledger=page.locator('.survey-course')
    await expect(ledger).toHaveJSProperty('open',true)
    const rows=ledger.locator('section').first().locator('li')
    await expect(rows).toHaveCount(data.categories.length)
    await expect(ledger.locator('section').nth(1).locator('li')).toHaveCount(data.businessStages.length+1)
    const unknown=data.total-data.businessStages.reduce((n,item)=>n+item.count,0)
    await expect(ledger.getByText('未编目',{exact:false})).toContainText(unknown+' 条')
    await ledger.locator('summary').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
    await record('course-ledger','.survey-course')
    const categoryLink=rows.first().getByRole('link')
    const target=await categoryLink.getAttribute('href')
    await categoryLink.click()
    await expect(page).toHaveURL(new URL(target,origin).href)
    await page.getByRole('link',{name:'返回证据矿脉剖面'}).first().click()
    await expect(ledger).toHaveJSProperty('open',true)

    await visit('/risk-model?region=全球')
    const risk=await (await page.request.get(origin+'/api/v1/atlas/risk?region=全球')).json()
    const riskNote=page.locator('.atlas-risk-summary')
    await expect(riskNote).toHaveJSProperty('open',true)
    await expect(riskNote).toContainText('低风险 '+Math.round(100*risk.overall.low/risk.overall.total)+'%')
    await riskNote.scrollIntoViewIfNeeded()
    await record('course-risk','.atlas-risk-summary')
    await page.locator('.atlas-extra-filters summary').click()
    await expect(page.getByLabel('起始日期')).toBeVisible()
    await page.getByLabel('起始日期').fill('2020-01-01')
    await expect(page).toHaveURL(/dateFrom=2020-01-01/)
    await page.reload()
    await expect(page.getByLabel('起始日期')).toBeVisible()

    await visit('/graph?keyword=CBAM&view=relations')
    const from=await page.getByRole('dialog').getByRole('link',{name:'证据透镜 · 智能研究'}).getAttribute('href')
    const source=new URL(page.url()).pathname+new URL(page.url()).search
    assert.equal(new URL(from,origin).searchParams.get('researchReturn'),source)
    await page.goto(new URL(from,origin).href)
    await expect(page.locator('.print-master')).toBeVisible()
    await page.locator('.lens-nav').getByRole('link',{name:/研究室/}).click()
    await expect(page).toHaveURL(origin+source)
    await record('return-research','.ec-sheet[open]')

    for (const [route,target,selector] of [
      ['/library?q=CBAM','/documents','[data-atlas-record]'], ['/search?q=CBAM','/documents','[data-atlas-record]'],
      ['/analysis','/analytics','.survey-drill'], ['/analysis?view=regions','/map','.mining-evidence-desk'],
      ['/analysis?view=time&year=2020','/documents','.expedition-shell'], ['/dashboard','/map','.atlas-risk-summary'],
      ['/analysis?view=screen','/map','.atlas-risk-summary'], ['/keywords?keyword=CBAM','/research','.ec-hub'],
      ['/report?q=CBAM','/reference/evidence-lens/','.manuscript'], ['/copilot?q=CBAM','/reference/evidence-lens/','.print-master'],
      ['/intake','/registry','input[type=password]'], ['/admin','/registry','input[type=password]'],
    ]) {
      await visit(route)
      await expect(page.locator(selector).first()).toBeVisible()
      assert.equal(new URL(page.url()).pathname.replace(/\/$/,''),target.replace(/\/$/,''))
      evidence.push({width,route,destination:page.url().replace(origin,''),title:await page.title()})
    }
    assert.deepEqual(errors,[])
    await context.close()
  }
} finally {
  await writeFile(join(out,'public-review.json'),JSON.stringify(evidence,null,2))
  await browser.close()
}
console.log(evidence.length+' 项桌面/移动浏览器核对通过')
