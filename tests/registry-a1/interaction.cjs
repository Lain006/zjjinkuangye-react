const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium, expect } = require('@playwright/test')
const { AxeBuilder } = require('@axe-core/playwright')
const { checkAtlas } = require('../atlas-theme.cjs')

const base = 'http://127.0.0.1:5290'
const url = base + '/reference/field-registry/'
const out = process.argv[2]
if (!out) throw Error('Supply a local evidence directory.')
const reports = []
async function observe(page, name, axe = false) {
  await checkAtlas(page)
  if (name.endsWith('unverified') || name.endsWith('release') || name.endsWith('permission')) {
    const title = page.locator('#rg-read-title')
    const exposed = await title.evaluate(el => {
      const box = el.getBoundingClientRect()
      const x = Math.min(innerWidth - 1, Math.max(1, box.left + box.width / 2))
      const y = box.top + Math.min(12, box.height / 2)
      return y >= 0 && y < innerHeight && el.contains(document.elementFromPoint(x, y))
    })
    assert.equal(exposed, true, 'The active record title must be exposed in the first viewport: ' + name)
  }
  if (axe) {
    const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
    reports.push({name, violations:violations.map(v => ({rule:v.id, elements:v.nodes.map(n => n.target)}))})
  }
  await page.screenshot({path:path.join(out,name+'.png')})
}

// Recording uses real local reads. The one failed write is explicitly injected, then removed.
async function walkthrough(browser, width, height) {
  const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<500,hasTouch:width<500,
    recordVideo:{dir:path.join(out,'.capture'),size:{width,height}}})
  const page = await context.newPage()
  const errors = [], external = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).origin !== base) external.push(request.url())
  })
  const click = locator => width<500 ? locator.tap() : locator.click()
  const marker = name => width+'-'+name
  const settle = ms => page.waitForTimeout(ms)
  const sheet = page.getByTestId('registry-sheet')
  const close = () => click(page.getByTestId('registry-close'))
  try {
    const loaded = page.waitForResponse(r => r.url().endsWith('/dossiers') && r.ok())
    await page.goto(url)
    const {records,exercise: initial} = await (await loaded).json()
    assert.equal(records.length,6)
    assert.equal(records.filter(r => r.aiState==='pending').length,4)
    await expect(page.getByTestId('registry-test')).toBeEnabled()
    await page.evaluate(() => document.fonts.ready)
    await settle(650)
    await observe(page,marker('sleeves'),true)
    if (width>500) {
      await page.getByTestId('folder-tab').first().hover()
      await settle(700)
      await page.screenshot({path:path.join(out,'1440-hover.png')})
    }
    await click(page.getByTestId('folder-tab').first())
    await expect(sheet).toContainText('原件日期未确认')
    await expect(sheet).toContainText('待核验草稿')
    await settle(850)
    await observe(page,marker('unverified'),true)
    await click(sheet.getByRole('button',{name:'下一件'}))
    await expect(sheet).toContainText('418')
    await expect(sheet).toContainText('2024-08-05')
    await settle(750)
    await observe(page,marker('release'))
    await click(sheet.getByRole('button',{name:'展开编目附签'}))
    await settle(550)
    await click(sheet.getByRole('button',{name:'下一件'}))
    await expect(sheet).toContainText('授权待确认')
    const picker = sheet.getByRole('combobox')
    assert.equal(await picker.locator('option').count(),4)
    const pending = records.filter(r => r.aiState === 'pending')
    await click(sheet.getByRole('button',{name:'下一件'}))
    await expect(page.locator('.rg-table')).toHaveAttribute('data-turn','leaf')
    await settle(620)
    await picker.selectOption(pending.at(-1).id)
    await expect(sheet).toContainText(pending.at(-1).title)
    await settle(650)
    await observe(page,marker('permission'))
    await close()
    await expect(sheet).toHaveCount(0)
    await settle(750)
    await click(page.getByTestId('registry-index'))
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('searchbox').fill('esdm-press-418')
    await expect(dialog.locator('.rg-index-list button')).toHaveCount(1)
    await settle(500)
    await click(dialog.locator('.rg-index-list button'))
    await expect(sheet).toContainText('418')
    await page.reload()
    await expect(sheet).toContainText('418')
    await close()
    await click(page.getByTestId('registry-test'))
    const exercise = page.getByTestId('registry-exercise')
    const stamp = page.getByTestId('registry-stamp')
    if (initial.state === 'archived') {
      await click(exercise.getByRole('button',{name:'取回试卷'}))
      await expect(stamp).toHaveAttribute('data-archived','false')
    }
    const note = page.getByLabel('编目备注')
    await note.fill('A1 验收试卷 · '+width)
    await click(exercise.getByRole('button',{name:'保存备注'}))
    await expect(exercise.getByRole('status')).toContainText('已保存')
    await note.fill(initial.note)
    await click(exercise.getByRole('button',{name:'保存备注'}))
    await expect(exercise.getByRole('status')).toContainText('已保存')
    const archive = exercise.getByRole('button',{name:'归档试卷',exact:true})
    await page.route('**/api/registry-a1/exercise',route=>route.fulfill({status:503,json:{error:'验收故障注入'}}),{times:1})
    await click(archive)
    await expect(exercise.getByRole('alert')).toBeVisible()
    await expect(stamp).toHaveAttribute('data-stamped','false')
    await settle(700)
    await observe(page,marker('write-error'))
    await click(exercise.getByRole('button',{name:'重读试卷'}))
    await expect(exercise.getByRole('status')).toContainText('已重读')
    await click(archive)
    await expect(stamp).toHaveAttribute('data-stamped','true')
    await settle(800)
    await observe(page,marker('receipt'),true)
    await click(exercise.getByRole('button',{name:'取回试卷'}))
    await expect(stamp).toHaveAttribute('data-archived','false')
    if (initial.state === 'archived') {
      await click(archive)
      await expect(stamp).toHaveAttribute('data-archived','true')
    }
    await close()
    await settle(700)
    assert.deepEqual(external,[])
    assert.deepEqual(errors,[])
    reports.push({width,height,records:records.length,pending:pending.length,externalRequests:external.length,pageErrors:errors})
  } finally {
    const video = page.video()
    await context.close()
    await video.saveAs(path.join(out,width+'-registry.webm'))
    await video.delete()
  }
}

async function keyboard(browser) {
  const context = await browser.newContext({viewport:{width:320,height:720},reducedMotion:'reduce'})
  const page = await context.newPage()
  try {
    await page.goto(url)
    const opener = page.getByTestId('folder-tab').first()
    await expect(page.getByTestId('registry-test')).toBeEnabled()
    await opener.focus()
    await page.keyboard.press('Enter')
    const sheet = page.getByTestId('registry-sheet')
    await expect(sheet).toContainText('原件待核')
    await page.keyboard.press('ArrowRight')
    await expect(sheet).toContainText('418')
    await page.keyboard.press('Escape')
    await expect(sheet).toHaveCount(0)
    await page.getByTestId('registry-index').click()
    await page.getByRole('searchbox').fill('无对应卷宗9281')
    await expect(page.getByRole('dialog')).toContainText('没有符合')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.goBack()
    await expect(sheet).toContainText('418')
    await observe(page,'320-keyboard',true)
    await page.route('**/api/registry-a1/dossiers',r => r.fulfill({status:503,json:{error:'验收故障注入'}}),{times:1})
    await page.reload()
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('button',{name:'重新读取'}).click()
    await expect(sheet).toContainText('418')
  } finally { await context.close() }
}

async function interrupt(browser) {
  const page = await browser.newPage({viewport:{width:1440,height:900}})
  try {
    await page.goto(url)
    await expect(page.getByTestId('registry-test')).toBeEnabled()
    const cover = page.locator('.rg-cover').first()
    await page.getByTestId('folder-tab').first().click()
    await expect(page.locator('.rg-table')).toHaveAttribute('data-turn','open')
    const moving = await cover.evaluate(el => el.getAnimations().some(a => a.playState === 'running'))
    assert.ok(moving,'Keyboard interruption must start during a live cover transition')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByTestId('registry-sheet')).toContainText('418')
    await expect(page.locator('.rg-table')).toHaveAttribute('data-turn','direct')
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('registry-sheet')).toHaveCount(0)
    await page.getByTestId('registry-index').click()
    await page.getByRole('searchbox').fill('esdm-press-418')
    await page.locator('.rg-index-list button').click()
    await expect(page.getByTestId('registry-sheet')).toContainText('418')
    await page.getByRole('button',{name:'下一件'}).click()
    await expect(page.locator('.rg-table')).toHaveAttribute('data-turn','folder')
    await expect(page.getByTestId('registry-sheet')).toContainText('授权待确认')
    reports.push({coverInterrupted:moving, keyboardTurn:'direct',crossFolder:'folder'})
  } finally { await page.close() }
}
;(async()=>{
  await fs.mkdir(out,{recursive:true})
  const browser=await chromium.launch({channel:'chrome'})
  try {
    await walkthrough(browser,1440,900)
    await walkthrough(browser,390,844)
    await keyboard(browser)
    await interrupt(browser)
    const hits=reports.filter(row=>row.violations?.length)
    assert.equal(hits.length,0,JSON.stringify(hits))
    console.log('Desktop, touch, keyboard, data failure, write confirmation and theme checks passed.')
  } finally {
    await fs.writeFile(path.join(out,'checks.json'),JSON.stringify(reports,null,2))
    await browser.close()
  }
})().catch(error=>{console.error(error); process.exitCode=1})
