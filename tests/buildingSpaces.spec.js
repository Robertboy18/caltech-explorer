import { expect, test } from '@playwright/test'

test('visit all spaces with the keyboard and exit each building', async ({page}) => {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.addInitScript(() => localStorage.setItem('caltech.quality', 'low'))
  await page.goto('/#inside-014')
  await expect(page.locator('#loading')).toHaveCount(0, {timeout:90000})
  const button = page.locator('#spacePicker')
  for (const [code,count,title] of [['014',9,'Bechtel'],['032',2,'9th floor'],['040',3,'Dabney Hall'],['046',2,'lecture hall'],['051',10,'Red Door'],['054',2,'billiards'],['099',2,'Avery dining room']]) {
    if (code !== '014') await page.evaluate(code => location.hash = 'inside-'+code,code)
    await expect(button).toContainText(title)
    const name=(await page.locator('.exitName').textContent()).replace(/^\s*·\s*/, '')
    expect(name).toMatch(/\p{L}/u)
    expect(name).not.toContain('undefined')
    await expect(button).toHaveAttribute('title','Explore rooms in '+name)
    for (let i=1;i<=count;i++) {
      if (i === 1) await button.focus()
      else await expect(button).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.locator('dialog h2')).toHaveText(name)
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

test('the CAST exhibit is a separate visit with usable stools and a return by the stair', async ({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/#inside-046')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:90000})
  const picker=page.locator('#spacePicker'), act=page.locator('#interact')
  await expect(picker).toContainText('lecture hall')
  await expect(picker).toHaveAttribute('title', /K[aá]rm[aá]n Laboratory/)
  await picker.click()
  await expect(page.locator('dialog h2')).toHaveText(/K[aá]rm[aá]n Laboratory/)
  await page.locator('#spaceList button').filter({hasText:'Aerodrome'}).click()
  await expect(picker).toContainText('Aerodrome')
  await page.evaluate(()=>location.hash='room=046-1,main,3.35,1.64,0,0')
  await expect(act).toHaveText('Sit down')
  await act.click()
  await expect(act).toHaveText('Stand up')
  await act.click()
  await expect(act).toHaveText('Sit down')
  await page.evaluate(()=>location.hash='room=046-1,main,-3.68,4.16,-1.57,0')
  await expect(act).not.toHaveText('Sit down')
  await page.keyboard.down('w')
  try { await expect(picker).toHaveCount(0) }
  finally { await page.keyboard.up('w') }
  expect(errors).toEqual([])
})

test('dinner at Lloyd opens from the billiards picker and keeps the table aisle clear',async ({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto('/#inside-054')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:90000})
  const picker=page.locator('#spacePicker'),act=page.locator('#interact')
  await expect(picker).toContainText('billiards')
  await picker.click()
  await page.locator('#spaceList button').filter({hasText:'Lloyd dining hall'}).click()
  await expect(picker).toHaveText('Lloyd dining hall')
  await page.evaluate(()=>location.hash='room=054-1,main,1.48,1.67,-1.57,0')
  await expect(act).toHaveText('Sit down')
  await act.click()
  await expect(act).toHaveText('Stand up')
  await act.click()
  await expect(act).toHaveText('Sit down')
  await picker.click()
  await page.locator('#spaceList button').filter({hasText:'billiards'}).click()
  await expect(picker).toContainText('billiards')
  expect(errors).toEqual([])
})

test('Avery Library opens from the courtyard and returns to its own doorway', async ({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const act=page.locator('#interact'), picker=page.locator('#spacePicker')
  await page.goto('/#at=167.12,-289.46,1.57,0,0,0,first')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:90000})
  await expect(act).toHaveText('Enter Avery House Library')
  await act.click()
  await expect(picker).toHaveText('Avery House Library')
  await expect(picker).toHaveAttribute('title',/Avery House/)
  await picker.click()
  await page.locator('#spaceList button').filter({hasText:'Avery dining room'}).click()
  await expect(picker).toHaveText('Avery dining room')
  await picker.click()
  await page.locator('#spaceList button').filter({hasText:'Avery House Library'}).click()
  await page.locator('#exitGym').click()
  await expect(act).toHaveText('Enter Avery House Library')
  await page.evaluate(()=>location.hash='inside-099-1')
  await expect(picker).toHaveText('Avery House Library')
  await page.keyboard.down('s')
  try { await expect(picker).toHaveCount(0) }
  finally { await page.keyboard.up('s') }
  expect(errors).toEqual([])
})

test('Caltech Hall connects the Lookout and TechHub and opens onto both arcades', async ({page}) => {
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  const picker = page.locator('#spacePicker'), act = page.locator('#interact')
  await page.goto('/#inside-032')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:90000})
  await expect(act).toContainText('TechHub')
  await act.click()
  await expect(picker).toHaveText('TechHub · First floor')
  await expect(act).toContainText('9th floor')
  await act.click()
  await expect(picker).toHaveText('Caltech Hall · 9th floor')
  for (const side of [-1,1]) {
    await page.evaluate(side=>location.hash='room=032-1,main,-7.75,'+(5.46*side)+',0,0',side)
    await expect(picker).toHaveText('TechHub · First floor')
    const key = side === 1 ? 's' : 'w'
    await page.keyboard.down(key)
    try { await expect(picker).toHaveCount(0) }
    finally { await page.keyboard.up(key) }
    await expect(act).toContainText('Enter Caltech Hall')
  }
  expect(errors).toEqual([])
})

test('the library north entrance and southwest stair preserve the outdoor return', async ({page})=>{
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const act=page.locator('#interact'), picker=page.locator('#spacePicker')
  await page.goto('/#at=-10.85,15.84,3.14,0,0,0,first')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:90000})
  await expect(act).toContainText('Enter Dabney Library')
  await act.click()
  await expect(picker).toContainText('Reading room')
  await expect(picker).toHaveAttribute('title',/Dabney Hall/)
  for(const label of ['Basement stacks','east wing','Reading room']) {
    await picker.click()
    await page.locator('#spaceList button').filter({hasText:label}).click()
    await expect(picker).toContainText(label)
  }
  await page.locator('#exitGym').click()
  await expect(act).toContainText('Enter Dabney Library')
  await page.evaluate(()=>location.hash='room=040-1,main,-5.79,3.72,3.13,0')
  await expect(act).toContainText('Basement stacks')
  await act.click()
  await expect(picker).toContainText('Basement stacks')
  await expect(act).toContainText('Reading room')
  await act.click()
  await expect(picker).toContainText('Reading room')
  await expect(act).toContainText('Basement stacks')
  await page.locator('#exitGym').click()
  await expect(picker).toBeHidden()
  expect(errors).toEqual([])
})

test('crossing the far edge of the Dabney basement stair leads upstairs',async ({page})=>{
  await page.goto('/#room=040-2,main,-6.43,3.3,1.57,0')
  const picker=page.locator('#spacePicker')
  await expect(picker).toContainText('Basement stacks',{timeout:90000})
  await page.keyboard.down('w')
  try {
    await expect(picker).toHaveText('Dabney Library · Reading room')
    await expect(picker).toBeVisible()
  } finally {await page.keyboard.up('w')}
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
    await page.evaluate(()=>location.hash='room=040-1,main,-5.88,3.72,3.14,0')
    await expect(button).toContainText('Reading room')
    const climb=page.locator('#interact')
    await expect(climb).toContainText('Basement stacks')
    await climb.tap()
    await expect(button).toContainText('Basement stacks')
    await page.setViewportSize({width:375,height:667})
    await expect(climb).toContainText('Reading room')
    await climb.tap()
    await expect(button).toContainText('Reading room')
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
