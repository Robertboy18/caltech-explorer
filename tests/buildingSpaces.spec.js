import { expect, test } from '@playwright/test'

test('visit all spaces with the keyboard and exit each building', async ({page}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#inside-014')
  await expect(page.locator('#loading')).toHaveCount(0, {timeout:90000})
  const button = page.locator('#spacePicker')
  for (const [code,count] of [['014',9],['051',10]]) {
    if (code === '051') await page.evaluate(() => location.hash = 'inside-051')
    await expect(button).toContainText(code === '014' ? 'Bechtel' : 'Red Door')
    for (let i=1;i<=count;i++) {
      if (i === 1) await button.focus()
      else await expect(button).toBeFocused()
      await page.keyboard.press('Enter')
      const items = page.locator('#spaceList button')
      await expect(items).toHaveCount(count)
      await expect(items.nth(i-1)).toBeDisabled()
      await items.nth(i%count).click()
      await expect(page.locator('#spaceList')).toBeHidden()
      await expect(button).toBeVisible()
    }
    await page.locator('#exitGym').click()
    await expect(button).toBeHidden()
  }
  expect(errors).toEqual([])
})

test('touch navigation and links keep the right room on a phone',async ({browser})=>{
  const page=await browser.newPage({viewport:{width:375,height:667},hasTouch:true,isMobile:true})
  try {
    await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
    await page.goto('/#inside-051-8')
    const button=page.locator('#spacePicker')
    await expect(button).toContainText('Frautschi',{timeout:90000})
    for (const [width,height,index] of [[375,667,2],[667,375,9]]) {
      await page.setViewportSize({width,height})
      await button.tap()
      const item=page.locator('#spaceList button').nth(index)
      await expect(item).toBeEnabled()
      await item.tap()
      await expect(button).toContainText(index===2?'Multipurpose':'landing')
      const rect=await button.boundingBox()
      expect(rect.x).toBeGreaterThanOrEqual(0)
      expect(rect.x+rect.width).toBeLessThanOrEqual(width)
    }
    await page.evaluate(()=>location.hash='room=014-5,main,-5.88,2.65,0,0')
    await expect(button).toContainText('4-bedroom')
    await page.keyboard.down('s')
    try { await expect(button).toBeHidden() } finally { await page.keyboard.up('s') }
  } finally { await page.close() }
})

test('the glass shop doors lead back to the same cafe landing', async ({page})=>{
  await page.goto('/#room=051,main,5.45,-20.8,0,0')
  const action = page.locator('#interact')
  await expect(action).toContainText('Enter Caltech Store', {timeout:90000})
  await action.click()
  await expect(page.locator('#spacePicker')).toHaveText('Caltech Store')
  await page.keyboard.down('s')
  try { await expect(action).toContainText('Enter Caltech Store') }
  finally { await page.keyboard.up('s') }
  await expect(page.locator('#spacePicker')).toContainText('Red Door')
})

test('a direct store visit also walks back through the glass doors', async ({page})=>{
  await page.goto('/#inside-051-1')
  await expect(page.locator('#spacePicker')).toHaveText('Caltech Store',{timeout:90000})
  await page.keyboard.down('s')
  try { await expect(page.locator('#spacePicker')).toContainText('Red Door') }
  finally { await page.keyboard.up('s') }
})
