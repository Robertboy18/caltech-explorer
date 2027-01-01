// A solo host on a fake clock, player, storage and page.
import { soloHost } from '../src/matchPlay/solo.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { yawFromFace } from '../src/match/court.js'

export function memory() {
  const items = new Map()
  return {
    items,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => items.set(k, String(v)),
    removeItem: (k) => items.delete(k),
  }
}

export function page() {
  const listeners = {}
  return {
    hidden: false,
    listeners,
    addEventListener: (type, fn) => (listeners[type] = fn),
    removeEventListener: (type, fn) => {
      if (listeners[type] === fn) delete listeners[type]
    },
  }
}

export function rig(more = {}) {
  const world = { now: 0, wall: 1_000_000, away: false, placed: [] }
  const player = { x: 0, z: 0, yaw: 0 }
  const storage = memory(), doc = page(), win = page()
  const host = soloHost({
    pose: () => (world.away ? null : { ...player }),
    place: (at) => {
      world.placed.push(at)
      Object.assign(player, at)
    },
    seed: 7, storage, doc, win, clock: () => world.wall, ...more,
  })
  /** Draw a frame this many milliseconds on. */
  const frame = (ms = 1000 / 60) => {
    world.now += ms
    world.wall += ms
    return host.view(world.now)
  }
  const run = (seconds) => {
    let view = frame(0)
    for (let i = 0; i < Math.round(seconds * 60); i++) view = frame()
    return view
  }
  /** Put the player somewhere on the court, facing along [fu, fv]. */
  const stand = (u, v, fu = 1, fv = 0, pitch = 0) => {
    const [x, z] = toWorld(pitch, u, v)
    Object.assign(player, { x, z, yaw: yawFromFace(pitch, fu, fv) })
  }
  return { host, world, player, storage, doc, win, frame, run, stand }
}
