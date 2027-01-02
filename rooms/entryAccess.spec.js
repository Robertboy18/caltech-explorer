import { expect, test } from './roomTest.js'

// Use the real socket and reconnect flow. Suppress one advertised feature
// to mimic a host with the previous survey and no East Bridge stairwell.
test('an open search, building card and room guide follow changes to the shared survey', async ({page}) => {
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality','low')
    window.joinCount = 0
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        if (!this.url.includes('/_room/')) return
        window.roomSocket = this
        this.addEventListener('message',event=>{
          if (typeof event.data!=='string'||!event.data.startsWith('{')) return
          const msg=JSON.parse(event.data)
          if (msg.type!=='joined') return
          window.joinCount++
          if (window.legacy) {
            delete msg.eastBridge
            Object.defineProperty(event,'data',{value:JSON.stringify(msg)})
          }
        })
      }
    }
  })
  const reconnect=async legacy=>{
    const previous=await page.evaluate((old)=>{
      window.legacy=old
      window.roomSocket.close(4010,'survey change')
      return window.joinCount
    },legacy)
    await expect.poll(()=>page.evaluate(()=>window.joinCount)).toBe(previous+1)
    await expect(page.locator('body')).toHaveClass(/room-joined/)
  }
  await page.goto('/#building-033e')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:90000})
  await page.getByRole('button',{name:'Play together',exact:true}).click()
  await page.getByRole('button',{name:'Create private room',exact:true}).click()
  await expect(page.locator('dialog h2')).toHaveText('Private room')
  await page.getByRole('button',{name:'Close',exact:true}).click()
  const entry=page.locator('#card .enterRoom')
  await expect(entry).toBeVisible()
  await page.keyboard.press('i')
  const search=page.locator('#roomSearch')
  await search.fill('033E')
  const choices=page.locator('#roomResults button')
  await expect(choices).toHaveCount(1)
  await expect(choices).toContainText('East Bridge 201')
  // A stale result must not relocate us or reset existing directions.
  await choices.evaluate(button=>{window.oldEntry=button})
  await reconnect(true)
  await expect(search).toHaveValue('033E')
  await expect(choices).toHaveCount(0)
  await page.evaluate(()=>window.oldEntry.click())
  await expect(search).toBeVisible()
  await expect(entry).toHaveCount(0)
  await reconnect(false)
  await expect(choices).toHaveCount(1)
  await expect(entry).toHaveCount(1)
  await page.keyboard.press('Escape')
  await page.evaluate(()=>{location.hash='reconstruction-033E'})
  const guide=page.locator('#coverage-detail section button')
  await expect(guide).toHaveText('Enter')
  await reconnect(true)
  await expect(guide).toBeDisabled()
  await expect(guide).toContainText('solo')
  await reconnect(false)
  await expect(guide).toBeEnabled()
  await guide.click()
  await expect(page.locator('#roomType')).toContainText('East Bridge 201')
  await reconnect(true)
  await expect(page.locator('body')).not.toHaveClass(/indoors/)
  expect(errors).toEqual([])
})
