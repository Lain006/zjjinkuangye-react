// Usage: node tests/agent-e2/record.cjs <local output directory>
// Capture only the local experiment, its public catalogue and local reading route.
const { chromium } = require('playwright')
const { mkdir, writeFile } = require('node:fs/promises')
const path = require('node:path')
const assert = require('node:assert/strict')
const folder = process.argv[2]
if (!folder) throw Error('Supply an output directory.')
const address='http://127.0.0.1:5263/reference/agent-e2/'
const sizes={desktop:{width:1440,height:900},mobile:{width:390,height:844}}
async function walkthrough(browser, name) {
  const viewport=sizes[name], mobile=name==='mobile'
  const context=await browser.newContext({viewport,deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,
    recordVideo:{dir:path.join(folder,'raw'),size:viewport}})
  const page=await context.newPage(), video=page.video()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const shot=state=>page.screenshot({path:path.join(folder,name+'-'+state+'.png')})
  const readFor=ms=>page.waitForTimeout(ms)
  let complete=false
  try {
    await page.goto(address)
    await page.locator('[data-render=live]').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    await readFor(3000)
    await shot('entry')
    if(!mobile){
      const at=await page.locator('.plate-surface').evaluate(el=>{
        const bounds=el.getBoundingClientRect()
        return [...el.querySelectorAll('.plate-pin')].map(b=>({
          x:bounds.left+parseFloat(b.style.getPropertyValue('--sx')),y:bounds.top+parseFloat(b.style.getPropertyValue('--sy'))}))
      })
      const x0=Math.min(...at.map(p=>p.x))-40, y0=Math.min(...at.map(p=>p.y))-20
      const x1=Math.max(...at.map(p=>p.x))+25, y1=Math.max(...at.map(p=>p.y))+20
      await page.mouse.move(x0,y0)
      await page.mouse.down()
      await page.mouse.move(x1,y1,{steps:28})
      await readFor(1200)
      await shot('drag')
      await page.mouse.up()
      assert.equal(await page.locator('.note-tabs button').count(),3)
    }else{
      const brush=page.locator('.touch-brush')
      await brush.tap()
      const surface=page.locator('.plate-surface')
      await surface.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      const box=await surface.boundingBox()
      const cdp=await context.newCDPSession(page)
      const touch=(type,fraction)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{
        id:1,x:box.x+6+(box.width-12)*fraction,y:box.y+8+(box.height-16)*fraction,radiusX:4,radiusY:4}]})
      await touch('touchStart',0)
      for(let i=1;i<=18;i++){
        await touch('touchMove',i/18)
        await readFor(35)
      }
      await page.locator('.plate-brush').filter({hasText:'A · B · C'}).waitFor()
      await readFor(1200)
      await shot('drag')
      await touch('touchEnd',1)
      await brush.tap()
      await cdp.detach()
    }
    const note=page.locator('.plate-note')
    await note.scrollIntoViewIfNeeded()
    await readFor(2900)
    await shot('selected')
    for(const title of ['图幅最高点','采掘参考面']){
      await page.locator('.note-tabs').getByRole('button',{name:title,exact:true}).click()
      await note.getByRole('heading',{name:title}).waitFor()
      await readFor(2300)
    }
    await page.getByRole('button',{name:'转为俯视',exact:true}).click()
    await readFor(2500)
    if(mobile)await page.locator('.plate-heading').scrollIntoViewIfNeeded()
    await shot('plan')
    await page.getByRole('button',{name:'返回斜视',exact:true}).click()
    await page.waitForTimeout(140)
    await page.getByRole('button',{name:'转为俯视',exact:true}).click()
    await readFor(1200)
    await page.getByRole('button',{name:'A 矿区代表点',exact:true}).click()
    await note.scrollIntoViewIfNeeded()
    await readFor(2300)
    await page.getByRole('button',{name:'在馆藏查「紫金矿业」'}).click()
    await page.locator('.e2-reg-toggle').first().waitFor()
    await readFor(2700)
    await page.locator('.e2-reg-toggle').first().click()
    const quote=page.locator('.e2-reg-note blockquote').first()
    await quote.scrollIntoViewIfNeeded()
    await readFor(2500)
    const basis=page.locator('.e2-reg-basis summary').first()
    await basis.click()
    await basis.scrollIntoViewIfNeeded()
    await readFor(2100)
    await shot('evidence')
    const first=await page.locator('.e2-reg-read').first().getAttribute('href')
    await page.locator('.e2-reg-read').first().click()
    await page.waitForURL('http://127.0.0.1:3051/documents?**')
    await page.getByRole('link',{name:'打开独立文献页'}).waitFor()
    await readFor(3700)
    await page.goBack()
    await page.locator('.e2-reg-read').first().waitFor()
    assert.equal(await page.locator('.e2-reg-read').first().getAttribute('href'),first)
    await readFor(1800)
    const search=page.getByRole('searchbox',{name:'查找研究词、政策或文献'})
    await search.fill('跨境资金')
    await readFor(1000)
    await search.press('Enter')
    const graph=page.getByRole('figure',{name:'共同文献测绘'})
    await graph.scrollIntoViewIfNeeded()
    await readFor(3200)
    await graph.getByRole('link').first().click()
    const dialog=page.getByRole('dialog')
    await dialog.getByRole('heading',{name:'共同文献 3 篇'}).waitFor()
    await readFor(3200)
    await page.goBack()
    await page.getByRole('figure',{name:'共同文献测绘'}).waitFor()
    await page.getByRole('button',{name:'返回矿区图版'}).click()
    assert.equal(await page.locator('.plate-key button[aria-pressed=true]').first().innerText(),'A矿区代表点')
    await note.scrollIntoViewIfNeeded()
    await readFor(2600)
    assert.deepEqual(errors,[])
    complete=true
  } finally {
    await context.close()
    await video.saveAs(path.join(folder,name+(complete?'-complete':'-interrupted')+'.webm'))
  }
}
async function measure(browser,name) {
  const mobile=name==='mobile'
  const context=await browser.newContext({viewport:sizes[name],deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile})
  const p=await context.newPage()
  const errors=[];p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
    window.e2Paints=[]
    new PerformanceObserver(list=>{for(const row of list.getEntries())window.e2Paints.push([row.startTime,row.element?.tagName])}).observe({type:'largest-contentful-paint',buffered:true})
  })
  await p.goto(address);await p.locator('canvas[data-frames]').waitFor()
  await p.evaluate(()=>document.fonts.ready)
  const metric=await p.evaluate(async()=>{
    const c=document.querySelector('.plate-surface canvas'), frames=()=>Number(c.dataset.frames||0)
    const sleep=ms=>new Promise(r=>setTimeout(r,ms))
    await sleep(350)
    const a=frames(),start=performance.now();await sleep(1100);const idle=frames()-a, idleMs=performance.now()-start
    const at=performance.now(), intervals=[]
    let prev=at,seq=frames()
    document.querySelector('.plate-tools button:last-child').click()
    await new Promise(resolve=>{
      function check(t){
        const n=frames()
        if(n!==seq){intervals.push(t-prev);prev=t;seq=n}
        if(t-at>2300)return resolve()
        requestAnimationFrame(check)
      }requestAnimationFrame(check)
    })
    intervals.sort((a,b)=>a-b)
    const gl=c.getContext('webgl2'), debug=gl?.getExtension('WEBGL_debug_renderer_info')
    return {css:[innerWidth,innerHeight],backing:[c.width,c.height],gpu:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):null,
      lcpMs:window.e2Paints,firstContentfulPaint:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      idleDraws:idle,idleMs,animationFrames:intervals.length,medianMs:intervals[Math.floor(intervals.length*.5)],p95Ms:intervals[Math.ceil(intervals.length*.95)-1],
      resources:performance.getEntriesByType('resource').reduce((n,r)=>n+r.transferSize,0)}
  })
  assert.equal(metric.idleDraws,0);assert.ok(metric.animationFrames>1)
  await p.emulateMedia({reducedMotion:'reduce'})
  await p.waitForTimeout(300)
  const reduced=await p.evaluate(async()=>{
    const canvas=document.querySelector('.plate-surface canvas'),a=Number(canvas.dataset.frames)
    document.querySelector('.plate-tools button:last-child').click()
    await new Promise(r=>setTimeout(r,550))
    return Number(canvas.dataset.frames)-a
  })
  assert.ok(reduced<4)
  await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await p.locator('[data-render=paper]').waitFor()
  await p.locator('.plate-key button').first().click()
  assert.ok(await p.locator('.note-query').isVisible())
  await context.close()
  const queryContext=await browser.newContext({viewport:sizes[name],deviceScaleFactor:mobile?2:1,hasTouch:mobile,isMobile:mobile})
  const query=await queryContext.newPage()
  query.on('pageerror',e=>errors.push(e.message))
  await query.addInitScript(()=>{
    const observer=new MutationObserver(()=>{
      if(document.querySelector('.e2-reg-toggle')){
        observer.disconnect()
        requestAnimationFrame(()=>requestAnimationFrame(()=>{window.e2FirstResultMs=performance.now()}))
      }
    })
    observer.observe(document,{childList:true,subtree:true})
  })
  await query.goto(address+'?q=CBAM')
  await query.waitForFunction(()=>window.e2FirstResultMs)
  const direct=await query.evaluate(()=>({canvas:document.querySelectorAll('canvas').length,threeChunk:performance.getEntriesByType('resource').some(r=>r.name.includes('/plateScene-')),totalMs:window.e2FirstResultMs}))
  assert.equal(direct.canvas,0);assert.equal(direct.threeChunk,false);assert.deepEqual(errors,[])
  await query.getByRole('searchbox').fill('跨境资金')
  const warmQueryMs=await query.evaluate(()=>new Promise((resolve,reject)=>{
    const started=performance.now()
    const limit=setTimeout(()=>{observer.disconnect();reject(Error('证据列表未在十秒内更新'))},10000)
    const observer=new MutationObserver(()=>{
      if(!document.querySelector('.e2-reg-head')?.textContent.includes('跨境资金')||!document.querySelector('.e2-reg-toggle'))return
      observer.disconnect()
      clearTimeout(limit)
      requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(performance.now()-started)))
    })
    observer.observe(document.body,{childList:true,subtree:true})
    document.querySelector('.desk-search').requestSubmit()
  }))
  await queryContext.close()
  return {...metric,reducedDraws:reduced,contextLoss:'paper legend + source still operable',direct,warmQueryMs,
    timingBasis:'direct = new browser context, navigation start to two animation frames after first result; warm = submitted term to same checkpoint'}
}
;(async()=>{
  await mkdir(path.join(folder,'raw'),{recursive:true})
  const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']})
  try{
    const metrics={browser:browser.version(),recorded:new Date().toISOString(),productionPreview:address}
    for(const name of Object.keys(sizes)){metrics[name]=await measure(browser,name);console.log(name,metrics[name])}
    await writeFile(path.join(folder,'performance.json'),JSON.stringify(metrics,null,2))
    for(const name of Object.keys(sizes))await walkthrough(browser,name)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
