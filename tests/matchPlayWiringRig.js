// matchPlay on a fake clock, player and screen modules, for its wiring tests.
import { PerspectiveCamera, Scene } from 'three'
import { matchPlay } from '../src/matchPlay/index.js'
import { court, yawFromFace } from '../src/match/court.js'
import { toWorld } from '../src/gameplay/soccer.js'
import { memory, page } from './matchPlayRig.js'

export const field = court(0, 3)

/** Screen modules that record what they are told. */
function fakes(log) {
  const noted = (name, more = {}) => new Proxy(more, {
    get: (own, key) => (key in own ? own[key] : (...args) => void log.push([name + '.' + key, ...args])),
  })
  const bag = { charge: null, yaw: null, actions: null, hands: null, offered: null, opened: null }
  return {
    bag,
    parts: {
      view: () => noted('view'),
      figures: () => noted('figures'),
      camera: () => noted('camera', { yaw: () => bag.yaw }),
      hud: (root, actions) => {
        bag.actions = actions
        return noted('hud')
      },
      setup: () => noted('setup', {
        isOpen: false,
        open: (choice, on) => (bag.opened = { choice, on }),
        offerResume: (saved, on) => (bag.offered = { saved, on }),
        key: () => false,
      }),
      controls: (hands) => {
        bag.hands = hands
        return noted('controls', { charge: () => bag.charge })
      },
      sound: () => noted('sound', { muted: false }),
    },
  }
}

export function game({ storage = memory(), settings = memory(), parts, ...more } = {}) {
  const log = []
  const made = fakes(log)
  const world = { now: 1000, wall: 5_000_000, mode: 0, sprint: false, visits: [], notices: [], suspended: [] }
  const p = { x: 0, z: 0, yaw: 0, pitch: 0 }
  const stand = (u, v, fu = 1, fv = 0) => {
    const [x, z] = toWorld(0, u, v)
    Object.assign(p, { x, z, yaw: yawFromFace(0, fu, fv) })
  }
  stand(-field.halfLength - 3, 0)
  const keys = {}
  const match = matchPlay({
    scene: new Scene(), ground: () => 0, cam: new PerspectiveCamera(), p, keys,
    stickSprint: () => world.sprint, room: () => undefined,
    visit: (at) => {
      world.visits.push(at)
      world.mode = 0
      Object.assign(p, { x: at.x, z: at.z, yaw: at.yaw })
    },
    soccer: { suspend: (pitch) => world.suspended.push(pitch) },
    modeIs: (mode) => world.mode === mode,
    notice: (text) => world.notices.push(text),
    ...more,
  }, {
    ...made.parts, storage, settings, doc: page(), win: page(), clock: () => world.wall, ...parts,
  })
  const frame = (active = true, ms = 1000 / 60) => {
    world.now += ms
    world.wall += ms
    return match.tick(world.now, ms / 1000, active)
  }
  const run = (seconds, active = true) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) frame(active)
  }
  const press = (code, more = {}) => {
    const event = { code, repeat: false, prevented: false, preventDefault() { this.prevented = true }, ...more }
    return [match.key(event), event]
  }
  const start = (choice = {}) => {
    match.setup()
    made.bag.opened.on.start({ ...made.bag.opened.choice, ...choice })
    frame()
  }
  const said = (name) => log.filter(([n]) => n === name)
  const last = (name) => said(name).at(-1)
  return { match, world, p, keys, stand, frame, run, press, start, said, last, bag: made.bag, storage, settings }
}
