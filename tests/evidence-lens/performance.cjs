const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { setTimeout: delay } = require('node:timers/promises')
const { chromium } = require('@playwright/test')

const url = process.env.E2R_PREVIEW_URL || 'http://127.0.0.1:5273/reference/evidence-lens/'
const out = process.argv[2] || path.resolve('test-results/evidence-lens-performance')
const cbam = '馆藏如何描述 CBAM 对矿业企业的要求？'
const compareQuestion = '跨境资金与资金集中运营，哪些文献可以相互印证？'
const round = n => Math.round(n * 10) / 10
const percentile = (values, fraction) => [...values].sort((a,b)=>a-b)[Math.ceil(values.length*fraction)-1]

function observe() {
  const probe = window.lensPerformance = { rafCalls:0, longTasks:[], lcp:[], frames:[] }
  const original = requestAnimationFrame.bind(window)
  // Test frame sampling uses the browser's original function. The idle counter only sees page calls.
  probe.frame = original
  window.requestAnimationFrame = cb => { probe.rafCalls++; return original(cb) }
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) probe.longTasks.push({at:entry.startTime, duration:entry.duration})
  }).observe({type:'longtask',buffered:true})
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) probe.lcp.push({at:e.startTime, size:e.size, tag:e.element?.tagName,
      selector:e.element?.className, url:e.url ? new URL(e.url).pathname : null})
  }).observe({type:'largest-contentful-paint',buffered:true})
}

async function initial(page) {
  await page.goto(url,{waitUntil:'load'})
  await page.locator('.print-master .printed-passage p').first().waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await delay(1000)
  return page.evaluate(()=>{
    const nav = performance.getEntriesByType('navigation')[0]
    const rows=[nav,...performance.getEntriesByType('resource')].filter(e=>new URL(e.name).origin===location.origin)
      .map(e=>({url:new URL(e.name).pathname+new URL(e.name).search, kind:e.initiatorType,
        transferBytes:e.transferSize, encodedBodyBytes:e.encodedBodySize, duration:e.duration}))
    return {dclMs:nav.domContentLoadedEventEnd,loadMs:nav.loadEventEnd, timeOrigin:performance.timeOrigin,
      captureMs:performance.now(),lcp:window.lensPerformance.lcp.at(-1),
      fcpMs:performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      transferBytes:rows.reduce((n,r)=>n+r.transferBytes,0), encodedBodyBytes:rows.reduce((n,r)=>n+r.encodedBodyBytes,0),
      resources:rows, script:document.querySelector('script[type=module]').src.split('/').pop(),
      css:document.querySelector('link[rel=stylesheet]').href.split('/').pop()}
  })
}

async function query(page) {
  await page.locator('#research-question').fill(cbam)
  await page.evaluate(()=>{
    const probe=window.lensPerformance
    document.querySelector('.inquiry').addEventListener('submit',e=>{
      probe.submitted=performance.now()
      probe.trusted=e.isTrusted
      const observer = new MutationObserver(()=>{
        const quote=document.querySelector('.print-master .printed-passage p')
        if(!quote || !quote.textContent.includes('CBAM'))return
        observer.disconnect()
        const mounted=performance.now()
        probe.frame(()=>probe.frame(()=>{
          const r=quote.getBoundingClientRect()
          probe.query={mountedMs:mounted-probe.submitted,readableMs:performance.now()-probe.submitted,
            intersectsViewport:r.width>0 && r.height>0 && r.top<innerHeight && r.bottom>0,
            top:r.top,bottom:r.bottom,title:document.querySelector('.print-master h3').textContent,
            quote:quote.textContent,trusted:probe.trusted,requests:performance.getEntriesByType('resource')
              .filter(e=>e.startTime>=probe.submitted && e.name.includes('/api/v1/')).map(e=>({url:new URL(e.name).pathname+new URL(e.name).search,duration:e.duration}))}
        }))
      })
      observer.observe(document.querySelector('.workspace'),{childList:true,subtree:true,characterData:true})
    },{once:true,capture:true})
  })
  await page.getByRole('button',{name:'调阅',exact:true}).click()
  await page.waitForFunction(()=>window.lensPerformance.query,{},{polling:40})
  const result=await page.evaluate(()=>window.lensPerformance.query)
  assert.ok(result.trusted && result.requests.some(e=>e.url.includes('CBAM')))
  return result
}

async function drag(page,cdp,target,touch) {
  const slider=target==='slider'
  const surface=page.locator(slider?'.co-stage':'.source-sheet')
  const handle=page.locator(slider?'.co-blade-hit':'.probe-control')
  await handle.scrollIntoViewIfNeeded()
  const r=await surface.boundingBox(), h=await handle.boundingBox()
  const sx=h.x+h.width/2, y=Math.max(5,Math.min(h.y+h.height/2,(await page.viewportSize()).height-5))
  const amp=slider?r.width*.37:Math.min(52,r.width*.13)
  await page.evaluate(({slider,x,y})=>{
    const probe=window.lensPerformance, node=document.querySelector(slider?'.co-stage':'.source-sheet')
    probe.frames=[];probe.pointers={moves:0,untrustedMoves:0,hit:document.elementFromPoint(x,y)?.className,events:[]};probe.recording=true
    probe.input=e=>{ probe.pointers.moves++; if(!e.isTrusted)probe.pointers.untrustedMoves++ }
    node.addEventListener('pointermove',probe.input)
    probe.events=e=>probe.pointers.events.push({type:e.type,at:performance.now(),x:e.clientX})
    for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture','focusout'])node.addEventListener(type,probe.events,true)
    probe.start=performance.now()
    const frame=t=>{
      if(!probe.recording)return
      probe.frames.push({t,value:parseFloat(node.style.getPropertyValue(slider?'--co-cut':'--lx'))})
      probe.frame(frame)
    }
    probe.frame(frame)
  },{slider,x:sx,y})
  if(!touch)await page.mouse.move(sx,y)
  const event=(type,x)=>touch?cdp.send('Input.dispatchTouchEvent',{
    type:({down:'touchStart',move:'touchMove',up:'touchEnd'})[type],touchPoints:type==='up'?[]:[{x,y,id:1}]}):
    type==='down'?page.mouse.down():type==='up'?page.mouse.up():page.mouse.move(x,y)
  await event('down',sx)
  const start=performance.now(), span=2200
  let sent=0
  while(performance.now()-start<span){
    const t=(performance.now()-start)/span
    await event('move',sx+amp*Math.sin(2*Math.PI*t))
    sent++
    await delay(Math.max(0,Math.min(17,start+(sent*1000/60)-performance.now())))
  }
  await event('up',sx)
  const stop=await page.evaluate(({slider})=>{
    const p=window.lensPerformance
    p.recording=false
    const node=document.querySelector(slider?'.co-stage':'.source-sheet')
    node.removeEventListener('pointermove',p.input)
    for(const type of ['pointerdown','pointerup','pointercancel','lostpointercapture','focusout'])node.removeEventListener(type,p.events,true)
    return {start:p.start,end:performance.now(),frames:p.frames,pointer:p.pointers}
  },{slider})
  // Give the observer a task in which to deliver the last long-task entry.
  await delay(100)
  const longTasks=await page.evaluate(({start,end})=>window.lensPerformance.longTasks.filter(t=>t.at<end && t.at+t.duration>start),{start:stop.start,end:stop.end})
  const intervals=stop.frames.slice(1).map((f,i)=>round(f.t-stop.frames[i].t))
  const travel=stop.frames.map(f=>f.value).filter(Number.isFinite)
  assert.ok(stop.pointer.moves>8 && !stop.pointer.untrustedMoves && intervals.length>8 &&
    Math.max(...travel)-Math.min(...travel)>15,'gesture must move '+target+': '+JSON.stringify({handle:h,surface:r,probe:stop.pointer,count:intervals.length,range:[Math.min(...travel),Math.max(...travel)]}))
  return {windowMs:round(stop.end-stop.start),sentMoves:sent,received:stop.pointer.moves,frameIntervalsMs:intervals,
    frameCount:stop.frames.length,medianMs:percentile(intervals,.5),p95Ms:percentile(intervals,.95),maxMs:Math.max(...intervals),
    travel:[round(Math.min(...travel)),round(Math.max(...travel))],unit:slider?'percent':'CSS px',input:stop.pointer,longTasks}
}

async function idle(page,cdp) {
  await delay(750)
  const requests=[]
  const capture=r=>requests.push({method:r.method(),url:new URL(r.url()).pathname})
  page.on('request',capture)
  const snapshot=()=>page.evaluate(()=>({at:performance.now(),rafCalls:window.lensPerformance.rafCalls,
    animations:document.getAnimations().filter(a=>a.playState==='running'||a.pending).length,visible:document.visibilityState}))
  const browserMetric=async()=>{
    const {metrics}=await cdp.send('Performance.getMetrics')
    return Object.fromEntries(metrics.map(m=>[m.name,m.value]))
  }
  const before=await snapshot(), m1=await browserMetric()
  await delay(5000)
  const after=await snapshot(), m2=await browserMetric()
  page.off('request',capture)
  return {windowMs:round(after.at-before.at),state:[before.visible,after.visible],pageRafSchedules:after.rafCalls-before.rafCalls,
    runningAnimations:[before.animations,after.animations],requests,scriptMs:round(1000*(m2.ScriptDuration-m1.ScriptDuration)),
    layoutCount:m2.LayoutCount-m1.LayoutCount}
}

async function platform(browser,name,config){
  const result={device:config,coldLoads:[],queries:[]}
  for(let i=0;i<3;i++){
    const ctx=await browser.newContext(config)
    try {
      await ctx.addInitScript(observe)
      const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page)
      await cdp.send('Performance.enable')
      await cdp.send('Network.enable')
      await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
      const load=await initial(page)
      assert.ok(load.lcp?.at>0 && load.resources.length>3)
      result.coldLoads.push(load);result.queries.push(await query(page))
      if(i===2){
        const touch=!!config.hasTouch
        await page.locator('#research-question').fill(compareQuestion)
        await page.getByRole('button',{name:'调阅',exact:true}).click()
        await page.waitForFunction(()=>document.querySelector('.print-master .printed-passage p')?.textContent.includes('资金'))
        result.loupe=await drag(page,cdp,'loupe',touch)
        result.readIdle=await idle(page,cdp)
        await page.getByRole('button',{name:'跨件对读',exact:true}).click()
        await page.getByRole('slider',{name:'配准滑尺'}).waitFor()
        result.slider=await drag(page,cdp,'slider',touch)
        result.compareIdle=await idle(page,cdp)
      }
    }finally{await ctx.close()}
  }
  result.medians={dclMs:round(percentile(result.coldLoads.map(s=>s.dclMs),.5)),
    lcpMs:round(percentile(result.coldLoads.map(s=>s.lcp.at),.5)),transferBytes:percentile(result.coldLoads.map(s=>s.transferBytes),.5),
    queryReadableMs:round(percentile(result.queries.map(s=>s.readableMs),.5))}
  await fs.writeFile(path.join(out,name+'.json'),JSON.stringify(result,null,2))
  return result
}
async function main(){
  await fs.mkdir(out,{recursive:true})
  const browser=await chromium.launch({channel:process.env.E2R_BROWSER_CHANNEL||'msedge'})
  try{
    const browserCdp=await browser.newBrowserCDPSession()
    const info=await browserCdp.send('SystemInfo.getInfo')
    const desktop={viewport:{width:1440,height:900},deviceScaleFactor:1}
    const mobile={viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true}
    const environment={measuredUtc:new Date().toISOString(),url,browser:browser.version(),platform:os.platform()+' '+os.release(),
      cpu:os.cpus()[0].model,gpu:info.gpu.devices.map(d=>({vendor:d.vendorString,name:d.deviceString})),
      renderer:info.gpu.auxAttributes.glRenderer,network:'loopback without network or CPU throttling',samples:3}
    await fs.writeFile(path.join(out,'environment.json'),JSON.stringify(environment,null,2))
    for(const [name,config] of Object.entries({desktop,mobile})){
      const result=await platform(browser,name,config)
      console.log(name,JSON.stringify(result.medians),'drag p95',result.loupe.p95Ms,result.slider.p95Ms)
    }
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
