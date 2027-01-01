import { visits, data, ui } from './visitFixture'
import { expect, test, vi } from 'vitest'
import { surveyAccess } from '../src/together/protocol'
import { places } from '../src/map/places'
import { entryVisit } from '../src/interiors/interiors'
import { approaches } from '../src/wayfinding/approaches'
import { keepPlace, keptPlace } from '../src/app/resume'
import { viewLink } from '../src/app/viewPose'
import { dialog } from '../src/app/ui'

// The bronze Guggenheim pair, reached on foot.
const door = { x: 69.5, z: 107.25, yaw: 3.141592, pitch: 0 }
const entrance = (code) => {
  const [x, z] = approaches(visits.find((visit) => visit.code === code))[0].position
  return { x, z, yaw: 0, pitch: 0 }
}

// Like the app, a visit moves the player to the building's directory spot.
function campus(pose) {
  const p = { ...pose }
  const spot = {}
  const visit = vi.fn((item) => {
    const stop = entryVisit(visits, item)
    const [x, z] = stop.walk ?? [stop.x, stop.z]
    Object.assign(spot, { x, z })
    Object.assign(p, spot)
  })
  const rooms = places(p, { stop() {} }, undefined, { ...data, visits }, visit, {})
  return { p, spot, rooms }
}

function walkIn(pose) {
  const visitor = campus(pose)
  visitor.rooms.update({ running: false }, 0, false)
  expect(ui.$('#interact').textContent).toMatch(/^Enter /)
  visitor.rooms.interact()
  expect(visitor.rooms.inside).toBe(true)
  return visitor
}

test('an older Worker returns an East Bridge visitor to the portal and keeps all ways in closed', () => {
  const door={x:-43.75,z:146,yaw:-1.57,pitch:0}
  const {rooms,p}=walkIn(door)
  const view=rooms.reportPose()
  const place=visits.find(v=>v.code==='033E')
  expect(view.room).toBe('033E')
  const saved=rooms.forPlace(place)
  expect(saved).toBeTypeOf('function')
  rooms.setSpaceAccess(true,surveyAccess({librarySpaces:true,extendedVisits:true}))
  expect(rooms.inside).toBe(false)
  expect(p).toMatchObject(door)
  expect(rooms.forPlace(place)).toBeUndefined()
  saved()
  rooms.landmark('033E')
  rooms.restorePose(view)
  expect(rooms.inside).toBe(false)
  expect(p).toMatchObject(door)
  rooms.update({running:false},0,false)
  expect(ui.$('#interact').textContent).not.toContain('Enter')
  rooms.setSpaceAccess(true,surveyAccess({eastBridge:true}))
  rooms.restorePose(view)
  expect(rooms.reportPose().room).toBe('033E')
  rooms.setSpaceAccess(false)
  expect(rooms.inside).toBe(false)
  rooms.setSpaceAccess(true)
  rooms.restorePose(view)
  expect(rooms.reportPose().room).toBe('033E')
})

test('a pending East Bridge search result cannot relocate the player after a survey change', () => {
  const start=entrance('045')
  const {rooms,p,spot}=campus(start)
  const changes=[]
  Object.assign(ui.$('#roomResults'),{
    replaceChildren(){changes.length=0},
    append(node){changes.push(node)},
    get childElementCount(){return changes.length},
  })
  const query=Object.assign(ui.$('#roomSearch'),{value:'033E',focus(){}})
  ui.$('#withPhotos').checked=true
  dialog.open=true
  try {
    rooms.browse()
    expect(changes).toHaveLength(1)
    const stale=changes[0]
    rooms.setSpaceAccess(true,surveyAccess({librarySpaces:true}))
    expect.soft(changes).toHaveLength(0)
    expect(query.value).toBe('033E')
    stale.onclick()
    expect(spot).toEqual({})
    expect(p).toEqual(start)
    expect(rooms.inside).toBe(false)
    rooms.setSpaceAccess(true)
    expect(changes).toHaveLength(1)
    expect(changes[0]).not.toBe(stale)
  } finally {dialog.open=false}
})

test('an older Worker still offers billiards when the dining room is unavailable',()=>{
  const {rooms}=campus(entrance('054'))
  const pose={room:'054-1',entry:'main',x:1.49,z:1.67,yaw:-1.57,pitch:0}
  rooms.restorePose(pose)
  expect(rooms.reportPose()).toMatchObject(pose)
  rooms.setSpaceAccess(true,surveyAccess({librarySpaces:true,extendedVisits:true,techHub:true,castGallery:true}))
  expect(rooms.reportPose().room).toBe('054')
  rooms.restorePose(pose)
  expect(rooms.reportPose().room).toBe('054')
  rooms.setSpaceAccess(true)
  rooms.restorePose(pose)
  expect(rooms.reportPose()).toMatchObject(pose)
})

test('the CAST lobby closes on a legacy server without removing the lecture hall', () => {
  const {rooms}=campus(entrance('046'))
  const pose={room:'046-1',entry:'main',x:3.45,z:-2.9,yaw:1.21,pitch:0}
  rooms.restorePose(pose)
  expect(rooms.reportPose()).toMatchObject(pose)
  rooms.setSpaceAccess(true,surveyAccess({librarySpaces:true,extendedVisits:true,techHub:true}))
  expect(rooms.reportPose().room).toBe('046')
  rooms.restorePose(pose)
  expect(rooms.reportPose().room).toBe('046')
  rooms.setSpaceAccess(true,surveyAccess({librarySpaces:true,extendedVisits:true,techHub:true,castGallery:true}))
  rooms.restorePose(pose)
  expect(rooms.reportPose()).toMatchObject(pose)
})

test('even an earlier extended server cannot put a visitor in the unsurveyed TechHub', () => {
  const {rooms} = campus(entrance('032'))
  const pose = {room:'032-1', entry:'main', x:-4.78, z:1.53, yaw:-1.57, pitch:0}
  rooms.restorePose(pose)
  expect(rooms.reportPose()).toMatchObject(pose)
  rooms.setSpaceAccess(true, surveyAccess({librarySpaces:true,extendedVisits:true}))
  expect(rooms.reportPose().room).toBe('032')
  rooms.restorePose(pose)
  expect(rooms.reportPose().room).toBe('032')
  rooms.update({running:false},0,false)
  expect(ui.$('#interact').textContent).not.toContain('TechHub')
  rooms.setSpaceAccess(true, surveyAccess({librarySpaces:true,extendedVisits:true,techHub:true}))
  rooms.restorePose(pose)
  expect(rooms.reportPose()).toMatchObject(pose)
})

test('a legacy room never restores, retains or walks into the unseen Fleming extension', () => {
  const {rooms} = campus(door)
  const saved = {room:'057', entry:'main', x:4.05, z:13.6, yaw:0, pitch:0}
  rooms.restorePose(saved)
  expect(rooms.reportPose()).toMatchObject(saved)
  rooms.setSpaceAccess(true, surveyAccess({librarySpaces:true}))
  expect(rooms.reportPose().z).toBeLessThan(10.88)
  rooms.restorePose(saved)
  expect(rooms.reportPose().z).toBeLessThan(10.88)
  rooms.restorePose({...saved,z:10.44})
  rooms.walk(0, 2)
  expect(rooms.reportPose().z).toBeLessThanOrEqual(10.88)
  rooms.setSpaceAccess(true, surveyAccess({librarySpaces:true,extendedVisits:true}))
  rooms.walk(0, 2)
  expect(rooms.reportPose().z).toBeGreaterThan(11.6)
})

function reload(view) {
  const items = new Map()
  const storage = {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  }
  keepPlace(view, storage)
  return keptPlace('', 'reload', false, storage)
}

function walkOut({ rooms }) {
  for (let step = 0; step < 100 && rooms.inside; step++) {
    rooms.walk(0, 0.25)
    rooms.update({ running: false }, 0, true)
  }
  expect(rooms.inside).toBe(false)
}

test('a reloaded indoor visit walks out through the door it came in by', () => {
  const first = walkIn(door)
  first.rooms.walk(0, -0.25)
  const saved = first.rooms.tabPose()
  const view = reload(saved)
  expect(view.returnTo).toEqual(saved.returnTo)

  const next = campus({ x: 0, z: 0, yaw: 0, pitch: 0 })
  next.rooms.restorePose(view, false, () => false)
  expect(next.spot).not.toMatchObject({ x: door.x, z: door.z })
  expect(next.rooms.location().code).toBe('045')
  expect(next.rooms.location().here.x).toBeCloseTo(saved.x, 6)
  expect(next.rooms.location().here.z).toBeCloseTo(saved.z, 6)
  // A second reload must not lose the door.
  expect(next.rooms.tabPose().returnTo).toEqual(saved.returnTo)

  walkOut(next)
  expect(next.p).toMatchObject({ x: door.x, z: door.z })
})

test('the return door stays out of reports and room links', () => {
  const { rooms } = walkIn(door)
  const report = rooms.reportPose()
  const tab = rooms.tabPose()
  const { returnTo, ...shared } = tab

  expect(returnTo).toBeDefined()
  expect(report).not.toHaveProperty('returnTo')
  expect(shared).toEqual(report)
  expect(viewLink('https://example.test/', tab)).toBe(viewLink('https://example.test/', report))
})

test('a blocked return door falls back to the directory spot', () => {
  const view = reload(walkIn(door).rooms.tabPose())
  const next = campus({ x: 0, z: 0, yaw: 0, pitch: 0 })
  const blocked = vi.fn(() => true)
  next.rooms.restorePose(view, false, blocked)

  expect(blocked).toHaveBeenCalledWith(door.x, door.z)
  walkOut(next)
  expect(next.p).toMatchObject(next.spot)
})

test('the elevator still responds at the face of each TechHub door', () => {
  for (const z of [-1.65,1.53]) {
    const {rooms} = campus(entrance('032'))
    rooms.restorePose({room:'032-1',x:-4.25,z,yaw:1.57,pitch:0})
    rooms.update({running:false},0,false)
    expect(ui.$('#interact').textContent).toContain('9th floor')
    rooms.interact()
    expect(rooms.location().code).toBe('032')
  }
})

test('both west lifts lead between the same two Caltech Hall stops', () => {
  for (const z of [-1.65,1.53]) {
    const {rooms,p} = campus(entrance('032'))
    rooms.restorePose({room:'032',x:-4.8,z,yaw:0,pitch:0})
    for (const [code,title] of [['032-1','TechHub'],['032','9th floor']]) {
      rooms.update({running:false},0,false)
      expect(ui.$('#interact').textContent).toContain(title)
      rooms.interact()
      expect(rooms.location().code).toBe(code)
      expect(rooms.location().here.z).toBeCloseTo(z)
      expect(rooms.tabPose().room).toBe(code)
      expect(p.yaw).toBeCloseTo(-Math.PI/2)
    }
  }
})

test("another building's return door falls back to the directory spot", () => {
  const { returnTo } = reload(walkIn(entrance('032')).rooms.tabPose())
  expect(returnTo).toBeDefined()
  const view = reload(walkIn(door).rooms.tabPose())
  const next = campus({ x: 0, z: 0, yaw: 0, pitch: 0 })
  next.rooms.restorePose({ ...view, returnTo }, false, () => false)

  expect(next.rooms.location().code).toBe('045')
  walkOut(next)
  expect(next.p).toMatchObject(next.spot)
})

test('a building with its own exit landings keeps no return door', () => {
  const { rooms } = walkIn(entrance('043'))

  expect(rooms.tabPose().returnTo).toBeUndefined()
})

async function roundTrip(door, landing, code) {
  const first = walkIn(door)
  expect(first.rooms.location().code).toBe(code)
  const next = campus({ x: 0, z: 0, yaw: 0, pitch: 0 })
  next.rooms.restorePose(reload(first.rooms.tabPose()), false, () => false)
  next.rooms.leave()
  expect(next.p.x).toBeCloseTo(landing.x, 5)
  expect(next.p.z).toBeCloseTo(landing.z, 5)
}

test.each([-2, -1, 0, 1, 2])('a reload inside Braun remembers door %d', async (bay) => {
  const { gymLanding, gymPoint, gymPitch } = await import('../src/world/braun/braunPlan')
  const [x, z] = gymPoint(bay * gymPitch, 1.85)
  await roundTrip({ x, z, yaw: 0, pitch: 0 }, gymLanding(bay), '003')
})

test.each([1.18, -1.18])(
  'a reload in the Cahill lobby preserves the offset of %f',
  async (offset) => {
    const { cahillLanding } = await import('../src/world/cahill/cahillPlan')
    const landing = cahillLanding(offset)
    await roundTrip(landing, landing, '017')
  },
)
