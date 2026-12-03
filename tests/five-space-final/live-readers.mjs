import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium, expect } from '@playwright/test'
import { start } from '../../scripts/registry-a2/preview.mjs'

const [output,dist]=process.argv.slice(2)
assert.ok(output)
await mkdir(output,{recursive:true})
const app=await start({final:true,port:5311,directory:dist&&resolve(dist)})
const browser=await chromium.launch({channel:'chrome'})
const context=await browser.newContext({reducedMotion:'reduce'})
const api='/api/v1/admin/documents'
const nonce=randomUUID().slice(0,8)
const term='琥珀核签'+nonce
const title='联动验收原件 '+term
const quote=term+'的原签由测试组登记在本张卷一。'
const source='https://atlas-observer.test/'+nonce
const origin=app.origin
const report={term,modelRequests:0,checks:[]}
const errors=[]
context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)))
context.on('request',r=>{if(r.url().endsWith('/lens/study'))report.modelRequests++})
let id
async function call(path,method,data,headers={}) {
  const response=await context.request.fetch(origin+path,{method,data,headers:{Origin:origin,...headers}})
  assert.ok(response.ok(),method+' '+path+' HTTP '+response.status())
  return response.json()
}
try {
  await call('/api/v1/admin/session','POST',{password:app.password})
  const draft=await call(api,'POST',{title,sourceName:'隔离测试组',sourceType:'隔离样件',sourceUrl:source,
    region:'中国',category:'环保合规',topic:'环境、气候与矿山安全',publishDate:'2026-12-03',excerpt:quote,evidenceLocator:'卷一',
    summary:'同一浏览器签发和撤回联动演练。',analysis:'此样件用于课程流程测试。'})
  id=draft.id
  await call(api+'/'+id+'?registry=1','PATCH',{revision:draft.revision,fields:{},check:{state:'excerpt-verified',basis:'核对验收组本次自撰原签与卷一出处。'},
    keywords:[{term,kind:'source-index',basis:quote,locator:'卷一',sourceUrl:source}]})
  const paths={registry:'/registry?file='+id,library:'/documents?catalog=1&q='+term,detail:'/documents/'+id,
    map:'/map?desk=1&q='+term,veins:'/analytics?q='+term,research:'/research?term='+term,lens:'/reference/evidence-lens/?'+new URLSearchParams({q:term,doc:id})}
  const tabs={}
  for(const [name,path] of Object.entries(paths)) {
    tabs[name]=await context.newPage()
    await tabs[name].goto(origin+path)
  }
  async function readers(visible,phase) {
    if(visible){
      await expect(tabs.library.locator('[data-atlas-record]')).toHaveCount(1)
      await expect(tabs.detail.getByRole('heading',{name:title,exact:true})).toBeVisible()
      await expect(tabs.research.locator('.ec-hub')).toContainText(term)
      await expect(tabs.lens.locator('.print-master')).toContainText(quote)
    } else {
      await expect(tabs.library.getByText('当前筛选范围内没有已发布文献。',{exact:true})).toBeVisible()
      await expect(tabs.detail.getByText(/未找到这份已发布文献/)).toBeVisible()
      await expect(tabs.research.getByText('未找到该研究词',{exact:true})).toBeVisible()
      await expect(tabs.lens.locator('.desk-state.empty')).toBeVisible()
      await expect(tabs.lens.locator('body')).not.toContainText(quote)
    }
    await expect(tabs.map.getByText('正式馆藏 · '+Number(visible)+' 条',{exact:true})).toBeVisible()
    await expect(tabs.veins.locator('.analytics-total')).toHaveText(Number(visible)+' 条文献')
    report.checks.push({phase,readers:['馆藏','独立详情','地区地图','矿脉图','研究词','透镜'],visible})
  }
  await readers(false,'draft')
  await tabs.registry.locator('.rg-publication summary').click()
  await tabs.registry.getByRole('button',{name:'正式发布',exact:true}).click()
  await expect(tabs.registry.locator('.rg-publication')).toContainText('已正式发布')
  await readers(true,'published-without-reload')
  await tabs.lens.getByRole('button',{name:/据此追问/}).click()
  const followQuestion=term+'记载了什么？'
  await tabs.lens.locator('#research-question').fill(followQuestion)
  await tabs.lens.getByRole('button',{name:'调阅',exact:true}).click()
  const follow=tabs.lens.locator('details.follow-origin')
  await follow.locator('summary').click()
  await expect(follow.locator('blockquote')).toHaveText(quote)
  assert.equal(new URL(tabs.lens.url()).searchParams.get('q'),followQuestion)
  assert.ok(!decodeURIComponent(tabs.lens.url()).includes(quote))
  await tabs.registry.getByRole('button',{name:'撤回至草稿',exact:true}).click()
  await expect(tabs.registry.locator('.rg-publication')).toContainText('已撤回至草稿')
  await readers(false,'withdrawn-without-reload')
  await expect(follow).toHaveCount(0)
  await tabs.lens.screenshot({path:join(output,'withdrawn-follow-up.png')})
  const oldQuote={question:term,term:title,quote:{doc:id,passage:id+':p1',text:quote}}
  await tabs.lens.addInitScript(origin=>history.replaceState({lensOrigin:origin},'',location.href),oldQuote)
  await tabs.lens.goto(origin+'/reference/evidence-lens/?'+new URLSearchParams({
    q:followQuestion+'（沿用馆藏线索「'+title+'」，所选摘录「'+quote+'」）',doc:id}))
  await expect(tabs.lens.locator('.desk-state.empty')).toBeVisible()
  await expect(tabs.lens.locator('#research-question')).toHaveValue(followQuestion)
  await expect(follow).toHaveCount(0)
  assert.equal(new URL(tabs.lens.url()).searchParams.get('q'),followQuestion)
  await expect(tabs.lens.locator('body')).not.toContainText(quote)
  report.checks.push({phase:'old-history-after-withdrawal',oldExcerptVisible:false,urlContainsExcerpt:false})
  assert.equal(report.modelRequests,0)
  assert.deepEqual(errors,[])
  report.complete=true
} finally {
  if (id) {
    const doc=await call(api+'/'+id+'?registry=1','GET')
    if (doc.status!=='archived')await call(api+'/'+id+'/archive','POST',undefined,{'If-Match':'"'+doc.revision+'"'})
  }
  await writeFile(join(output,'live-readers.json'),JSON.stringify({...report,errors},null,2))
  await browser.close()
  await app.close()
}
console.log('6 个保持打开的读端响应签发、撤回。历史追问不再显示失效原句。')
