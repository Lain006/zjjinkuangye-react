const { chromium } = require('playwright')
const { mkdir, writeFile } = require('node:fs/promises')
const path = require('node:path')
const out=process.argv[2]
if(!out) throw Error('Specify the local evidence directory')
const spaces=[['journal','/'],['library','/documents'],['map','/map'],['vein','/analytics'],['research','/research']]
;(async()=>{
 await mkdir(out,{recursive:true})
 const browser=await chromium.launch({channel:'msedge'})
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1})
  const manifest=[]
  for(const [name,route] of spaces){
   const res=await page.goto('http://127.0.0.1:3051'+route)
   await page.locator('[data-design=atlas]').first().waitFor()
   await page.evaluate(()=>document.fonts.ready)
   await page.waitForTimeout(1900)
   const readings=await page.evaluate(()=>{
    const root=document.querySelector('[data-design=atlas]'),s=getComputedStyle(root)
    const tokens=Object.fromEntries(['--atlas-paper','--atlas-sheet','--atlas-ink','--atlas-walnut','--atlas-oxide','--atlas-rule'].map(k=>[k,s.getPropertyValue(k).trim()]))
    return {heading:[...document.querySelectorAll('h1,h2')].map(h=>h.textContent.trim()).filter(Boolean).slice(0,4),tokens,background:s.backgroundColor,color:s.color,root:root.className}
   })
   await page.screenshot({path:path.join(out,name+'.png')});manifest.push({name,route,status:res.status(),...readings})
  }
  await writeFile(path.join(out,'five-spaces.json'),JSON.stringify(manifest,null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
