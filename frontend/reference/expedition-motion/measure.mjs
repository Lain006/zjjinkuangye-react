// Record a comparable input on all three sites with the same browser and CSS viewport.
// Run from the repository root: node frontend/reference/expedition-motion/measure.mjs reference desktop OUTPUT
/* global document, window, getComputedStyle, DOMMatrixReadOnly, scrollY, requestAnimationFrame, performance */
import process from 'node:process'
import { log } from 'node:console'
import { setTimeout as delay } from 'node:timers/promises'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { chromium } from '@playwright/test'

const [subject, device, directory] = process.argv.slice(2)
const urls = {
  reference: 'https://oculi-mundi.com/',
  h1: 'http://127.0.0.1:5229/reference/expedition-home/',
  r1: 'http://127.0.0.1:5231/reference/expedition-motion/',
  journal: 'http://127.0.0.1:5233/reference/expedition-journal/?view=gallery',
}
if (!(subject in urls) || !['desktop', 'touch'].includes(device) || !directory) {
  throw new Error('Expected reference|h1|r1|journal, desktop|touch and an output directory.')
}
const touch = device === 'touch'
const viewport = touch ? { width: 390, height: 844 } : { width: 1440, height: 900 }
const out = path.resolve(directory)
await mkdir(out, { recursive: true })
const browser = await chromium.launch({ channel: 'msedge' })
try {
  const context = await browser.newContext({
    viewport, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1,
    recordVideo: { dir: out, size: viewport },
  })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  const name = subject + '-' + device
  await page.goto(urls[subject], { waitUntil: 'domcontentloaded', timeout: 55000 })
  if (subject === 'reference') {
    const decline = page.getByRole('button', { name: 'Decline', exact: true })
    await decline.click({ timeout: 6000 }).catch(() => {})
    const start = touch ? page.getByText(/enter now/i).last() : page.getByText('The Sunderland Collection', { exact: true }).first()
    await start.click({timeout: 18000}).catch(() => {})
    await page.waitForFunction(() => {
      const link = document.querySelector('.GalleryPage a[href="/collection"]')
      if (!link) return false
      const r = link.getBoundingClientRect()
      return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a') === link
    }, null, { timeout: 18000 })
  } else if (subject === 'h1') {
    await page.getByRole('link', { name: /翻开空间总索引/ }).click()
  } else {
    await page.locator('[data-orbit-world]').waitFor({state:'attached'})
    await page.keyboard.press('Home')
  }
  await page.waitForTimeout(1350)
  if (!touch) await page.mouse.move(610,450)
  await page.screenshot({path:path.join(out,name+'-start.png')})
  await page.evaluate(({ subject, touch }) => {
    const reference = subject === 'reference'
    const old = subject === 'h1'
    const world = document.querySelector(reference ? '.GalleryPage ul' : old ? '.h1g-camera' : '[data-orbit-world]')
    const seats = Array.from(world.querySelectorAll(reference ? ':scope > li' : old ? '[data-gallery-plate]' : '[data-orbit-item]'))
    if (seats.length < 3) throw Error('Missing orbit items')
    const anchors = seats.map(el => el.querySelector(reference ? 'a' : 'button'))
    const matrix = el => {
      const transform = getComputedStyle(el).transform
      return new DOMMatrixReadOnly(transform === 'none' ? undefined : transform)
    }
    const bounds = el => {
      const r = el.getBoundingClientRect()
      return [r.x, r.y, r.width, r.height].map(v=>+v.toFixed(2))
    }
    const frames = [], events = []
    let start = null
    const marker = document.createElement('i')
    marker.style.cssText = 'position:fixed;top:0;left:0;width:16px;height:16px;background:#ff00ff;z-index:2147483647;pointer-events:none;display:none'
    marker.setAttribute('aria-hidden','true')
    document.body.append(marker)
    function snapshot(t) {
      let angle = Math.atan2(matrix(world).m13, matrix(world).m11)*180/Math.PI
      if (old) {
        // Invert the H1 camera-space Z equation, using a still-visible slot near the front.
        const front = Math.max(0,seats.findIndex(el=>el.dataset.front==='true'))
        const i = Math.min(front+1,seats.length-1)
        const radius = world.clientWidth * (world.clientWidth<700?.47:.295) * 5.2
        const cosine = Math.cos(.55) + matrix(seats[i]).m43/radius
        angle = (i-(Math.acos(Math.max(-1,Math.min(1,cosine)))-.55)/.25)*15
      }
      frames.push({t:+t.toFixed(2),deg:+angle.toFixed(4),scroll:scrollY,
        first:bounds(anchors[0]),second:bounds(anchors[1]),
        opacity:+getComputedStyle(reference?anchors[0]:seats[0]).opacity})
    }
    function frame() {
      const t=performance.now()-start
      snapshot(t)
      if(t>200) marker.style.display='none'
      if(t<5300) requestAnimationFrame(frame)
      else {marker.remove();window.motionTrace.done=true}
    }
    function observe(e) {
      const now=performance.now()
      if(start===null){
        if(e.type!==(touch?'touchstart':'wheel'))return
        start=now
        marker.style.display='block'
        snapshot(0)
        requestAnimationFrame(frame)
      }
      events.push({t:+(now-start).toFixed(2),type:e.type,dy:e.deltaY,
        x:e.changedTouches?.[0]?.clientX,y:e.changedTouches?.[0]?.clientY})
    }
    for(const event of touch?['touchstart','touchmove','touchend']:['wheel']) {
      window.addEventListener(event,observe,{capture:true,passive:true})
    }
    window.motionTrace={frames,events,done:false}
  }, {subject,touch})
  const origin = performance.now()
  async function at(ms) { await delay(Math.max(0, ms-(performance.now()-origin))) }
  if (!touch) {
    for (const [t,dy] of [[0,520],[1700,180],[1780,180],[1860,180],[1960,-360],[3640,-520]]) {
      await at(t)
      await cdp.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:610,y:450,deltaX:0,deltaY:dy})
    }
  } else {
    async function stroke(t,x,delta,duration){
      // Send hardware events on the input clock, independent of a target's
      // acknowledgement of its previous gesture. Preserve delivery timestamps in the trace.
      const steps = Array.from({length:10}, async (_,i) => {
        const final = i === 9
        await at(t + (final ? duration+8 : duration*i/8))
        await cdp.send('Input.dispatchTouchEvent', {type: i===0?'touchStart': final?'touchEnd':'touchMove',
          touchPoints: final ? [] : [{x:x+delta*i/8,y:440}]})
      })
      await Promise.all(steps)
    }
    await stroke(0,260,-150,210)
    await stroke(1550,260,-105,165)
    await stroke(1820,125,130,170)
    await stroke(3510,110,125,240)
  }
  await page.waitForFunction(()=>window.motionTrace.done,null,{timeout:10000})
  const result=await page.evaluate(()=>window.motionTrace)
  await writeFile(path.join(out,name+'.json'),JSON.stringify({subject,device,browser:browser.version(),viewport,...result}))
  const video=page.video()
  await context.close()
  await video.saveAs(path.join(out,name+'-full.webm'))
  await video.delete()
  log(name,result.frames.length,result.events.length)
}finally{await browser.close()}
