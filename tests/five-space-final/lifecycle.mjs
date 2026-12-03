import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium, expect as browserExpect } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'
import { start, baselineFingerprint } from '../../scripts/registry-a2/preview.mjs'
import theme from '../atlas-theme.cjs'

const output = resolve(process.argv[2] || 'test-results/five-space-final')
const expect = browserExpect.configure({timeout:15000})
await mkdir(output,{recursive:true})
const term = '银砂校勘'+randomUUID().slice(0,6)
const title = '隔离验收 · '+term+' 编目记录'
const quote = '在本次银砂校勘中，采样标签与登记簿逐件核对，缺项需退回复核。'
const conclusion = '这份隔离样件要求逐件核对标签，遇到缺项应退回复核。'
const source = 'https://archive-fixture.test/records/'+encodeURIComponent(term)
const topic = '矿产政策与供应链尽调'
const report = {title,sourceKind:'controlled test document',provider:'in-process transport fixture',
  externalModelCalls:0,events:[],responses:[],pageErrors:[],accessibility:[],packets:[]}
const before = await baselineFingerprint()
// The isolated provider accepts only the single passage typed during this recording.
const app = await start({final:true,port:5307,modelTransport:async(url,init)=>{
  assert.equal(url,'https://api.groq.com/openai/v1/chat/completions')
  const materials = JSON.parse(JSON.parse(init.body).messages[1].content).materials
  assert.deepEqual(materials.map(row=>row.text),[quote])
  report.packets.push(materials.map(row=>({index:row.index,title:row.catalogueTitle,location:row.location})))
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({sufficient:true,claims:[{index:1,conclusion}]})}}]})
}})
process.env.LENS_PROVIDER='groq'
process.env.GROQ_MODEL='openai/gpt-oss-120b'
process.env.GROQ_FREE_VERIFIED_ON=new Date().toISOString().slice(0,10)
process.env.GROQ_API_KEY=randomUUID()
// A one-call test budget exercises exhaustion with no real provider or shared ledger.
process.env.LENS_USAGE_FILE=join(await mkdtemp(join(tmpdir(),'atlas-quota-')),'usage.sqlite')
process.env.LENS_DAILY_LIMIT='1'
const browser = await chromium.launch({channel:'chrome'})
const context = await browser.newContext({viewport:{width:1440,height:900},locale:'zh-CN',
  recordVideo:{dir:join(output,'.capture'),size:{width:1440,height:900}}})
await context.route(source,route=>route.fulfill({contentType:'text/plain; charset=utf-8',body:title+'\n隔离验收原件 · 第 1 段\n'+quote}))
const guest = await browser.newContext()
const page = await context.newPage()
page.setDefaultTimeout(12000)
page.on('pageerror',error=>report.pageErrors.push({message:error.message,name:error.name,stack:error.stack,url:page.url()}))
const began = Date.now()
const button=(name)=>page.getByRole('button',{name,exact:true})
const link=(name)=>page.getByRole('link',{name,exact:true})
const field=(name)=>page.getByLabel(name,{exact:true})
const go=(route)=>page.goto(app.origin+route)
const body=page.getByTestId('registry-sheet')
const admin='/api/v1/admin/documents/'
const params=(values)=>new URLSearchParams(values).toString()
async function frame(key,scan=false) {
  await theme.checkAtlas(page)
  await page.evaluate(()=>document.fonts.ready)
  await page.screenshot({path:join(output,key+'.png')})
  report.events.push({key,ms:Date.now()-began,path:new URL(page.url()).pathname})
  if(scan){
    const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    report.accessibility.push({key,violations:result.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))})
  }
  await page.waitForTimeout(650)
}
async function openSlip(){
  const slip=page.locator('.rg-publication')
  if(!await slip.getAttribute('open').then(value=>value!==null))await slip.locator('summary').click()
}
async function request(ctx,path,method='GET',data,revision) {
  return ctx.request.fetch(app.origin+path,{method,data,headers:{Origin:app.origin,...(revision?{'If-Match':'"'+revision+'"'}:{})}})
}
let id
async function publicState(visible) {
  const qs='?'+params({q:title})
  const list=await (await request(guest,'/api/v1/documents'+qs)).json()
  assert.deepEqual(list.items.map(row=>row.id),visible?[id]:[])
  const analytics=await (await request(guest,'/api/v1/analytics'+qs)).json()
  assert.equal(analytics.total,Number(visible))
  assert.equal(analytics.regions.find(row=>row.label==='中国')?.count??0,Number(visible))
  assert.equal(analytics.topics.find(row=>row.label===topic)?.count??0,Number(visible))
  const index=await (await request(guest,'/api/v1/research')).json()
  assert.equal(index.keywords.find(row=>row.term===term)?.count??0,Number(visible))
  assert.equal((await request(guest,'/api/v1/documents/'+id)).status(),visible?200:404)
  report.responses.push({visible,total:list.total,regions:analytics.regions,topics:analytics.topics,
    keywordCount:index.keywords.find(row=>row.term===term)?.count??0})
}
try {
  await go('/?object=archive')
  await link('进入档案编目室').click()
  await expect(page).toHaveURL(app.origin+'/registry')
  assert.equal((await request(guest,admin+'legacy-8/publish','POST',undefined,1)).status(),401)
  await field('管理员口令').fill(app.password)
  await button('进入案台').click()
  await button('收件').click()
  await button('手动新增').click()
  for(const [label,value] of Object.entries({'编目题名':title,'原始题名':title,'发布机构':'课程验收档案组',
    '来源类型':'隔离验收原件','地区':'中国','原始来源 URL':source,'证据定位':'样件正文第 1 段','发布日期':'2026-12-03',
    '原文摘录':quote,'摘要':'逐项核对采样标签与登记簿。','课程分析':'隔离流程样件，检验编目与授权操作。'})){
    await field(label).fill(value)
  }
  await page.getByRole('combobox',{name:/合规主题/}).selectOption(topic)
  await button('保存草稿').click()
  await expect(body).toContainText(title)
  id=new URL(page.url()).searchParams.get('file')
  assert.ok(id)
  report.id=id
  await openSlip()
  await expect(button('正式发布')).toBeDisabled()
  await expect(button('授权本版摘录')).toBeDisabled()
  await publicState(false)
  await frame('01-draft',true)
  await button('编辑核验表').click()
  const sourceTab=context.waitForEvent('page')
  await link('打开引文出处核对原句').click()
  const original=await sourceTab
  await expect(original.locator('body')).toContainText(quote)
  report.sourceView={ms:Date.now()-began}
  await original.screenshot({path:join(output,'source-fixture.png')})
  await original.waitForTimeout(1400)
  await original.close()
  report.sourceView.endMs=Date.now()-began
  await field('本次核验状态').selectOption('excerpt-verified')
  await field('核验依据').fill('核对本次受控样件第 1 段，题名、原句和位置一致。')
  await page.getByText('研究词与依据（0）').click()
  await button('新增原文研究词').click()
  await field('研究词').fill(term)
  await field('依据').fill(quote)
  await button('保存草稿').click()
  await expect(page.getByText('已保存 · 服务器确认')).toBeVisible()
  await button('返回卷宗').click()
  await openSlip()
  await field('授权依据').fill('本件为验收组自撰隔离样件，只允许测试本版的已核主摘录。')
  await button('授权本版摘录').click()
  await expect(body).toContainText('使用授权已登记')
  await button('正式发布').click()
  await expect(body).toContainText('已正式发布')
  await publicState(true)
  await frame('02-published',true)
  await link('查看公开文献').click()
  await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
  await page.reload()
  await link('返回档案编目室').click()
  await expect(body).toContainText(title)
  await go('/documents?'+params({q:title}))
  await expect(page.locator('[data-atlas-record]')).toHaveCount(1)
  await page.locator('[data-atlas-record]').click()
  await expect(page.getByRole('heading',{name:title,exact:true})).toBeVisible()
  await frame('03-library')
  await go('/map?'+params({q:title,region:'中国',desk:'1'}))
  await expect(page.getByText('正式馆藏 · 1 条')).toBeVisible()
  await frame('04-map')
  await page.getByRole('link',{name:/以同一条件打开文献库/}).click()
  await link('返回全球勘探图').click()
  await expect(page.getByText('正式馆藏 · 1 条')).toBeVisible()
  await go('/analytics?'+params({q:title,vein:topic}))
  await expect(page.locator('.analytics-total')).toContainText('1 条文献')
  await page.locator('.survey-drill').click()
  await link('返回证据矿脉剖面').click()
  await frame('05-veins')
  await go('/research?'+params({term,doc:id}))
  const note=page.getByRole('region',{name:'证据手记'})
  await expect(note).toContainText(quote)
  await expect(note.getByRole('link',{name:'阅读文献正文'})).toHaveAttribute('href',new RegExp(id))
  await frame('06-research')
  await page.getByRole('link',{name:/证据透镜.*智能研究/}).first().click()
  await expect(page.locator('.print-master')).toContainText(quote)
  await page.getByRole('checkbox',{name:/自动研究/}).check()
  await field('研究问题').fill(term)
  await button('调阅').click()
  await expect(page.locator('.manuscript-conclusions')).toContainText(conclusion)
  await frame('07-cited-answer',true)
  await page.locator('.manuscript-conclusions button').first().click()
  await expect(page.locator('.print-master')).toContainText(quote)
  await button('调阅').click()
  await expect(page.getByText(/本站今日额度已用尽/).first()).toBeVisible()
  await expect(page.locator('.print-master')).toContainText(quote)
  await frame('08-quota-reading')
  await go('/admin?'+params({file:id}))
  await expect(page).toHaveURL(app.origin+'/registry?'+params({file:id}))
  await expect(body).toContainText(title)
  await openSlip()
  const current=await (await request(context,admin+id+'?registry=1')).json()
  assert.equal((await request(context,admin+id+'/withdraw','POST',undefined,current.revision-1)).status(),409)
  assert.equal((await request(context,admin+id+'/withdraw','POST')).status(),428)
  await button('撤回至草稿').click()
  await expect(body).toContainText('已撤回至草稿')
  await publicState(false)
  await frame('09-withdrawn')
  const denied=await (await request(guest,'/api/v1/lens/study','POST',{question:term,scope:{doc:id},consent:true})).json()
  assert.notEqual(denied.reason,'verified')
  assert.equal(report.packets.length,1)
  await button('归档卷宗').click()
  await expect(body).toContainText('卷宗已归档')
  await publicState(false)
  await button('收件').click()
  await button('操作审计').click()
  await expect(page.getByRole('dialog')).toContainText(title)
  await frame('10-archive-audit',true)
  const actions=(await app.pool.query('SELECT action FROM document_audit WHERE document_id=$1 ORDER BY id',[id])).rows.map(r=>r.action)
  for(const action of ['create','update','grant','publish','withdraw','archive'])assert.ok(actions.includes(action),actions.join(','))
  report.actions=actions
  report.baseline=await baselineFingerprint()
  assert.deepEqual(report.baseline,before)
  assert.deepEqual(report.accessibility.flatMap(row=>row.violations),[])
  assert.deepEqual(report.pageErrors,[])
  report.complete=true
} catch (error) {
  await page.screenshot({path:join(output,'last-failure.png')}).catch(()=>{})
  console.error((await page.locator('body').innerText()).slice(-1700))
  if (id) {
    const record=await (await request(context,admin+id+'?registry=1')).json()
    if (record.status==='published' && record.sourceUrl===source) {
      assert.equal((await request(context,admin+id+'/archive','POST',undefined,record.revision)).status(),200)
    }
  }
  throw error
} finally {
  await guest.close()
  await context.close()
  await page.video().saveAs(join(output,report.complete?'full-lifecycle.webm':'incomplete.webm'))
  await browser.close()
  await app.close()
  await writeFile(join(output,'lifecycle.json'),JSON.stringify(report,null,2))
}
