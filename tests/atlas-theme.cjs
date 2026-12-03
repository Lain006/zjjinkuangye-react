const assert = require('node:assert/strict')
const { chromium } = require('playwright')

async function checkAtlas(page) {
  const root = page.locator('[data-design=atlas]').first()
  await root.waitFor()
  const actual = await root.evaluate(el=>{
    const style=getComputedStyle(el)
    return Object.fromEntries(['paper','ink','walnut','oxide','rule'].map(k=>[k,style.getPropertyValue('--atlas-'+k).trim()]))
  })
  assert.deepEqual(actual,{paper:'#ede4cd',ink:'#34281f',walnut:'#473124',oxide:'#753e2f',rule:'#8e7253'})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  const darkPanels=await page.evaluate(()=>Array.from(document.querySelectorAll('main,section,article,aside,header,nav,form,[role=dialog],[data-design=atlas]')).filter(el=>{
    const box=el.getBoundingClientRect()
    if(box.width<innerWidth*.6 || box.height<innerHeight*.18 || box.bottom<=0 || box.top>=innerHeight)return false
    const [red,green,blue,alpha=1]=(getComputedStyle(el).backgroundColor.match(/[\d.]+/g)??[]).map(Number)
    return alpha>.8 && green>red*1.12 && green>blue*1.1 && green<145
  }).map(el=>el.tagName+'.'+el.className))
  assert.deepEqual(darkPanels,[])
  // Reject a green interface wash at a visible reading surface, allowing specimen and scene colors.
  for(const selector of ['.lens-app','.ec-manuscript','.atlas-origin-link']){
    for(const surface of await page.locator(selector).all()){
      const color=await surface.evaluate(el=>getComputedStyle(el).backgroundColor)
      const [r,g,b]=color.match(/[\d.]+/g).map(Number)
      assert.ok(!(g>r*1.12 && g>b*1.1 && g<145),selector+' '+color)
    }
  }
}
module.exports={checkAtlas}
if(require.main===module)(async()=>{
  const base=process.argv[2]||'http://127.0.0.1:5284'
  const browser=await chromium.launch({channel:'msedge'})
  try{
    for(const w of [1440,390,320]){
      const page=await browser.newPage({viewport:{width:w,height:900},hasTouch:w<500})
      for(const route of ['/','/documents','/documents/legacy-8','/map','/analytics','/research','/copilot','/registry','/admin','/unknown-atlas-page']){
        await page.goto(base+route)
        await checkAtlas(page)
        console.log(w,route,'OK')
      }
      await page.close()
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
