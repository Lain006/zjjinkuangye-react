import assert from 'node:assert/strict'
import { mkdir,writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join,resolve } from 'node:path'
import { chromium,expect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import theme from '../atlas-theme.cjs'
import { start,baselineFingerprint } from '../../scripts/registry-a2/preview.mjs'

const out=resolve(process.argv[2]??'test-results/registry-a2')
await mkdir(out,{recursive:true})
const original=await baselineFingerprint()
const run=await start({port:5293})
const browser=await chromium.launch({channel:'chrome'})
const audit=[]
const api='/api/v1/admin'
const name='A2 验收 '+randomUUID().slice(0,8)
const source='https://example.org/registry-a2/'+encodeURIComponent(name)
const entries={}

async function req(context,path,method='GET',data){
  return context.request.fetch(run.origin+api+path,{method,data,headers:{Origin:run.origin}})
}
async function shot(page,key,scan=false){
  await theme.checkAtlas(page)
  await page.evaluate(async()=>{
    await Promise.allSettled(document.getAnimations().filter(a=>a.effect?.getComputedTiming().endTime<1500).map(a=>a.finished))
  })
  const marker = key==='desktop-failure'||key==='desktop-conflict'
    ? page.locator('.rg-edit [role=alert]').first() :
      key==='desktop-saved'?page.getByText('已保存 · 服务器确认'):null
  if(marker) await marker.scrollIntoViewIfNeeded()
  await page.screenshot({path:join(out,key+'.png')})
  if(scan){
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    audit.push({key,violations:result.violations.map(v=>({rule:v.id,selectors:v.nodes.map(n=>n.target)}))})
  }
}
async function login(page){
  await page.goto(run.origin+'/registry')
  await page.getByLabel('管理员口令').fill(run.password)
  await page.getByRole('button',{name:'进入案台'}).click()
  await expect(page.locator('.rg-deskline small')).toContainText('馆藏件目')
}
async function open(page,term){
  await page.getByRole('button',{name:'直接索引'}).click()
  const dialog=page.getByRole('dialog')
  await dialog.getByRole('button',{name:'清除筛选'}).click()
  await dialog.getByRole('searchbox').fill(term)
  await dialog.locator('.rg-index-list button').first().click()
  await expect(page.getByTestId('registry-sheet')).toBeVisible()
}
async function editor(page){
  await page.getByRole('button',{name:'编辑核验表'}).click()
  await expect(page.getByLabel('编目题名')).toBeVisible()
}
const desktop=await browser.newContext({viewport:{width:1440,height:900},recordVideo:{dir:join(out,'.raw'),size:{width:1440,height:900}}})
const page=await desktop.newPage()
page.setDefaultTimeout(9000)
try{
  assert.equal((await req(desktop,'/documents?registry=1')).status(),401)
  assert.equal((await req(desktop,'/documents/legacy-31?registry=1')).status(),401)
  assert.equal((await req(desktop,'/documents','POST',{title:'unauthorized'})).status(),401)
  assert.equal((await req(desktop,'/documents/legacy-31?registry=1','PATCH',{})).status(),401)
  await page.goto(run.origin+'/registry')
  await expect(page.getByLabel('管理员口令')).toBeVisible()
  await shot(page,'desktop-login',true)
  await login(page)
  await shot(page,'desktop-sleeves',true)
  const all=await (await req(desktop,'/documents')).json()
  const drafts=await (await req(desktop,'/documents?status=draft')).json()
  await page.getByRole('button',{name:'直接索引'}).click()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('/ '+Math.ceil(all.total/10)+' 页')
  await page.getByRole('button',{name:'下一页',exact:true}).click()
  await expect(page.getByRole('dialog').getByRole('status')).toContainText('第 2')
  await page.getByText('筛选件目',{exact:true}).click()
  await page.getByLabel('发布状态',{exact:true}).selectOption('draft')
  await expect(page.getByRole('dialog').getByRole('status')).toContainText(drafts.total+' 件')
  await page.keyboard.press('Escape')
  await open(page,'legacy-31')
  await expect(page.getByTestId('registry-sheet')).toContainText('来源链接失效')
  await open(page,'esdm-press-418')
  await expect(page.getByTestId('registry-sheet')).toContainText('已核对指定摘录及出处')
  await expect(page.getByTestId('registry-sheet')).toContainText('418')
  await shot(page,'desktop-source',true)
  await page.getByRole('button',{name:'收件',exact:true}).click()
  await page.getByRole('button',{name:'手动新增'}).click()
  await page.getByLabel('编目题名').fill(name)
  await page.getByLabel('原始题名').fill('A2 QA original title')
  await page.getByLabel('发布机构').fill('A2 独立测试机构')
  await page.getByLabel('来源类型').fill('测试新闻稿')
  await page.getByRole('textbox',{name:'地区',exact:true}).fill('印度尼西亚')
  await page.getByLabel('原始来源 URL').fill(source)
  await page.getByLabel('发布日期').fill('2026-12-03')
  await page.getByLabel('原文摘录').fill('独立测试原句，仅用于验证。')
  await page.getByLabel('证据定位').fill('测试稿第 1 段')
  await page.getByRole('button',{name:'保存草稿'}).click()
  await expect(page.getByTestId('registry-sheet')).toContainText(name)
  const id=new URL(page.url()).searchParams.get('file')
  entries.manualId=id
  await page.getByRole('button',{name:'收件',exact:true}).click()
  await page.getByRole('button',{name:'批量导入'}).click()
  const input=page.locator('input[type=file]')
  const header='title,sourceName,sourceUrl,sourceType,region,category\n'
  const line=(title,url)=>[title,'A2 测试机构',url,'测试文件','印度尼西亚','测试'].join(',')+'\n'
  await input.setInputFiles({name:'bad.csv',mimeType:'text/csv',buffer:Buffer.from(header+line(name+' 错误','http://invalid.test/'))})
  await page.getByRole('button',{name:'导入为草稿'}).click()
  await expect(page.getByRole('alert')).toContainText('整批未写入')
  await input.setInputFiles({name:'intake.csv',mimeType:'text/csv',buffer:Buffer.from(header+
    line(name+' CSV',source+'/csv')+line(name+' 重复',source))})
  await expect(page.getByText('共识别 2 条',{exact:false})).toBeVisible()
  await shot(page,'desktop-import',true)
  await page.getByRole('button',{name:'导入为草稿'}).click()
  await expect(page.getByRole('status').filter({hasText:'导入草稿'})).toHaveText('导入草稿 1 件，重复跳过 1 件。')

  await editor(page)
  await page.getByRole('textbox',{name:'摘要',exact:true}).fill('待恢复的摘要')
  await page.getByLabel('本次核验状态').selectOption('excerpt-verified')
  await page.getByRole('textbox',{name:'核验依据',exact:true}).fill('对应测试稿第 1 段的原句。')
  await page.getByText('研究词与依据（0）').click()
  await page.getByRole('button',{name:'新增原文研究词'}).click()
  await page.getByLabel('研究词',{exact:true}).fill('试验词')
  await page.getByLabel('依据',{exact:true}).fill('独立测试原句，仅用于验证。')
  await page.route('**/documents/'+id+'?registry=1',async route=>{
    if(route.request().method()==='PATCH') await route.fulfill({status:503,json:{error:{message:'验收注入：保存服务暂不可用。'}}})
    else await route.continue()
  },{times:1})
  await page.getByRole('button',{name:'保存草稿'}).click()
  await expect(page.getByRole('alert')).toContainText('维护服务暂不可用')
  await expect(page.getByRole('textbox',{name:'摘要',exact:true})).toHaveValue('待恢复的摘要')
  await expect(page.getByText('已保存 · 服务器确认')).toHaveCount(0)
  await shot(page,'desktop-failure')
  page.once('dialog',dialog=>void dialog.accept())
  await page.reload()
  await expect(page.getByTestId('registry-sheet')).toContainText(name)
  await editor(page)
  await expect(page.getByRole('textbox',{name:'摘要',exact:true})).toHaveValue('待恢复的摘要')
  await page.getByRole('button',{name:'保存草稿'}).click()
  await expect(page.getByText('已保存 · 服务器确认')).toBeVisible()
  await shot(page,'desktop-saved',true)

  const peer=await desktop.newPage()
  await peer.goto(run.origin+'/registry?file='+id)
  await editor(peer)
  await peer.getByLabel('编目题名').fill(name+' · 新版')
  await page.getByRole('textbox',{name:'摘要',exact:true}).fill('本页仍待保存')
  await peer.getByRole('button',{name:'保存草稿'}).click()
  await expect(peer.getByText('已保存 · 服务器确认')).toBeVisible()
  await peer.close()
  await page.getByRole('button',{name:'保存草稿'}).click()
  await expect(page.getByText('文献已有新版。请读取新版并核对差异。')).toBeVisible()
  await expect(page.getByRole('textbox',{name:'摘要',exact:true})).toHaveValue('本页仍待保存')
  await shot(page,'desktop-conflict')
  await page.getByRole('button',{name:'基于新版保留我的字段改动'}).click()
  await page.getByRole('button',{name:'保存草稿'}).click()
  await expect(page.getByText('已保存 · 服务器确认')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('registry-sheet')).toContainText(name+' · 新版')
  await expect(page.getByTestId('registry-sheet')).toContainText('尚未核验')
  const result=await (await req(desktop,'/documents/'+id+'?registry=1')).json()
  assert.equal(result.summary,'本页仍待保存')
  assert.equal(result.originalTitle,'A2 QA original title')
  assert.equal(result.registry.sourceState,'unchecked')
  assert.equal(result.registry.check.state,'excerpt-verified')
  assert.ok(result.registry.check.sourceRevision<result.registry.sourceRevision)
  assert.ok(result.registry.keywords.some(row=>row.term==='试验词'))
  const noRevision=await req(desktop,'/documents/'+id,'PATCH',{summary:'missing version'})
  assert.equal(noRevision.status(),428)
  entries.missingVersion=noRevision.status()
  const legacy=await (await req(desktop,'/documents/legacy-31')).json()
  const concurrent=await Promise.all([1,2].map(n=>req(desktop,'/documents/'+id+'?registry=1','PATCH',{revision:result.revision,fields:{summary:'并发试验 '+n}})))
  assert.deepEqual(concurrent.map(r=>r.status()).sort(),[200,409])
  assert.equal(legacy.status,'draft')
  await page.getByRole('button',{name:'收件',exact:true}).click()
  await page.getByRole('button',{name:'操作审计'}).click()
  await expect(page.getByRole('dialog').getByText(name+' · 新版',{exact:false}).first()).toBeVisible()
  await shot(page,'desktop-audit')
  const {rows}=await run.pool.query(`SELECT d.id,d.title,d.status,d.revision,d.source_revision,
      (SELECT count(*)::int FROM document_audit a WHERE a.document_id=d.id) AS audit_rows,
      (SELECT count(*)::int FROM document_source_checks c WHERE c.document_id=d.id) AS checks
    FROM documents d WHERE d.source_url IN ($1,$2) ORDER BY d.source_url`,[source,source+'/csv'])
  assert.equal(rows.length,2);assert.ok(rows.every(r=>r.status==='draft'))
  assert.ok(rows[0].audit_rows>3 && rows[0].checks===1)
  entries.records=rows
  entries.concurrent=concurrent.map(r=>r.status())
  assert.deepEqual(await baselineFingerprint(),original)

  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  try{
    const handheld=await mobile.newPage()
    await login(handheld)
    await shot(handheld,'mobile-sleeves',true)
    await handheld.getByRole('button',{name:'直接索引'}).tap()
    await shot(handheld,'mobile-index',true)
    await handheld.getByRole('searchbox').fill('esdm-press-418')
    await handheld.locator('.rg-index-list button').tap()
    await shot(handheld,'mobile-source',true)
    await editor(handheld)
    await shot(handheld,'mobile-editor',true)
  }finally{await mobile.close()}
  const legacyPage=await desktop.newPage()
  await legacyPage.goto(run.origin+'/admin')
  await expect(legacyPage).toHaveURL(run.origin+'/registry')
  await legacyPage.locator('h1').waitFor()
  assert.ok(!(await legacyPage.getByRole('textbox',{name:'管理员口令'}).isVisible()))
  entries.legacyAdmin=true
  await legacyPage.close()
  assert.equal(audit.flatMap(result=>result.violations).length,0,JSON.stringify(audit))
  console.log('Registry A2 verified',JSON.stringify(entries))
}finally{
  await desktop.close()
  await page.video().saveAs(join(out,'desktop-a2.webm'))
  await browser.close()
  await run.close()
  await writeFile(join(out,'results.json'),JSON.stringify({original,entries,audit},null,2))
}
