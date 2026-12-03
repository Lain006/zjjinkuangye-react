// Reproduce a drag that reverses, shrinks or is cancelled before pointerup.
const assert = require('node:assert/strict')
const { writeFile } = require('node:fs/promises')
const { chromium, expect } = require('@playwright/test')

const url = new URL(process.env.E2_PREVIEW_URL || 'http://127.0.0.1:5263/reference/agent-e2/')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw Error('Use a local E2 preview')
const results = { url: url.href, viewport: [1440, 900], directions: [] }

async function run() {
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge' })
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(url.href)
    const surface = page.locator('[data-render=live] .plate-surface')
    const pins = surface.locator('.plate-pin')
    await expect(surface).toBeVisible()
    await expect(pins.first()).toHaveCSS('visibility', 'visible')
    const envelope = await pins.evaluateAll(nodes => {
      const bounds = nodes[0].parentElement.getBoundingClientRect()
      const xy = nodes.map(el => ({
        x: bounds.x + parseFloat(el.style.getPropertyValue('--sx')),
        y: bounds.y + parseFloat(el.style.getPropertyValue('--sy')),
      }))
      return {
        l: Math.min(...xy.map(p => p.x)) - 80, r: Math.max(...xy.map(p => p.x)) + 80,
        t: Math.min(...xy.map(p => p.y)) - 65, b: Math.max(...xy.map(p => p.y)) + 65,
      }
    })
    const { l, r, t, b } = envelope
    const box = surface.locator('.plate-brush')
    const drag = async (x, y, endX, endY) => {
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(endX, endY, { steps: 9 })
    }
    for (const [name, x, y, endX, endY] of [
      ['right-down', l, t, r, b], ['left-down', r, t, l, b],
      ['left-up', r, b, l, t], ['right-up', l, b, r, t],
    ]) {
      await drag(x, y, endX, endY)
      await expect(surface.locator('[data-candidate]')).toHaveCount(3)
      await expect(box).toBeVisible()
      await page.mouse.up()
      await expect(pins.locator('b')).toHaveCount(3)
      await expect(surface.locator('[aria-pressed=true]')).toHaveCount(3)
      await expect(box).toBeHidden()
      await page.getByRole('button', { name: '收起测绘批注' }).click()
      results.directions.push(name)
    }
    await drag(l, t, r, b)
    await page.mouse.move(l + 1, t + 1)
    await expect(box).toBeHidden()
    await expect(surface.locator('[data-candidate]')).toHaveCount(0)
    await page.mouse.move(r, b)
    await expect(box).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(box).toBeHidden()
    const captured = await surface.evaluate(el => el.hasPointerCapture(1))
    assert.equal(captured, false)
    await page.mouse.up()
    await expect(surface.locator('[aria-pressed=true]')).toHaveCount(0)
    assert.equal(new URL(page.url()).searchParams.has('points'), false)
    results.cancelled = { shrankBelowThreshold: true, pointerCapturedAfterEscape: captured, selectedAfterRelease: 0 }

    const summit = surface.locator('[data-mark=summit]')
    const yPosition = () => summit.evaluate(el => parseFloat(el.style.getPropertyValue('--sy')))
    const original = await yPosition()
    await page.getByRole('button', { name: '转为俯视' }).click()
    await expect.poll(yPosition).not.toBeCloseTo(original, 0)
    const mid = await yPosition()
    await page.getByRole('button', { name: '返回斜视' }).click()
    await expect.poll(yPosition).toBeCloseTo(original, 0)
    results.reversedCamera = { summitYBefore: original, summitYAtInterruption: mid, summitYOnReturn: await yPosition() }
    results.browser = browser.version()
  } finally { await browser.close() }
}
run().then(async () => {
  const json = JSON.stringify(results, null, 2) + '\n'
  if (process.argv[2]) await writeFile(process.argv[2], json)
  process.stdout.write(json)
}).catch(error => { console.error(error); process.exitCode = 1 })
