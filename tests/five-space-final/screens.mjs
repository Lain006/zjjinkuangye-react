import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from '@playwright/test'
import theme from '../atlas-theme.cjs'
import { start } from '../../scripts/registry-a2/preview.mjs'

// Run the same camera and database against both independently built frontends.
const [phase, output, dist, mode] = process.argv.slice(2)
assert.ok(['before', 'after'].includes(phase) && output)
const out = resolve(output, phase)
await mkdir(out, {recursive:true})
const app = await start({final:true, port:phase==='before'?0:5306, directory:dist && resolve(dist)})
let origin=app.origin
let baselineServer
if (phase==='before') {
  // Reuse the isolated data, but preserve the original server's /admin and /registry entry semantics.
  assert.ok(dist,'The baseline frontend build must be provided')
  const {createApp}=await import(pathToFileURL(resolve(dist,'../../backend/src/app.ts')).href)
  origin='http://127.0.0.1:5306'
  const baseline=createApp({pool:app.pool,staticDirectory:resolve(dist),publicOrigin:origin,adminPassword:app.password})
  baselineServer=await new Promise((resolve,reject)=>{
    const server=baseline.listen(5306,'127.0.0.1',()=>resolve(server))
    server.once('error',reject)
  })
}
const browser = await chromium.launch({channel:'chrome',args:['--enable-webgl','--enable-unsafe-swiftshader']})
const scenesOnly=mode==='--scenes'
const captures=scenesOnly ? JSON.parse(await readFile(join(out,'captures.json'),'utf8')) : []
const directRoute='/documents?catalog=1&topic='+encodeURIComponent('跨境资金与金融合规')
async function settlePaint(page) {
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
}
async function sceneProof(page,name) {
  if (name==='direct') {
    await page.locator('.atlas-room[data-direct=true] [data-atlas-record]').first().waitFor()
    assert.equal(await page.locator('.atlas-scene canvas').count(),0)
    return {mode:'direct',topic:new URL(page.url()).searchParams.get('topic'),records:await page.locator('[data-atlas-record]').count()}
  }
  if (name==='map') {
    await page.locator('svg.atlas-world-map .atlas-coasts').waitFor()
    // Region pins appear after the actual catalogue counts have arrived.
    await page.locator('.atlas-region-pin[data-region]').first().waitFor({state:'attached'})
    const regions=await page.locator('.atlas-region-pin[data-region]').count()
    const countries=await page.locator('.atlas-countries path').count()
    assert.ok(regions>0&&countries>100)
    await settlePaint(page)
    return {regions,countries}
  }
  if (name==='library'||name==='room') {
    const canvas=page.locator('.atlas-scene canvas[data-atlas-webgl=ready]')
    await canvas.waitFor({timeout:45000})
    // onCreated marks a renderer before the shelves and books draw their first frame.
    await page.waitForFunction(()=>Number(document.querySelector('.atlas-scene canvas')?.dataset.qaDraws)>=40,{},{timeout:45000})
    await settlePaint(page)
    return canvas.evaluate(el=>({width:el.width,height:el.height,draws:Number(el.dataset.qaDraws)}))
  }
}
try {
  for (const width of [1440, 390]) {
    const page = await browser.newPage({viewport:{width, height:width===1440?900:844}, hasTouch:width===390,
      deviceScaleFactor:width===390?2:1, isMobile:width===390, reducedMotion:'reduce'})
    const errors = []
    await page.addInitScript(()=>{
      for (const name of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']) {
        const original=WebGL2RenderingContext.prototype[name]
        WebGL2RenderingContext.prototype[name]=function(...args) {
          const result=original.apply(this,args)
          const data=this.canvas.dataset
          if (data && Number(data.qaDraws||0)<40) data.qaDraws=String(Number(data.qaDraws||0)+1)
          return result
        }
      }
    })
    page.on('pageerror', error=>errors.push(error.message))
    for (const [name, route, ready] of [
      ['home', '/?object=archive', '.journal-destination a'], ['room','/documents','.atlas-room[data-catalogue=false]'],
      ['library','/documents?catalog=1','[data-atlas-record]'], ['direct',directRoute,'[data-atlas-record]'],
      ['document','/documents/legacy-8','h1'], ['map','/map','h1'], ['veins','/analytics','.survey-drill'],
      ['research','/research','.ec-hub'], ['lens','/copilot','.print-master'],
      ['admin','/admin','input[type=password]'], ['registry','/registry','input[type=password]'],
    ]) {
      if (scenesOnly&&!['room','library','direct','map'].includes(name)) continue
      await page.goto(origin+route)
      await page.locator(ready).first().waitFor()
      if(name==='veins') await page.locator('.vein-branch[role=button]').first().waitFor()
      await page.evaluate(()=>document.fonts.ready)
      const proof=await sceneProof(page,name)
      if (phase==='after'||name!=='admin') await theme.checkAtlas(page)
      assert.equal(await page.locator('vite-error-overlay').count(),0)
      await page.screenshot({path:join(out,width+'-'+name+'.png')})
      const previous=captures.findIndex(row=>row.width===width && row.name===name)
      const total=(await (await page.request.get(origin+'/api/v1/analytics')).json()).total
      const record={width,name,path:new URL(page.url()).pathname,route,total,title:await page.title(),proof,errors:errors.splice(0)}
      if(previous>=0) captures[previous]=record
      else captures.push(record)
    }
    if (scenesOnly) {await page.close();continue}
    await page.getByLabel('管理员口令').fill(app.password)
    await page.getByRole('button',{name:'进入案台'}).click()
    await page.getByRole('button',{name:'直接索引'}).click()
    await page.getByRole('searchbox').waitFor()
    await page.locator('.rg-index-list button').first().waitFor()
    await theme.checkAtlas(page)
    await page.screenshot({path:join(out,width+'-index.png')})
    await page.close()
  }
  assert.deepEqual(captures.flatMap(entry=>entry.errors),[])
  if (phase==='after') {
    const titles={home:'手记第五站',room:'收藏室 · 实体柜架',library:'收藏室 · 展开目录',direct:'收藏室 · 直接检索同一主题',document:'独立文献',map:'全球勘探图',
      veins:'证据矿脉图',research:'证据研究室',lens:'证据透镜',admin:'旧管理入口',registry:'卷宗登录',index:'卷宗索引'}
    const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
      <title>五站精简前后对照</title><style>
      *{box-sizing:border-box}body{margin:0 auto;max-width:1800px;padding:2vw;color:#34281f;background:#ede4cd;font:16px/1.6 system-ui,sans-serif}
      h1,h2{font-family:Georgia,"Songti SC",serif}nav{display:flex;flex-wrap:wrap;gap:1em;margin:1em 0 2em}a{color:#753e2f}
      main{display:grid;gap:2em}section{border-top:1px solid #8e7253}article{display:grid;grid-template-columns:1fr 1fr;gap:1rem}
      figure{margin:0}figcaption{margin:.4em 0}img{display:block;width:100%;height:auto}details{margin:1em 0}summary{cursor:pointer}
      details img{max-width:390px}@media(max-width:680px){article{grid-template-columns:1fr}}
      </style><h1>五站精简前后对照</h1><p>同一浏览器、数据来源和视口。实体柜架和展开目录均在书架绘制后取景。直接检索使用同一主题，无需加载三维场景。点图可查看原始像素，展开可对照触屏构图。</p>
      <nav>${Object.entries(titles).map(([key,label])=>`<a href="#${key}">${label}</a>`).join('')}</nav>
      <main>${Object.entries(titles).map(([key,label])=>{
        const pair=width=>'<article>'+['before','after'].map((version,i)=>{
          const file=version+'/'+width+'-'+key+'.png'
          return `<figure><figcaption>${i?'收尾版':'验收基线 d7c42bf'}</figcaption><a href="${file}"><img loading="lazy" alt="${label}，${i?'收尾版':'基线'}" src="${file}"></a></figure>`
        }).join('')+'</article>'
        return `<section id="${key}"><h2>${label}</h2>${pair(1440)}<details><summary>查看 390 像素触屏构图</summary>${pair(390)}</details></section>`
      }).join('')}</main></html>`
    await writeFile(resolve(output,'comparison.html'),html)
    const gallery=await browser.newPage({viewport:{width:1500,height:980}})
    await gallery.goto(pathToFileURL(resolve(output,'comparison.html')).href)
    await gallery.evaluate(async()=>{
      const images=[...document.images]
      for(const img of images) img.loading='eager'
      await Promise.all(images.map(img=>img.decode()))
      for(const img of images){
        const phone=img.src.includes('/390-')
        if(img.naturalWidth!==(phone?780:1440)||img.naturalHeight!==(phone?1688:900))throw Error('Unexpected image dimensions: '+img.src)
      }
    })
    await gallery.addStyleTag({content:`body{padding:12px 20px}body>p,nav,details{display:none}main{grid-template-columns:1fr 1fr;gap:8px 16px}h1{font-size:25px;margin:0}h2{font-size:18px;margin:4px 0}figcaption{font-size:13px;margin:0}article{gap:7px}[hidden]{display:none!important}`})
    const sets=[['home','room','library','direct','map','veins'],['document','research','lens','admin','registry','index']]
    for(const [i,ids] of sets.entries()){
      await gallery.evaluate(ids=>document.querySelectorAll('section').forEach(section=>{section.hidden=!ids.includes(section.id)}),ids)
      await gallery.locator('body').screenshot({path:resolve(output,'contact-'+(i+1)+'.jpg'),quality:92})
    }
    await gallery.close()
  }
} finally {
  await browser.close()
  if(baselineServer) await new Promise(resolve=>baselineServer.close(resolve))
  await app.close()
  await writeFile(join(out,'captures.json'),JSON.stringify(captures,null,2))
}
