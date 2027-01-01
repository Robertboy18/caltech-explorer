import { expect, test } from 'vitest'
import { keepPlace, keptPlace } from '../src/app/resume'

const walking = { x: 140.04, z: 40, yaw: 1.2, pitch: .17, alt: 1.77, mode: 0 }
function storage() {
  const items = new Map()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
    items,
  }
}

test('a reload, the back button and a discarded tab pick up where they left off', () => {
  const store = storage()
  keepPlace(walking, store)
  for (const args of [['', 'reload', false], ['', 'back_forward', false], ['', 'navigate', true]])
    expect(keptPlace(...args, store)).toEqual({ ...walking, alt: 1.8 })
})

test('a room is kept too', () => {
  const store = storage()
  keepPlace({ room: '051', entry: 'main', x: 1, z: 2, yaw: 0, pitch: 0 }, store)
  expect(keptPlace('', 'reload', false, store)).toMatchObject({ room: '051', x: 1, z: 2 })
})

test('a fresh visit and an address with a destination are left alone', () => {
  const store = storage()
  keepPlace(walking, store)
  for (const hash of ['#turtles', '#at=1,2,0,0,39,1', '#invite=a.b', '#room=051,main,0,0,0,0'])
    expect(keptPlace(hash, 'reload', false, store)).toBeUndefined()
  expect(keptPlace('', 'navigate', false, store)).toBeUndefined()
})

// A new release reloads the page while it is still loading.
test('a new visit stays new if it is reloaded before it has saved a place', () => {
  const store = storage()
  keepPlace(walking, store)
  keptPlace('', 'navigate', false, store)
  expect(keptPlace('', 'reload', false, store)).toBeUndefined()
})

test('nothing, something malformed and blocked storage all start as usual', () => {
  const store = storage()
  expect(keptPlace('', 'reload', false, store)).toBeUndefined()
  store.setItem('caltech.place', '#at=9999,0,0,0,39,1')
  expect(keptPlace('', 'reload', false, store)).toBeUndefined()
  const refuse = () => { throw Error('blocked') }
  const blocked = { getItem: refuse, setItem: refuse, removeItem: refuse }
  expect(() => keepPlace(walking, blocked)).not.toThrow()
  expect(keptPlace('', 'reload', false, blocked)).toBeUndefined()
})

test('a physical return stays in this tab with the room, never in its public link', async () => {
  const { viewLink } = await import('../src/app/viewPose')
  const store = storage()
  const returnTo = { x: 16.5, z: -287.5, yaw: 1.57, pitch: -0.04 }
  const indoors = { room: '014', entry: 'main', x: 1, z: 2, yaw: 0, pitch: 0 }
  const pose = { ...indoors, returnTo }
  expect(viewLink('', pose)).toEqual(viewLink('', indoors))
  keepPlace(pose, store)
  expect(keptPlace('', 'reload', false, store)).toMatchObject(pose)
  expect(keptPlace('#inside-014', 'reload', false, store)).toBeUndefined()
  keepPlace(indoors, store)
  expect(keptPlace('', 'reload', false, store)).toEqual(indoors)
})

test('discarded tabs forget invalid outdoor data while keeping a valid indoor pose', () => {
  const store = storage()
  const indoors = { room: '014', entry: 'main', x: 1, z: 2, yaw: 0, pitch: 0 }
  for (const x of [NaN, -Infinity, 900, 5000]) {
    keepPlace({...indoors, returnTo: {x,z: 2, yaw: 0, pitch: 0}}, store)
    expect(keptPlace('', 'navigate', true, store)).toEqual(indoors)
  }
})
