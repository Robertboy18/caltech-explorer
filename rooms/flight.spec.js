import { test, expect } from './roomTest.js'

test('flying past a return reaches the other side without a room correction', async ({page,browser}) => {
  const guest=await browser.newPage()
  const button=(p,name)=>p.getByRole('button',{name,exact:true}).click()
  for (const p of [page,guest]) await p.addInitScript(() => {
    localStorage.setItem('caltech.quality','low')
    window.flyLog = { moves:[], corrections:[] }
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async value=>{ window.invite=value },
    }})
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        if (this.url.includes('/_room/')) this.addEventListener('message',event=>{
          if (event.data==='pong') return
          const m=JSON.parse(event.data)
          for (const update of m.type==='moves' ? m.moves : [m])
            if (update.type==='move' && update.pose?.mode===1)
              window.peerPosition=[update.pose.x,update.pose.z,update.pose.y]
          if (m.type==='correct') window.flyLog.corrections.push([m.pose.x,m.pose.z])
        })
      }
      send(data) {
        if (this.url.includes('/_room/') && typeof data==='string' && data.startsWith('{')) {
          const m=JSON.parse(data)
          if (m.type==='move' && m.pose.mode===1) {
            const {x,y,z}=m.pose
            window.flyLog.moves.push([x,z,y,m.via?.length??0,m.jump])
          }
        }
        return super.send(data)
      }
    }
  })
  await page.goto('/#red-door')
  await expect(page.locator('#loading')).toHaveCount(0,{timeout:60000})
  await button(page,'Play together')
  await button(page,'Create private room')
  await button(page,'Copy invitation')
  await guest.goto(await page.evaluate(()=>window.invite))
  await button(guest,'Join room')
  await expect(guest.locator('.room-list')).toContainText('Comet')
  for (const p of [page,guest]) await button(p,'Close')
  await page.bringToFront()
  for (const [name,x,z] of [['Fleming',168.35,104.96],['Bechtel',74.28,-337.55]]) {
    await page.evaluate(({x,z})=>{
      window.flyLog={ moves:[],corrections:[] }
      location.hash='at='+x+','+z+',2.36,0,3,1'
    },{x,z})
    await expect.poll(()=>page.evaluate(()=>window.flyLog.moves.at(-1)?.slice(0,2))).toEqual([x,z])
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(start=>window.flyLog.moves.some(([u])=>u>start+.31),x,{timeout:5000})
    } finally {
      await page.keyboard.up('w')
    }
    // Compare the accepted sample at the other end of the local socket.
    await expect.poll(async()=>{
      const own=await page.evaluate(()=>window.flyLog.moves.at(-1).slice(0,3))
      const observed=await guest.evaluate(()=>window.peerPosition)
      return observed?.every((v,i)=>Math.abs(v-own[i])<.011)
    }).toBe(true)
    const log=await page.evaluate(()=>window.flyLog)
    console.log(name,JSON.stringify(log).slice(0,360))
    expect(log.corrections).toEqual([])
    expect(log.moves.some(([u,v,,,jump])=>!jump && u>x+.31 && v>z+1)).toBe(true)
    if (process.env.SNAPSHOTS)
      await page.screenshot({path:process.env.SNAPSHOTS+'/'+name+'-turn.jpg'})
  }
  await guest.close()
})
