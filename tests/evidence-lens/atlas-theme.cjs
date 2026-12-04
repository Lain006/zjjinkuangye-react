// Verified at the browser's computed-color boundary, including the experimental error path.
const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://127.0.0.1:5273/reference/evidence-lens/'
const out = process.argv[3]
if (!out) throw Error('Supply a directory for the local evidence.')
const funding = '跨境资金与资金集中运营，哪些文献可以相互印证？'
async function run(page, width) {
  const observations = []
  const problems = []
  async function inspect(state) {
    await require('../atlas-theme.cjs').checkAtlas(page)
    const sample = await page.evaluate(() => {
      const app = document.querySelector('.lens-app')
      const style = getComputedStyle(app)
      return { scope: app.dataset.design, paper: style.backgroundColor, ink: style.color,
        width: document.documentElement.scrollWidth, viewport: innerWidth,
        studyRoom: !!document.querySelector('header a[href$="/research"]').getBoundingClientRect().width }
    })
    assert.equal(sample.scope, 'atlas')
    assert.equal(sample.paper, 'rgb(237, 228, 205)')
    assert.equal(sample.ink, 'rgb(52, 40, 31)')
    assert.equal(sample.width, sample.viewport)
    assert.equal(sample.studyRoom, true)
    const violations = await page.evaluate(async () => (await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] }
    })).violations.map(v => ({id:v.id, targets:v.nodes.map(n=>n.target)})))
    observations.push({state, ...sample, violations})
    for (const v of violations) problems.push({state, ...v})
  }
  async function query(q) {
    await page.getByLabel('研究问题',{exact:true}).fill(q)
    await page.getByRole('button',{name:'调阅',exact:true}).click()
  }
  await page.goto(base)
  await page.locator('.print-master').waitFor()
  await page.evaluate(() => document.fonts.ready)
  const color = (loc, prop) => loc.evaluate((el, p) => getComputedStyle(el)[p],prop)
  const submit = page.locator('.submit')
  await page.mouse.move(1,1)
  assert.equal(await color(submit,'backgroundColor'),'rgb(71, 49, 36)')
  if (width===1440) {
    await submit.hover()
    assert.equal(await color(submit,'backgroundColor'),'rgb(117, 62, 47)')
    await page.mouse.down()
    const pressed=await color(submit,'backgroundColor')
    await page.mouse.move(1,1)
    await page.mouse.up()
    assert.equal(pressed,'rgb(52, 37, 28)')
  }
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
  await inspect('read')
  await page.getByRole('button',{name:'查看第 1 段引据'}).click()
  const select = page.getByLabel('选择引文及来源位置')
  if (await select.locator('option').count()>1) {
    const text = await page.locator('.witness-tab blockquote').innerText()
    await select.selectOption({index:1})
    if(text===await page.locator('.witness-tab blockquote').innerText()) {
      assert.match(await page.locator('.tab-head i').innerText(),/§ 1/)
      assert.match(await page.locator('.locator-count').innerText(),/2 \/ 2/)
    }
  }
  await inspect('annotation')
  await page.getByRole('button',{name:'据此追问'}).click()
  await query('有哪些共同出处？')
  await page.locator('.print-master').waitFor()
  await page.locator('.follow-origin summary').waitFor()
  await page.getByRole('link',{name:'读馆藏正文'}).click()
  await page.getByRole('link',{name:'返回证据透镜'}).first().click()
  await page.locator('.print-master').waitFor()
  assert.equal(await page.locator('.follow-origin summary').count(),1,'reader return must preserve the follow-up origin')
  await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')})
  await page.locator('.follow-origin summary').click()
  await page.getByRole('button',{name:'回到起始引文'}).click()
  await page.locator('.print-master').waitFor()
  assert.equal(await page.locator('#research-question').inputValue(),funding)
  await page.getByRole('button',{name:'跨件对读'}).click()
  await inspect('compare')
  await page.getByRole('button',{name:'摘引并成稿'}).click()
  await inspect('report')
  await query('KRYPTON-ZZZ-49183')
  await page.locator('.desk-state.empty').waitFor()
  assert.equal(await page.getByRole('button',{name:'对读稿',exact:true}).count(),0)
  await inspect('empty')
  await page.route('**/api/v1/research', route=>route.fulfill({status:503,body:'Service unavailable'}))
  await query('CBAM')
  const error = page.locator('.desk-state[role=alert]')
  await error.waitFor()
  assert.match(await error.innerText(),/503/)
  assert.equal(await color(error,'backgroundColor'),'rgb(244, 222, 210)')
  await inspect('service-error')
  await error.screenshot({path:path.join(out,width+'-service-error.png')})
  await page.unroute('**/api/v1/research')
  await page.getByRole('button',{name:'重新调阅'}).click()
  await page.locator('.print-master').waitFor()
  return {width,observations,problems}
}
;(async()=>{
  await fs.mkdir(out,{recursive:true})
  const browser = await chromium.launch({channel:'msedge'})
  try {
    const results = []
    for (const width of [1440,390,320]) {
      const page = await browser.newPage({viewport:{width,height:width===1440?900:844},deviceScaleFactor:width===1440?1:2})
      try { results.push(await run(page,width)) } finally { await page.close() }
    }
    await fs.writeFile(path.join(out,'theme-states.json'),JSON.stringify(results,null,2))
    const problems=results.flatMap(r=>r.problems.map(p=>({width:r.width,...p})))
    console.log(JSON.stringify(problems))
    assert.deepEqual(problems,[])
  } finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
