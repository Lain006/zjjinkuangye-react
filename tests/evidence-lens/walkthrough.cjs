const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const {performance} = require('node:perf_hooks')
const { chromium } = require('@playwright/test')

const url=process.env.E2R_PREVIEW_URL || 'http://127.0.0.1:5273/reference/evidence-lens/'
const output=process.env.E2R_WALKTHROUGH_DIR || path.resolve('test-results/evidence-lens-walkthrough')
const question='跨境资金与资金集中运营有哪些可以相互核对的出处？'
const unlisted='斯瓦尔巴群岛冰川融水同位素许可'
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))

async function centre(locator,block='center'){
  await locator.evaluate((el,b)=>{
    window.walkthroughScroll={y:scrollY,since:performance.now()}
    el.scrollIntoView({block:b,behavior:'smooth'})
  },block)
  await locator.page().waitForFunction(()=>{
    const y=scrollY, previous=window.walkthroughScroll
    window.walkthroughScroll={y,since:previous?.y===y?previous.since:performance.now()}
    return performance.now()-window.walkthroughScroll.since>220
  })
}

async function drag(page,cdp,from,to,whileHeld) {
  if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:from.x,y:from.y,id:1,radiusX:4,radiusY:4}]})
  else{await page.mouse.move(from.x,from.y);await page.mouse.down()}
  try {
    for(let step=1;step<=24;step++) {
      const t=step/24, s=t*t*(3-2*t)
      const x=from.x+(to.x-from.x)*s,y=from.y+(to.y-from.y)*s
      if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y,id:1,radiusX:4,radiusY:4}]})
      else await page.mouse.move(x,y)
      await delay(24)
    }
    if(whileHeld)await whileHeld()
  } finally{
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    else await page.mouse.up()
  }
}

async function makeFilm(browser,name) {
  const mobile=name==='mobile'
  const viewport=mobile?{width:390,height:844}:{width:1440,height:900}
  const dir=path.join(output,'.capture')
  await fs.mkdir(dir,{recursive:true})
  const ctx=await browser.newContext({viewport,deviceScaleFactor:2,isMobile:mobile,hasTouch:mobile,
    colorScheme:'light',locale:'zh-CN',recordVideo:{dir,size:viewport}})
  const started=performance.now(),page=await ctx.newPage(),video=page.video()
  const cdp=mobile?await ctx.newCDPSession(page):null
  const log={url,browser:browser.version(),viewport,screenshotDPR:2,question,events:[],errors:[],publicAPI:[],checked:{}}
  page.on('pageerror',e=>log.errors.push(e.message))
  page.on('response',r=>{
    const u=new URL(r.url())
    if(u.origin===new URL(url).origin && u.pathname.startsWith('/api/v1/') &&
      !log.publicAPI.some(it=>it.path===u.pathname&&it.status===r.status()))log.publicAPI.push({path:u.pathname,status:r.status()})
  })
  async function frame(key,label,hold=1050) {
    log.events.push({key,label,ms:Math.round(performance.now()-started)})
    await page.screenshot({path:path.join(output,name+'-'+key+'.png'),animations:'allow',scale:'device'})
    await delay(hold)
  }
  const click=async locator=>{
    await centre(locator)
    if(mobile)await locator.tap()
    else await locator.click()
  }
  let complete=false
  try {
    await page.goto(url)
    await page.locator('.source-sheet .lens-window').waitFor()
    await page.evaluate(()=>document.fonts.ready)
    await delay(450)
    log.assets=await page.locator('script[type=module][src],link[rel=stylesheet][href]').evaluateAll(els=>els.map(el=>el.getAttribute('src')||el.getAttribute('href')))
    await frame('entry','进入证据透镜')
    const input=page.getByRole('textbox',{name:'研究问题'})
    await input.fill('')
    for(const phrase of ['跨境资金与','资金集中运营','有哪些可以相互核对的出处？']){
      await input.press('End')
      await page.keyboard.insertText(phrase);await delay(170)
    }
    assert.equal(await input.inputValue(),question)
    await frame('question','输入要查证的自然语言问题')
    await click(page.getByRole('button',{name:'调阅',exact:true}))
    await page.waitForURL(l=>l.searchParams.get('q')===question)
    const source=page.locator('.print-master .printed-passage p').first()
    await source.waitFor()
    const catalogue=page.getByRole('button',{name:/^件目/})
    await click(catalogue)
    log.checked.documents=await page.locator('.document-rail ol li').count()
    assert.ok(log.checked.documents>=2)
    await click(catalogue)
    await centre(source)
    const optic=page.locator('.probe-control'), glass=page.locator('.lens-window')
    const sourceBefore=await source.innerText()
    const position=()=>glass.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})
    const start=await position()
    const target=await source.evaluate(el=>{
      const r=el.getBoundingClientRect()
      return {x:r.x+r.width*.34,y:r.y+parseFloat(getComputedStyle(el).lineHeight)*.52}
    })
    await drag(page,cdp,start,target)
    const end=await position()
    assert.ok(Math.hypot(end.x-start.x,end.y-start.y)>20,'physical lens must move')
    assert.ok(Math.hypot(end.x-target.x,end.y-target.y)<5,'physical lens release must match target '+JSON.stringify({start,end,target}))
    assert.equal(await optic.count(),1)
    await frame('lens','移动实体透镜核对原句')

    await click(page.getByRole('button',{name:'圈选原句'}))
    await centre(source)
    const segment=await source.locator('[data-run]').last().evaluate(run=>{
      const r=Array.from(run.getClientRects()).filter(box=>box.width>4).at(-1)
      return {from:{x:r.left+2,y:r.top+1},to:{x:r.right-2,y:r.bottom-1},text:run.textContent}
    })
    await drag(page,cdp,segment.from,segment.to,async()=>{
      await page.locator('.word-brush').waitFor({state:'visible'})
      assert.ok(await page.locator('.print-master [data-brushed]').count()>0)
      await frame('brush','拖框圈定真实原句',750)
    })
    const witness=page.locator('.witness-tab'),quote=witness.locator('blockquote')
    const excerpt=await quote.innerText()
    assert.ok(sourceBefore.includes(excerpt)&&excerpt.includes(segment.text),'selected text belongs to source')
    await click(page.getByRole('button',{name:'摘入对读稿'}))
    await page.getByRole('button',{name:'已收入对读稿'}).waitFor()
    await centre(witness)
    log.checked.excerpt=excerpt
    await frame('excerpt','带来源的圈句已收入对读稿')

    await click(page.getByRole('navigation',{name:'研究视图'}).getByRole('button',{name:'跨件对读'}))
    const slider=page.getByRole('slider',{name:'配准滑尺'}),comparison=page.locator('.co-optic')
    await centre(comparison)
    const track=await slider.boundingBox()
    const at=f=>({x:track.x+track.width*f,y:track.y+track.height*.54})
    await drag(page,cdp,at(.5),at(.78))
    assert.ok(Number(await slider.getAttribute('aria-valuenow'))>72)
    await drag(page,cdp,at(.78),at(.34))
    log.checked.slider=Number(await slider.getAttribute('aria-valuenow'))
    assert.ok(log.checked.slider<40)
    await frame('comparison','往返滑尺配准甲乙真实文献',1400)
    const pieces=await page.locator('.co-transcripts article').evaluateAll(nodes=>nodes.map(n=>({doc:n.dataset.record,passage:n.dataset.passage,text:n.querySelector('blockquote')?.textContent})))
    assert.equal(new Set(pieces.map(p=>p.doc)).size,2)
    await click(page.getByRole('button',{name:'摘引并成稿'}))
    const report=page.locator('.manuscript'),citations=report.locator('.cited li')
    await report.waitFor()
    assert.ok(await citations.count()>=2)
    const cited=await citations.locator('blockquote').allInnerTexts()
    assert.ok(cited.includes(excerpt))
    assert.ok(pieces.every(p=>cited.includes(p.text)))
    log.checked.citations=cited
    await centre(report.locator('h2'),'start')
    await frame('report','两件卷宗形成可追溯对读稿',1400)
    const anchor=report.locator('.coverage a[href^="#citation-"]').last(),hash=await anchor.getAttribute('href')
    await click(anchor)
    await page.waitForURL(l=>l.hash===hash)
    const citation=report.locator(hash)
    const selected=await citation.locator('blockquote').innerText()
    const chosenRecord=pieces.find(p=>p.text===selected)?.doc
    await centre(citation)
    await frame('citation','按稿内引文编号定位来源')
    const reader=citation.getByRole('link',{name:'读馆藏正文'})
    const address=new URL(await reader.getAttribute('href'),page.url())
    assert.ok(['127.0.0.1','localhost'].includes(address.hostname))
    if(chosenRecord)assert.equal(address.searchParams.get('record'),chosenRecord)
    const response=page.waitForResponse(r=>r.request().isNavigationRequest()&&r.url()===address.href)
    await click(reader)
    assert.equal((await response).status(),200)
    await page.waitForURL(l=>l.pathname==='/documents'&&l.searchParams.get('record')===address.searchParams.get('record'))
    await page.waitForFunction(()=>document.body.innerText.trim().length>60)
    await page.evaluate(()=>document.fonts.ready)
    await delay(1350)
    log.checked.document=page.url()
    await frame('document','打开该笔引文的正式馆藏正文',1600)
    await page.getByRole('link',{name:'返回证据透镜'}).first().click()
    await report.waitFor()
    assert.equal(await citation.locator('blockquote').innerText(),selected)
    await centre(citation)
    await frame('returned','正文快捷返回保留稿件与引文')

    await click(input)
    await input.fill(unlisted)
    await click(page.getByRole('button',{name:'调阅',exact:true}))
    await page.locator('.desk-state.empty').waitFor()
    await centre(page.locator('.desk-state.empty'))
    assert.ok((await page.locator('.desk-state.empty').innerText()).includes(unlisted))
    await frame('empty','没有匹配材料时返回证据缺口',1300)
    assert.deepEqual(log.errors,[])
    complete=true
  }finally{
    await ctx.close()
    if(complete)await video.saveAs(path.join(output,name+'-complete.webm'))
    await video.delete()
    await fs.writeFile(path.join(output,name+'-events.json'),JSON.stringify({...log,complete},null,2))
  }
}
async function main(){
  await fs.mkdir(output,{recursive:true})
  const browser=await chromium.launch({channel:process.env.E2R_BROWSER_CHANNEL || 'msedge'})
  try{for(const name of process.argv.slice(2).length?process.argv.slice(2):['desktop','mobile']){
    assert.ok(['desktop','mobile'].includes(name))
    await makeFilm(browser,name)
    console.log(name,'complete')
  }}finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1})
