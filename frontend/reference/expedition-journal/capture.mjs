/* global document, URL, location, performance, PerformanceObserver, requestAnimationFrame, devicePixelRatio */
import process from 'node:process'
import { chromium,expect } from '@playwright/test'
import fs from 'node:fs/promises'
import path from 'node:path'
import assert from 'node:assert/strict'
import { AxeBuilder } from '@axe-core/playwright'
const root=path.resolve(process.argv[4] || '.local/journal-verification'), url=(process.env.JOURNAL_ORIGIN||'http://127.0.0.1:5233')+'/reference/expedition-journal/'
const [mode,form='desktop']=process.argv.slice(2), mobile=form==='mobile', viewport=mobile?{width:390,height:844}:{width:1440,height:900}
if (!['opener','tour','stills','frontispiece','checks','perf'].includes(mode) || !['desktop','mobile'].includes(form))
 throw Error('Expected opener|tour|stills|frontispiece|checks|perf, desktop|mobile and an optional evidence directory.')
const names=['图鉴收藏室','全球勘探图','测绘仪器台','证据研究室','档案编目室','矿业探索'], ids=['library','map','instruments','evidence','archive','mining']
const dir=path.join(root,'prototype');await fs.mkdir(dir,{recursive:true})
const browser=await chromium.launch({channel:'msedge'})
const recording=['opener','tour'].includes(mode)
const context=await browser.newContext({viewport,deviceScaleFactor:['stills','frontispiece'].includes(mode)?2:1,isMobile:mobile,hasTouch:mobile,recordVideo:recording?{dir,size:viewport}:undefined})
const page=await context.newPage(), errors=[], report={mode,form,url,viewport,browser:browser.version(),errors}
page.on('pageerror',e=>errors.push(e.message))
page.on('response',r=>{if(r.url().startsWith(url.split('/reference/')[0])&&r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)})
const scene=page.locator('main.journal'), v=page.video(), wait=t=>page.waitForTimeout(t)
const variable=name=>scene.evaluate((s,n)=>+s.style.getPropertyValue(n),name)
const goto=async q=>{await page.goto(url+q,{waitUntil:'networkidle'});await expect(scene).toBeVisible()}
const clickCentre=async i=>{const p=await page.locator('[data-orbit-item="'+ids[i]+'"] button').evaluate(b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});if(mobile)await page.touchscreen.tap(...p);else await page.mouse.click(...p)}
const shot=async name=>{await page.screenshot({path:path.join(dir,form+'-'+name+'.png')})}
async function seek(i){
 await page.getByRole('button',{name:names[i],exact:true}).click()
 await expect.poll(()=>variable('--position'),{timeout:9000,intervals:[80]}).toBeCloseTo(i,1)
}
async function photographOpening(){
 await goto('')
 await page.evaluate(()=>document.fonts.ready)
 await expect.poll(()=>variable('--unfold'),{timeout:12000,intervals:[70]}).toBeGreaterThan(.51)
 await page.getByRole('button',{name:'暂停',exact:true}).click()
 await expect(scene).toHaveAttribute('data-motion','paused')
 await expect(page.locator('.journal-frontispiece h1')).toBeVisible()
 await wait(450)
 await shot('prologue')
 await page.getByRole('button',{name:'继续',exact:true}).click()
}
try{
 if(mode==='opener'){
  await goto(''); await expect(scene).toHaveAttribute('data-chapter','opening')
  await expect(scene).toHaveAttribute('data-chapter','gallery',{timeout:20000});await wait(1400)
 }else if(mode==='tour'){
  await goto('?view=gallery'); await wait(850)
  await page.mouse.move(viewport.width*.42,viewport.height*.48)
  // Explicitly traverse all six research spaces through their normal stops.
  for(let i=1;i<6;i++){await seek(i);await wait(320)}
  await clickCentre(5);await expect(page).toHaveURL(/object=mining/)
  await wait(1850);await page.keyboard.press('Escape');await wait(1150)
  await seek(1);await clickCentre(1);await wait(1800)
  await page.getByRole('link',{name:'展开风险地图'}).click()
  await expect(page).toHaveURL(/\/map$/,{timeout:9000});await wait(900)
  await page.goBack();await expect(page).toHaveURL(/object=map/);await wait(850)
 }else if(mode==='frontispiece'){ await photographOpening()
 }else if(mode==='stills'){
  await photographOpening()
  await goto('?view=plate');await wait(2500);await shot('background')
  await goto('?view=gallery');await wait(800);await shot('gallery')
  for(let i=0;i<6;i++){await seek(i);await wait(430);await shot(ids[i])}
  await seek(1);await clickCentre(1);await expect(page).toHaveURL(/object=map/);await wait(1900);await shot('focus')
  report.pixelRatio=await page.evaluate(()=>devicePixelRatio)
 }else if(mode==='checks'){
  await goto('');await expect(scene).toHaveAttribute('data-chapter','opening')
  await page.getByRole('button',{name:'暂停',exact:true}).click();const before=await variable('--unfold')
  await wait(360);assert.equal(await variable('--unfold'),before);await page.getByRole('button',{name:'继续',exact:true}).click()
  await expect.poll(()=>variable('--unfold')).toBeGreaterThan(before+.015)
  if(mobile){const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:215,y:450}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:145,y:440}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
  else{await page.mouse.move(660,400);await page.mouse.wheel(0,170)}
  await expect(scene).toHaveAttribute('data-chapter','gallery')
  report.manualTakeover=true
  for(let i=0;i<6;i++){await seek(i);await clickCentre(i);await expect(page).toHaveURL(new RegExp('object='+ids[i]))
   await expect(page.getByText('临时展品',{exact:false})).toBeVisible();await page.keyboard.press('Escape');await expect(page).not.toHaveURL(/object=/);await wait(280)}
  await seek(1);await clickCentre(1);await wait(1350);await page.getByRole('link',{name:'展开风险地图'}).click()
  await expect(page.getByRole('heading',{name:'全球矿业合规勘探图'})).toBeVisible({timeout:10000});await page.goBack();await expect(page).toHaveURL(/object=map/)
  assert.ok(Math.abs(await variable('--position')-1)<.02)
  await page.keyboard.press('Escape');await wait(800);await seek(0);await clickCentre(0)
  await page.getByRole('link',{name:'进入文献收藏室'}).click()
  await expect(page.getByRole('heading',{name:/文献图鉴收藏室/})).toBeVisible({timeout:12000});await page.goBack();await expect(page).toHaveURL(/object=library/)
  await page.emulateMedia({reducedMotion:'reduce'});await goto('?object=evidence')
  await expect(scene).toHaveAttribute('data-motion','reduced')
  await expect(page.getByText(/待开发 · 知识图谱/)).toBeVisible()
  assert.equal(await variable('--position'),3);assert.equal(await variable('--focus'),1)
  report.routes=['/map','/documents?mode=explore'];report.reduced=true
  report.audits=[]
  for(const phase of ['focus','overview']){
   if(phase==='overview'){await page.keyboard.press('Escape');await expect(page).not.toHaveURL(/object=/)}
   const a=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze()
   report.audits.push({phase,violations:a.violations.map(v=>({id:v.id,targets:v.nodes.map(n=>n.target)}))})
  }
  assert.deepEqual(report.audits.flatMap(a=>a.violations),[])
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),viewport.width)
  report.width=viewport.width
 }else if(mode==='perf'){
  const system=await browser.newBrowserCDPSession();const {gpu}=await system.send('SystemInfo.getInfo');report.renderer={devices:gpu.devices.map(d=>d.deviceString),renderer:gpu.auxAttributes?.glRenderer,composition:gpu.featureStatus?.gpu_compositing};await system.detach()
  await goto('?view=gallery');await wait(850)
  const sample=page.evaluate(()=>new Promise(resolve=>{
   const intervals=[],longTasks=[],angles=[];let frames=0,t=performance.now(),last=t
   const obs=new PerformanceObserver(list=>{for(const e of list.getEntries())longTasks.push(Math.round(e.duration))})
   obs.observe({type:'longtask'})
   const main=document.querySelector('.journal')
   function tick(now){if(frames>0)intervals.push(now-last);frames++;angles.push(+main.style.getPropertyValue('--position'));last=now
    if(now-t<3800)requestAnimationFrame(tick);else{obs.disconnect();const s=intervals.slice().sort((a,b)=>a-b)
    resolve({frames,elapsedMs:Math.round(now-t),p50Ms:s[Math.floor(s.length*.5)],p95Ms:s[Math.floor(s.length*.95)],
     observedFps:+(1000*intervals.length/intervals.reduce((a,b)=>a+b,0)).toFixed(1),framesOver50ms:intervals.filter(i=>i>50).length,longTasks,
     movingFrames:angles.filter((a,i)=>i&&a!==angles[i-1]).length,
     resources:performance.getEntriesByType('resource').reduce((s,r)=>s+r.transferSize,0),dpr:devicePixelRatio,
     images:[...document.images].slice(0,24).map(im=>({name:new URL(im.currentSrc||im.src,location).pathname.split('/').pop(),natural:im.naturalWidth,css:Math.round(im.getBoundingClientRect().width)}))})}}
   requestAnimationFrame(tick)
  }))
  await page.mouse.move(viewport.width*.43,viewport.height*.48);await page.mouse.wheel(0,520);await wait(870);await page.mouse.wheel(0,260);await wait(210);await page.mouse.wheel(0,-320)
  report.sample=await sample
 }
 assert.deepEqual(errors,[])
} finally{
 await context.close()
 if(v){await v.saveAs(path.join(dir,form+'-'+mode+'.webm'));await v.delete()}
 await fs.writeFile(path.join(dir,form+'-'+mode+'.json'),JSON.stringify(report,null,2));await browser.close()
}
