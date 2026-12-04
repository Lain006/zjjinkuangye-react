// Real provider acceptance only. There are no response fixtures or network interceptors.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {mkdir,writeFile}=require('node:fs/promises')
const path=require('node:path')
const base=process.env.LENS_ACCEPTANCE_BASE||'http://127.0.0.1:5284'
const dir=process.argv[2]||path.resolve('test-results/evidence-lens-live')
const questions=['跨境资金集中运营有哪些政策依据？','紫金矿业海外运营中心有哪些公开资料？','CBAM 对矿产贸易有哪些涉及本馆藏的要求？','现有资料能否证明某个未经核实的企业风险结论？','斯瓦尔巴群岛冰川融水同位素许可']
;(async()=>{
  await mkdir(dir,{recursive:true})
  const status=await (await fetch(base+'/api/v1/lens/status')).json()
  const record={at:new Date().toISOString(),provider:status.provider,status,submitted:0,results:[]}
  const save=()=>writeFile(path.join(dir,'live.json'),JSON.stringify(record,null,2))
  await save()
  if(status.reason!=='ready'){console.log('真实模型验收待配置：',status.reason);return}
  const browser=await chromium.launch({channel:'msedge'})
  const ctx=await browser.newContext({viewport:{width:1440,height:1000},recordVideo:{dir}})
  const page=await ctx.newPage()
  try {
    await page.goto(base+'/reference/evidence-lens/')
    async function consent(){
      await page.getByRole('button',{name:'AI 问答',exact:true}).click()
      await page.getByRole('checkbox').check()
    }
    await consent()
    for(const [i,question] of questions.entries()){
      if(i===2)await new Promise(resolve=>setTimeout(resolve,61000))
      await page.getByLabel('研究问题',{exact:true}).fill(question)
      const response=page.waitForResponse(r=>r.url()===base+'/api/v1/lens/study' && r.request().method()==='POST')
      await page.getByRole('button',{name:'调阅',exact:true}).click()
      record.submitted++
      const payload=await (await response).json()
      record.results.push({question,...payload})
      await save()
      assert.ok(i<2?payload.reason==='verified':i>=3?payload.reason==='insufficient':['verified','insufficient'].includes(payload.reason),question+' '+payload.reason)
      if(payload.reason==='verified'){
        assert.equal(payload.model,status.model)
        for(const [j,claim] of payload.claims.entries()){
          if(j>0)await page.getByRole('button',{name:/^对读稿/}).click()
          assert.notEqual(claim.conclusion,claim.text)
          const button=page.getByRole('button',{name:claim.conclusion,exact:true})
          await button.click()
          assert.equal(await page.locator('.witness-tab blockquote').innerText(),claim.text)
          assert.ok(claim.conclusion.length>=8)
          assert.ok(claim.url && claim.locator && claim.doc && claim.passage)
          await page.locator('.witness-tab').scrollIntoViewIfNeeded()
          await page.waitForTimeout(600)
        }
        await page.getByRole('button',{name:/^对读稿/}).click()
        await page.locator('.manuscript-quote').first().getByRole('link',{name:'读馆藏正文'}).click()
        await page.getByRole('link',{name:'返回证据透镜'}).first().click()
        await page.locator('.manuscript-quote').first().waitFor()
        if(i<questions.length-1)await consent()
      }
    }
  }finally{await ctx.close();await browser.close();await save()}
})().catch(e=>{console.error(e);process.exitCode=1})
