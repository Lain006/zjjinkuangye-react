const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('@playwright/test')

const url = process.env.E2R_PREVIEW_URL || 'http://127.0.0.1:5273/reference/evidence-lens/'
const output = process.env.E2R_CLARITY_DIR || path.resolve('test-results/evidence-lens-clarity')

// All coordinates below are signed CSS-pixel positions in the same browser viewport.
// A real character under the lens should project to centre + magnification * offset.
function inspectGlass() {
  const sheet = document.querySelector('.source-sheet')
  const glass = sheet.querySelector('.lens-window')
  const master = sheet.querySelector('.print-master')
  const duplicate = glass.querySelector('.optical-type')
  const paper = sheet.getBoundingClientRect()
  const circle = glass.getBoundingClientRect()
  const centre = { x: circle.left + circle.width / 2, y: circle.top + circle.height / 2 }
  const zoom = Number(getComputedStyle(sheet).getPropertyValue('--optical-scale'))
  const radius = Math.min(circle.width, circle.height) / 2
  const points = []
  function characters(root) {
    const rects = []
    for (const run of root.querySelectorAll('.printed-passage p [data-run]')) {
      const walker = document.createTreeWalker(run, NodeFilter.SHOW_TEXT)
      let text
      while ((text = walker.nextNode())) {
        const range = document.createRange()
        for (let i = 0; i < text.length;) {
          const char = String.fromCodePoint(text.data.codePointAt(i))
          range.setStart(text, i)
          i += char.length
          range.setEnd(text, i)
          if (!char.trim()) continue
          const r = range.getBoundingClientRect()
          rects.push({ char, x: r.x + r.width / 2, y: r.y + r.height / 2, width: r.width })
        }
      }
    }
    return rects
  }
  const source = characters(master)
  const enlarged = characters(duplicate)
  for (let i = 0; i < source.length; i++) {
    const a = source[i], b = enlarged[i]
    const dx = (a.x - centre.x) * zoom, dy = (a.y - centre.y) * zoom
    if (!b || !a.width || Math.hypot(dx, dy) > radius * .85) continue
    points.push({ char: a.char, error: Math.hypot(b.x - centre.x - dx, b.y - centre.y - dy),
      widthRatio: b.width / a.width })
  }
  const highest = list => list.length ? Math.max(...list) : null
  const ancestors = []
  for (let el = master; el; el = el.parentElement) {
    const s = getComputedStyle(el)
    ancestors.push({ element: el.localName, class: typeof el.className === 'string' ? el.className : null,
      transform: s.transform, filter: s.filter, opacity: s.opacity })
  }
  return { dpr: devicePixelRatio, zoom, title: master.querySelector('h3').innerText,
    visualViewport:[visualViewport.width,visualViewport.height,visualViewport.offsetLeft,visualViewport.offsetTop,visualViewport.scale],scroll:[scrollX,scrollY],
    pageLayout:[innerWidth,document.documentElement.clientWidth,document.documentElement.scrollWidth,document.body.scrollWidth],
    source: master.innerText, identicalText: master.innerText === duplicate.innerText,
    sourceWidth: sheet.clientWidth, visualWidth: paper.width, lensSize: [circle.width, circle.height],
    centreInPaper: [centre.x - paper.x, centre.y - paper.y], anchorCount: points.length,
    maxAlignmentError: highest(points.map(p => p.error)),
    maxZoomError: highest(points.map(p => Math.abs(p.widthRatio - zoom))),
    backingCanvases: sheet.querySelectorAll('canvas').length, ancestors }
}

async function scanPassages(page,touch) {
  const cdp=touch?await page.context().newCDPSession(page):null
  const paragraphs=page.locator('.print-master .printed-passage p'), records=[]
  try {
    for(let i=0;i<Math.min(3,await paragraphs.count());i++){
      const paragraph=paragraphs.nth(i)
      await paragraph.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
      for(const fraction of [.3,.63]){
        const coords=await paragraph.evaluate((el,f)=>{
          const probe=document.querySelector('.probe-control').getBoundingClientRect()
          const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),line=[]
          let node,firstY
          while((node=walker.nextNode())){
            for(let i=0;i<node.length;i++){
              const range=document.createRange()
              range.setStart(node,i);range.setEnd(node,i+1)
              const box=range.getBoundingClientRect(),y=box.y+box.height/2
              if(!box.width||!node.data[i].trim())continue
              firstY??=y
              if(Math.abs(y-firstY)<3)line.push([box.x+box.width/2,y])
            }
          }
          if(!line.length)throw new Error('No printed glyphs on the calibration line')
          return {from:[probe.x+probe.width/2,probe.y+probe.height/2],
            to:line[Math.floor((line.length-1)*f)]}
        },fraction)
        const [sx,sy]=coords.from,[tx,ty]=coords.to
        if(touch){
          const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
          await send('touchStart',sx,sy)
          for(let step=1;step<=8;step++)await send('touchMove',sx+(tx-sx)*step/8,sy+(ty-sy)*step/8)
          await send('touchEnd')
        }else{
          await page.mouse.move(sx,sy);await page.mouse.down()
          await page.mouse.move(tx,ty,{steps:8});await page.mouse.up()
        }
        const delta=await page.locator('.lens-window').evaluate((el,[x,y])=>{
          const box=el.getBoundingClientRect()
          return Math.hypot(box.x+box.width/2-x,box.y+box.height/2-y)
        },coords.to)
        const s=await page.evaluate(inspectGlass)
        records.push({paragraph:i+1,fraction,pointer:touch?'touch':'mouse',arrivalError:delta,
          centre:s.centreInPaper,characters:s.anchorCount,registration:s.maxAlignmentError,scaleError:s.maxZoomError})
      }
    }
  } finally { if(cdp)await cdp.detach() }
  return records
}

async function interruptBrush(page,touch) {
  await page.getByRole('button',{name:'圈选原句'}).click()
  const sheet=page.locator('.source-sheet')
  const coords=await sheet.evaluate(el=>{
    const text=el.querySelector('.print-master .printed-passage p')
    text.scrollIntoView({block:'center',behavior:'instant'})
    const r=text.getBoundingClientRect()
    window.clarityPointers=[]
    for(const type of ['pointerdown','pointercancel','lostpointercapture','pointerup']){
      el.addEventListener(type,e=>window.clarityPointers.push({type,trusted:e.isTrusted,id:e.pointerId}),{once:true})
    }
    return [r.x+2,r.y+2,r.x+Math.min(150,r.width-3),r.y+Math.min(22,r.height-3)]
  })
  const [sx,sy,tx,ty]=coords
  if(touch){
    const cdp=await page.context().newCDPSession(page)
    try{
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:sx,y:sy,id:1}]})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:tx,y:ty,id:1}]})
      await sheet.locator('.word-brush').waitFor({state:'visible'})
      await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]})
    }finally{await cdp.detach()}
  }else{
    await page.mouse.move(sx,sy);await page.mouse.down();await page.mouse.move(tx,ty,{steps:4})
    await sheet.locator('.word-brush').waitFor({state:'visible'})
    await page.keyboard.press('Escape');await page.mouse.up()
  }
  await sheet.locator('.word-brush').waitFor({state:'hidden'})
  if(await page.getByRole('button',{name:'退出圈句'}).isVisible())await page.getByRole('button',{name:'退出圈句'}).click()
  await sheet.locator('.lens-window').waitFor()
  return sheet.evaluate(el=>({events:window.clarityPointers,brushed:el.querySelectorAll('[data-brushed]').length,
    held:window.clarityPointers.some(e=>el.hasPointerCapture(e.id))}))
}

async function capturePrintedRegions(page) {
  const screenshot=await page.screenshot({animations:'allow',scale:'device'})
  return page.evaluate(async base64=>{
    const bytes=Uint8Array.from(atob(base64),c=>c.charCodeAt(0))
    const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
    const view=window.visualViewport, scale=image.width/view.width
    const regions={}
    for(const [key,selector] of [['glass','.lens-window'],['type','.print-master .printed-passage p']]){
      const r=document.querySelector(selector).getBoundingClientRect()
      const x=Math.round((r.left-view.offsetLeft)*scale),y=Math.round((r.top-view.offsetTop)*scale)
      const w=Math.round(r.width*scale),h=Math.round(r.height*scale)
      if(x<0||y<0||x+w>image.width||y+h>image.height)throw new Error('ROI outside physical viewport: '+JSON.stringify({key,x,y,w,h,frame:[image.width,image.height]}))
      const canvas=document.createElement('canvas')
      canvas.width=w;canvas.height=h
      canvas.getContext('2d').drawImage(image,x,y,w,h,0,0,w,h)
      regions[key]=canvas.toDataURL('image/png').split(',')[1]
    }
    return regions
  },screenshot.toString('base64'))
}

async function settle(page) {
  await page.locator('.source-sheet .lens-window').waitFor()
  await page.evaluate(async () => {
    await document.fonts.ready
    const el = document.querySelector('.source-sheet')
    let previous = '', since = performance.now()
    const timeout = performance.now() + 8000
    while (performance.now() < timeout) {
      const r = el.getBoundingClientRect(), lens = el.querySelector('.lens-window').getBoundingClientRect()
      const geometry = JSON.stringify([r.x, r.y, r.width, r.height, lens.x, lens.y, lens.width, lens.height,
        ...el.getAnimations({subtree:true}).filter(a=>a.playState==='running'&&a.effect.getTiming().iterations!==Infinity)
          .map(a=>a.currentTime)])
      if (geometry !== previous) { previous = geometry; since = performance.now() }
      else if (performance.now()-since > 350) return
      await new Promise(resolve => setTimeout(resolve, 60))
    }
    throw new Error('Page or lens never reached a stable reading position')
  })
}

async function compareScreenshots(page, first, second) {
  return page.evaluate(async ([left,right]) => {
    async function pixels(base64) {
      const bytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0))
      const image = await createImageBitmap(new Blob([bytes], {type:'image/png'}))
      const canvas = new OffscreenCanvas(image.width,image.height)
      const ctx = canvas.getContext('2d', {willReadFrequently:true})
      ctx.drawImage(image,0,0)
      return { width:image.width,height:image.height,data:ctx.getImageData(0,0,image.width,image.height).data }
    }
    const a=await pixels(left), b=await pixels(right)
    if(a.width!==b.width || a.height!==b.height) return {sameSize:false, sizes:[[a.width,a.height],[b.width,b.height]]}
    let sum=0, changed=0
    for(let i=0;i<a.data.length;i+=4){
      let max=0
      for(let c=0;c<3;c++){const d=Math.abs(a.data[i+c]-b.data[i+c]);sum+=d;max=Math.max(max,d)}
      if(max>4)changed++
    }
    return {sameSize:true, width:a.width,height:a.height,meanRGB:sum/(a.width*a.height*3),fractionAbove4:changed/(a.width*a.height)}
  }, [first.toString('base64'),second.toString('base64')])
}

async function verifyView(browser, name, options) {
  const context=await browser.newContext(options), page=await context.newPage()
  const report={url,browser:browser.version(),options,samples:{},comparisons:{},exceptions:[]}
  page.on('pageerror',error=>report.exceptions.push(error.message))
  const images = new Map()
  try {
    await page.goto(url)
    const master = page.locator('.print-master'), sheet = page.locator('.source-sheet')
    async function snap(label) {
      await sheet.waitFor()
      await sheet.evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
      await page.mouse.move(0,0)
      await settle(page)
      const reading=await page.evaluate(inspectGlass)
      report.samples[label]=reading
      const captures={}
      for(const [key,data] of Object.entries(await capturePrintedRegions(page))){
        captures[key]=Buffer.from(data,'base64')
        await fs.writeFile(path.join(output,name+'-'+label+'-'+key+'.png'),captures[key])
      }
      images.set(label,captures)
      return reading
    }
    const base=await snap('opening')
    const optic=page.locator('.probe-control')
    const note=page.getByRole('complementary',{name:'镜下引据'})
    const firstSource=master.getByRole('button',{name:'查看第 1 段引据'})
    assert.equal(await note.count(),0)
    await firstSource.press('Enter')
    await note.waitFor()
    assert.ok(await note.evaluate(el=>el===document.activeElement))
    assert.equal(await firstSource.getAttribute('aria-expanded'),'true')
    const firstQuote=await note.locator('blockquote').innerText()
    const locator=note.getByRole('combobox')
    if(await locator.count() && await note.locator('.locator-count').count()){
      const indices=await locator.locator('option').evaluateAll(nodes=>nodes.filter(n=>n.textContent.startsWith('§ 1 ·')).map(n=>n.value))
      assert.ok(indices.length>1)
      await locator.selectOption(indices[1])
      assert.equal(await note.locator('blockquote').innerText(),firstQuote)
      assert.equal(await locator.inputValue(),indices[1])
    }
    await note.getByRole('button',{name:'收起镜下引据'}).press('Escape')
    assert.equal(await note.count(),0)
    assert.ok(await firstSource.evaluate(el=>el===document.activeElement))
    await optic.press('Enter')
    assert.equal(await note.locator('blockquote').innerText(),firstQuote)
    await optic.press('Escape')
    await optic.press('ArrowRight')
    const moved=await page.evaluate(inspectGlass)
    await optic.press('ArrowLeft')
    report.keyboardMovement=[moved.centreInPaper[0]-base.centreInPaper[0],moved.centreInPaper[1]-base.centreInPaper[1]]
    // Folio A repeats the same wording at two source locators. Folio B has
    // three distinct printed excerpts and exercises alignment farther down.
    await page.getByRole('button',{name:'下一份文献'}).click()
    await settle(page)
    report.calibrationDocument=await master.locator('h3').innerText()
    const sourceParagraphs=await master.locator('.printed-passage p').allInnerTexts()
    assert.ok(new Set(sourceParagraphs).size>=2,'Expected distinct calibration passages')
    const lastMarker=master.getByRole('button',{name:/查看第 .* 段引据/}).last()
    await lastMarker.press('Enter')
    assert.equal(await note.locator('blockquote').innerText(),sourceParagraphs.at(-1))
    const deepAnchor=await master.locator('.printed-passage[data-focus=true] p').boundingBox()
    const deepGlass=await optic.boundingBox()
    assert.ok(deepAnchor && deepGlass && deepGlass.y+deepGlass.height/2>=deepAnchor.y && deepGlass.y+deepGlass.height/2<=deepAnchor.y+deepAnchor.height)
    const housing=await page.locator('.lens-optic').boundingBox(), noteBox=await note.boundingBox()
    assert.ok(housing && noteBox && noteBox.y>=housing.y+housing.height+6,'Open annotation overlaps the magnifier or handle')
    report.annotations={hiddenAtOpening:true,keyboardRestored:true,lastPassage:sourceParagraphs.length}
    await note.getByRole('button',{name:'收起镜下引据'}).click()
    await master.getByRole('button',{name:'查看第 1 段引据'}).press('Enter')
    await note.getByRole('button',{name:'收起镜下引据'}).press('Escape')
    report.paragraphs=await scanPassages(page,options.hasTouch)
    report.cancelled=await interruptBrush(page,options.hasTouch)
    await page.getByRole('button',{name:'上一份文献'}).click()
    const nav=page.getByRole('navigation',{name:'研究视图'})
    await page.evaluate(()=>{
      window.clarityNav=[]
      document.addEventListener('click',event=>{
        const button=event.target.closest('button')
        if(button)window.clarityNav.push({text:button.innerText,ms:performance.now(),trusted:event.isTrusted})
      },true)
    })
    // Reverse directions before an entrance transition can finish. Each click
    // still travels through the user-facing navigation and its own React handler.
    for(const text of ['跨件对读','对读稿','回校读台','对读稿','回校读台']){
      const action=(text==='回校读台'?page:nav).getByRole('button',{name:text})
      await action.click()
    }
    report.navigation=await page.evaluate(()=>window.clarityNav)
    await snap('rapid-return')
    await page.getByRole('button',{name:'下一份文献'}).click()
    await settle(page)
    report.secondTitle=await master.locator('h3').innerText()
    await page.getByRole('button',{name:'上一份文献'}).click()
    await snap('source-return')

    const catalogue=page.getByRole('link',{name:'读馆藏正文',exact:true})
    const archiveHref=new URL(await catalogue.getAttribute('href'),url)
    assert.ok(['127.0.0.1','localhost'].includes(archiveHref.hostname),'local catalogue expected')
    const response=page.waitForResponse(r=>r.request().isNavigationRequest()&&r.url()===archiveHref.href)
    await catalogue.click()
    report.document={path:new URL(page.url()).pathname,status:(await response).status()}
    await page.goBack()
    await snap('history-return')
    await page.setViewportSize({width:options.viewport.width-24,height:options.viewport.height})
    await settle(page)
    await page.setViewportSize(options.viewport)
    const resized=await snap('resize-return')
    // A viewport width change can leave Chromium mobile emulation at a new
    // browser pinch scale. Keep the raw result and compare a matched zoom too.
    const sameBrowserZoom=Math.abs(resized.visualViewport[4]-base.visualViewport[4])<.0001
    if(!sameBrowserZoom){
      const cdp=await context.newCDPSession(page)
      try { await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:base.visualViewport[4]}) }
      finally{await cdp.detach()}
      await snap('resize-same-zoom')
    }
    for(const [label,captures] of images){
      if(label==='opening')continue
      report.comparisons[label]={}
      for(const key of ['glass','type']){
        report.comparisons[label][key]=await compareScreenshots(page,images.get('opening')[key],captures[key])
      }
    }
    assert.equal(report.document.status,200)
    assert.equal(report.navigation.length,5)
    assert.ok(report.navigation.every(e=>e.trusted))
    assert.equal(report.cancelled.brushed,0)
    assert.equal(report.cancelled.held,false)
    assert.ok(report.cancelled.events.every(e=>e.trusted))
    assert.ok(report.cancelled.events.some(e=>e.type==='lostpointercapture'))
    assert.ok(report.paragraphs.length>=4,'two real source passages required for the optics check')
    for(const s of report.paragraphs){
      assert.ok(s.arrivalError<4 && s.characters>0,'gesture reached source paragraph: '+JSON.stringify(s))
      assert.ok(s.registration<2 && s.scaleError<.04,'optics at dragged position: '+JSON.stringify(s))
    }
    assert.notEqual(report.secondTitle,base.title)
    assert.ok(Math.abs(report.keyboardMovement[0]-14)<1 && Math.abs(report.keyboardMovement[1])<1)
    for(const [label,s] of Object.entries(report.samples)){
      assert.equal(s.title,base.title,label)
      assert.equal(s.source,base.source,label)
      assert.equal(s.identicalText,true,label+' duplicated text')
      assert.equal(s.backingCanvases,0,label)
      assert.ok(s.anchorCount>0,label+' has visible characters')
      assert.ok(s.maxAlignmentError<2,label+' lens positioning, px: '+s.maxAlignmentError)
      assert.ok(s.maxZoomError<.04,label+' optical scale')
      assert.ok(Math.abs(s.sourceWidth-s.visualWidth)<=3,label+' layout width')
      assert.ok(s.pageLayout[2]<=s.pageLayout[1]+1,label+' viewport has unintended horizontal overflow')
    }
    for(const [label,results] of Object.entries(report.comparisons)){
      if(label==='resize-return'&&!sameBrowserZoom)continue
      for(const [part,s] of Object.entries(results)){
        assert.ok(s.sameSize && s.meanRGB<1.5 && s.fractionAbove4<.03,label+' '+part+' pixel comparison: '+JSON.stringify(s))
      }
    }
    assert.deepEqual(report.exceptions,[])
    console.log(name,'passed',base.anchorCount+' reference characters at '+base.zoom+'×')
  } finally {
    await fs.writeFile(path.join(output,'lens-'+name+'.json'),JSON.stringify(report,null,2))
    await context.close()
  }
}

async function checkMarkerTouch(browser,width){
  const context=await browser.newContext({viewport:{width,height:844},deviceScaleFactor:width===390?3:2,hasTouch:true,isMobile:true})
  try{
    const page=await context.newPage()
    await page.goto(url)
    await settle(page)
    const mark=page.getByRole('button',{name:'查看第 1 段引据'})
    await mark.scrollIntoViewIfNeeded()
    const hit=await mark.evaluate(button=>{
      const b=button.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+b.height/2
      return {x,y,w:b.width,h:b.height,reachable:button.contains(document.elementFromPoint(x,y))}
    })
    assert.ok(hit.reachable && hit.w>=44 && hit.h>=44, 'Magnifier hides the citation control at '+width+'px')
    await page.touchscreen.tap(hit.x,hit.y)
    const note=page.getByRole('complementary',{name:'镜下引据'})
    await note.waitFor()
    const housing=await page.locator('.lens-optic').boundingBox(), box=await note.boundingBox()
    const clearance=box.y-housing.y-housing.height
    assert.ok(clearance>=6,'Open citation covers the housing at '+width+'px')
    return {viewport:width,dpr:await page.evaluate(()=>devicePixelRatio),...hit,clearance}
  }finally{await context.close()}
}
async function main(){
  await fs.mkdir(output,{recursive:true})
  const browser=await chromium.launch({channel:process.env.E2R_BROWSER_CHANNEL||'msedge'})
  const devices={desktop:{viewport:{width:1440,height:900},deviceScaleFactor:1},
    mobile:{viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true}}
  const failures=[]
  try{
    for(const [name,options] of Object.entries(devices)){
      try { await verifyView(browser,name,options) }
      catch(error){ failures.push(new Error(name+': '+error.message)); console.error(failures.at(-1).message) }
    }
    const markers=[]
    for(const width of [320,390,768]){
      markers.push(await checkMarkerTouch(browser,width))
    }
    await fs.writeFile(path.join(output,'marker-hit-targets.json'),JSON.stringify(markers,null,2))
  }finally{await browser.close()}
  if(failures.length)throw new AggregateError(failures,'Evidence lens clarity regression')
}
main().catch(error=>{console.error(error);process.exitCode=1})
