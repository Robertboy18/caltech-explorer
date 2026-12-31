import { test, expect } from './roomTest.js'

const button = (page, name) => page.getByRole('button', { name, exact:true }).click()
const go = (page, hash) => page.evaluate(h => { location.hash = h }, hash)

// Watch the other visitor's public pose and the contested seat. Never
// include the invitation or the full socket payload in test output.
async function watch(page) {
  await page.addInitScript(() => {
    localStorage.setItem('caltech.quality','low')
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async value => { window.testInvite = value } },
    })
    window.actions=[]
    window.WebSocket = class extends WebSocket {
      send(data) {
        if (typeof data==='string' && data.startsWith('{')) {
          const m=JSON.parse(data)
          if (m.type==='object' && m.action==='sit') {
            // Preserve the exact millimetre claim as well as the centimetre
            // position sent to peers. toFixed and packPose differ at .835.
            window.requestedSeat=[m.x,m.z]
            window.actions.push(['sit',Math.round(m.x*100)/100,Math.round(m.z*100)/100])
          }
        }
        super.send(data)
      }
      constructor(...args) {
        super(...args)
        if (!this.url.includes('/_room/')) return
        let me
        this.addEventListener('message', ({data}) => {
          if (data==='pong') return
          const m=JSON.parse(data)
          if (m.type==='notice') window.actions.push(['notice',m.text==='That seat is unavailable.'])
          if (m.type==='joined') me=m.id
          const seats=m.world?.objects?.seats ?? m.changes?.objects?.seats
          if (seats) window.chairs=Object.keys(seats).length
          const list=m.type==='move' ? [m] : m.moves || m.players || []
          for(const player of list)
            if(player.id!==me && player.pose) window.companion=player.pose
        })
      }
    }
  })
}

const visitor = page => page.evaluate(()=>window.companion)
const claims = page => page.evaluate(()=>window.chairs)

test('classroom, bleacher and house seats agree on height, ownership and return', async ({browser,page:a}) => {
  const b=await browser.newPage()
  const errors=[]
  try {
    for (const page of [a,b]) {
      page.on('pageerror', error=>errors.push(error.message))
      await watch(page)
    }
    await a.goto('/#inside-032')
    await expect(a.locator('#loading')).toHaveCount(0,{timeout:60000})
    await button(a,'Play together')
    await button(a,'Create private room')
    await button(a,'Copy invitation')
    await b.goto(await a.evaluate(()=>window.testInvite))
    await expect(b.locator('#loading')).toHaveCount(0,{timeout:60000})
    await button(b,'Join room')
    await expect(a.locator('#together')).toHaveAttribute('data-count','2')
    for(const page of [a,b]) await button(page,'Close')
    const first=a.locator('#interact'), second=b.locator('#interact')
    for(const [room,x,z,y,seatX,seatZ,seatY,otherX,otherZ] of [
      ['003',13.84,16.67,1.58,13.81,17.24,1.79,13.74,16.54],
      ['032',.95,4.43,0,.95,5.09,.46,.74,4.41],
      ['046-1',3.35,1.64,0,3.35,.84,.46,3.42,1.61],
      ['057',.08,1.15,0,-.67,1.15,.42,.16,1.07],
      ['054',2.34,-.96,0,1.62,-.96,.46,2.45,-.82],
      ['054-1',1.48,1.67,0,.84,1.67,.45,1.58,1.76],
      ['099',4.46,-13.90,0,4.46,-14.65,.42,4.59,-13.91],
    ]) {
      const visit=(x,z)=>'room='+room+',main,'+x+','+z+',-1.57,-0.1'
      await go(a,visit(x,z))
      const standing={room,x,z,y,sitting:false}
      await expect.poll(()=>visitor(b)).toMatchObject(standing)
      await expect(first).toHaveText('Sit down')
      await first.click()
      await expect(first).toHaveText('Stand up')
      const seated={room,x:seatX,z:seatZ,y:seatY,sitting:true}
      await expect.poll(()=>visitor(b)).toMatchObject(seated)
      await expect.poll(()=>claims(b)).toBe(1)
      await go(b,visit(otherX,otherZ))
      await expect.poll(()=>visitor(a)).toMatchObject({room,x:otherX,z:otherZ,y})
      await expect(second).toHaveText('Sit down')
      await second.click()
      await expect.poll(()=>b.evaluate(()=>window.actions)).toEqual([['sit',seatX,seatZ],['notice',true]])
      if (room==='046-1') expect(await b.evaluate(()=>window.requestedSeat)).toEqual([3.354,.835])
      await expect(b.locator('#room-flash')).toHaveText('That seat is unavailable.')
      await b.evaluate(()=>{window.actions=[]})
      await expect(first).toHaveText('Stand up')
      expect(await visitor(b)).toMatchObject(seated)
      await go(b,'red-door')
      await expect.poll(()=>visitor(a)).toMatchObject({room:''})
      await first.click()
      await expect.poll(()=>visitor(b)).toMatchObject(standing)
      await expect.poll(()=>claims(b)).toBe(0)
      await expect(first).toHaveText('Sit down')
    }
    // The open jambs are narrower than the movement margin. Labels may
    // pass through glass or air, and must stop on the adjacent partition.
    const label = a.locator('.visitor-name')
    for (const [x, z, visible, tx = x, tz = -12.65] of [
      [3.6, -4.86, true],
      [2.8, -8.18, false],
      [4.38, -4.86, true],
      [1, -7, true, 5.5, -9.5],
    ]) {
      const yaw = Math.atan2(tx - x, z - tz)
      await go(a, `room=099,main,${x},${z},${yaw},0`)
      await expect.poll(() => visitor(b)).toMatchObject({room:'099', x, z})
      await go(b, `room=099,main,${tx},${tz},3.14,0`)
      await expect.poll(() => visitor(a)).toMatchObject({room:'099', x:tx, z:tz})
      if (visible) await expect(label).toBeVisible()
      else await expect(label).toBeHidden()
    }
    expect(errors).toEqual([])
  } finally {
    await b.close()
  }
})
