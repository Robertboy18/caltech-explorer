// Save one room, as the app builds it, for the light baker.
//
//   node tools/bake/export-room.mjs <app url> <view hash> <out.soup>
//   node tools/bake/export-room.mjs http://127.0.0.1:4620 'room=043,main,0,8.7,0,0.16' 043.soup
//
// Set CHROME_PATH to a Chrome that can use the GPU.
import { writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const [base, hash, out] = process.argv.slice(2)
if (!out) throw Error('usage: export-room.mjs <app url> <view hash> <out.soup>')

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  args: ['--enable-gpu', '--ignore-gpu-blocklist'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' })
  // Bake for the app's fixed afternoon, whatever the clock says here.
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality', 'maximum')
    localStorage.setItem('caltech.start', 'afternoon')
  })
  await page.goto(`${base}/?ultra=bake#${hash}`)
  await page.waitForFunction(() => typeof window.__ultraSoup === 'function', null, { timeout: 180000 })
  await page.waitForTimeout(1500)
  const bytes = Buffer.from(await page.evaluate(() => window.__ultraSoup()), 'base64')
  await writeFile(out, bytes)
  const header = JSON.parse(bytes.subarray(4, 4 + bytes.readUInt32LE(0)).toString())
  process.stdout.write(`${out}: ${header.count / 3} triangles, sun ${header.sun.map((v) => v.toFixed(3))}\n`)
} finally {
  await browser.close()
}
