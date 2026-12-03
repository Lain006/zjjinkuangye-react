// Browser fault injection. Intercept every generation request; never contact a model.
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const base=process.argv[2]||'http://127.0.0.1:5284'
;(async()=>{
  const browser=await chromium.launch({channel:'msedge'})
  try{
    for(const reduced of [false,true]){
      const page=await browser.newPage({viewport:{width:reduced?390:1440,height:900},hasTouch:reduced,reducedMotion:reduced?'reduce':'no-preference'})
      await page.addInitScript(()=>sessionStorage.setItem('mineral-plate-paused','true'))
      await page.route('**/api/v1/lens/status',r=>r.fulfill({json:{reason:'ready',model:'fixture'}}))
      const record=await (await page.request.get(base+'/api/v1/documents/legacy-8')).json()
      const citation={doc:record.id,passage:record.id+':p1',text:record.excerpt,conclusion:'公开资料记载了 CBAM 的过渡阶段。'}
      let sent=0, delayFirst
      await page.route('**/api/v1/lens/study',async r=>{
        const body=r.request().postDataJSON()
        assert.equal(body.consent,true)
        assert.equal(body.scope.term,'CBAM')
        const call=++sent
        if(call===1)await new Promise(resolve=>{delayFirst=resolve})
        await r.fulfill({json:call===4?{reason:'verified',model:'fault-injection',synthesized:true,claims:[citation]}:{reason:call===1?'invalid-citation':call===2?'site-quota':'service-unavailable'}}).catch(()=>{})
      })
      await page.goto(base+'/reference/evidence-lens/?term=CBAM')
      await page.locator('.print-master').waitFor()
      assert.equal(await page.locator('#research-question').inputValue(),'CBAM')
      assert.equal(await page.locator('html').getAttribute('data-motion'),reduced?'reduced':'paused')
      assert.equal(await page.locator('.witness-tab').evaluate(el=>getComputedStyle(el).animationDuration),'0s')
      const submit=page.getByRole('button',{name:'调阅',exact:true})
      await submit.click()
      assert.equal(sent,0)
      await page.getByRole('checkbox').check()
      await Promise.all([page.waitForRequest(r=>r.url().endsWith('/lens/study')),submit.click()])
      await page.getByRole('button',{name:'取消自动研究'}).click()
      await page.getByText('已取消自动研究',{exact:true}).waitFor()
      delayFirst()
      await submit.click()
      await page.getByText('本站今日额度已用尽',{exact:true}).waitFor()
      await submit.click()
      await page.getByText('模型服务暂不可用',{exact:true}).waitFor()
      await page.locator('.print-master').waitFor()
      await submit.click()
      await page.getByRole('button',{name:citation.conclusion}).click()
      assert.equal(await page.locator('.witness-tab blockquote').innerText(),record.excerpt)
      await page.getByRole('button',{name:/^对读稿/}).click()
      const cited=page.locator('.manuscript-quote').first()
      assert.equal(await cited.locator('blockquote').innerText(),record.excerpt)
      await cited.getByRole('link',{name:'读馆藏正文'}).click()
      await page.getByRole('link',{name:'返回证据透镜'}).first().click()
      await page.locator('.manuscript-quote').first().waitFor()
      assert.equal(await page.locator('.cited blockquote').first().innerText(),record.excerpt)
      await page.getByRole('button',{name:citation.conclusion}).waitFor()
      assert.equal(sent,4)
      await page.close()
      console.log(reduced?'reduced/touch':'site pause/desktop','consent, cancellation, retry, quota, outage, reader passed')
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
