const assert = require('node:assert/strict')
const fs = require('node:fs/promises')
const path = require('node:path')
const { chromium } = require('playwright')
const { checkAtlas } = require('../atlas-theme.cjs')

const base = 'http://127.0.0.1:5284'
const spaces = [
  ['home', '/'], ['library', '/documents'], ['map', '/map'],
  ['veins', '/analytics'], ['research', '/research'],
  ['lens', '/reference/evidence-lens/'],
]

async function run(out) {
  await fs.mkdir(out, { recursive: true })
  const browser = await chromium.launch({ channel: 'msedge' })
  const rows = []
  try {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const page = await browser.newPage({ viewport, hasTouch: viewport.width === 390 })
      await page.route('**/*', route => {
        const {origin} = new URL(route.request().url())
        if (origin === base || origin === 'null') return route.continue()
        return route.abort()
      })
      for (const [space, route] of spaces) {
        const response = await page.goto(base + route)
        assert.equal(response.status(), 200)
        await checkAtlas(page)
        await page.evaluate(() => document.fonts.ready)
        // Let the journal settle on its opening plate before the reference exposure.
        await page.waitForTimeout(2200)
        await page.screenshot({ path: path.join(out, space + '-' + viewport.width + '.png') })
        rows.push({ space, route, viewport, headings: await page.locator('h1,h2').allTextContents() })
      }
      await page.close()
    }
    await fs.writeFile(path.join(out, 'frozen.json'), JSON.stringify(rows, null, 2))
    console.log(rows.length + ' frozen route/viewport observations passed')
  } finally { await browser.close() }
}
if (!process.argv[2]) throw Error('Supply a local evidence directory.')
run(path.resolve(process.argv[2])).catch(err => { console.error(err); process.exitCode = 1 })
