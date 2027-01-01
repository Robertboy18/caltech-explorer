import { describe, expect, test } from 'vitest'
import { Scene } from 'three'
import { soccerPlay } from '../src/gameplay/soccerPlay'
import {
  contact, kickTop, kickVelocity, newMatch, passSpeed, passVelocity, toPitch, toWorld,
} from '../src/gameplay/soccer'
import { validCommand } from '../src/together/protocol'
import { pitches } from '../src/world/athletics/pitches'

const [x, z] = toWorld(0, 0, 0)
const speed = (move) => Math.hypot(move.vx, move.vz)

describe('kick strength', () => {
  test('a tap is exactly the kick there was before', () => {
    expect(kickVelocity(0.3, 0.1, false)).toEqual(
      { vx: Math.sin(0.3) * 14, vz: -Math.cos(0.3) * 14, vy: 2.5 + 0.1 * 8 })
    expect(speed(kickVelocity(1, 0, true))).toBeCloseTo(19)
    expect(kickVelocity(1, 0, true, 0)).toEqual(kickVelocity(1, 0, true))
  })

  test('charging rises to the top speed and never past it', () => {
    for (const sprint of [false, true]) {
      const half = speed(kickVelocity(0, 0, sprint, 0.5))
      expect(half).toBeGreaterThan(speed(kickVelocity(0, 0, sprint)))
      expect(half).toBeLessThan(kickTop)
      expect(speed(kickVelocity(0, 0, sprint, 1))).toBeCloseTo(kickTop)
      expect(speed(kickVelocity(0, 0, sprint, 7))).toBeCloseTo(kickTop)
    }
    expect(kickTop).toBe(25)
  })

  test('a pass stays on the ground', () => {
    const move = passVelocity(Math.PI / 2)
    expect(speed(move)).toBeCloseTo(passSpeed)
    expect(move.vx).toBeCloseTo(9)
    expect(move.vy).toBe(0)
  })

  test('the hardest kick and a pass are commands the room accepts, at any heading', () => {
    for (let yaw = -7; yaw < 7; yaw += 0.01)
      for (const move of [kickVelocity(yaw, 1.45, true, 1), passVelocity(yaw)])
        expect(validCommand({ type: 'ball', pitch: 0, ...move })).toBe(true)
  })
})

describe('dribbling', () => {
  const ball = () => ({ ...newMatch()[0] })
  const behind = { x, z: z + 0.4 }

  test('a walker keeps the ball a little ahead', () => {
    const move = contact(ball(), behind, { x: 0, z: -5 })
    expect(move.vz).toBeCloseTo(-(5 * 1.1 + 0.5))
    expect(move.vx).toBeCloseTo(0)
    // A touch off to one side sends it back toward the runner's line.
    expect(contact(ball(), { x: x - 0.2, z: z + 0.4 }, { x: 0, z: -5 }).vx).toBeCloseTo(-0.3)
  })

  test('a ball touched while standing still is nudged clear', () => {
    expect(contact(ball(), behind, { x: 0, z: 0 }).vz).toBeCloseTo(-1.2)
  })

  test('at a walk and at a sprint the ball stays close', () => {
    for (const [pace, most] of [[5, 1.6], [10, 3.2]]) {
      const scene = new Scene()
      const play = soccerPlay(scene, () => 0, { show() {} }, () => undefined)
      const spot = toWorld(0, 0, 0)
      // Run from the ball toward one end, along the pitch.
      const a = pitches[0][2]
      const dir = { x: Math.cos(a), z: Math.sin(a) }
      let far = 0
      for (let i = 0; i < 300; i++) {
        const gone = -1 + (pace * i) / 60
        const p = { x: spot[0] + dir.x * gone, z: spot[1] + dir.z * gone }
        play.tick(1000 + (i * 1000) / 60, p, { x: dir.x * pace, z: dir.z * pace }, 1 / 60, true)
        const at = scene.getObjectByName('soccer ball 0').position
        // Once the first touch off the spot has been run down.
        if (i > 150) far = Math.max(far, Math.hypot(at.x - p.x, at.z - p.z))
      }
      expect(far).toBeGreaterThan(0.3)
      expect(far).toBeLessThan(most)
    }
  })
})

// Standing just south of the North Field ball, facing north.
const beside = (gap = 0.9, yaw = 0) => ({ x, z: z + gap, yaw, pitch: 0 })
function game(room = () => undefined) {
  const shown = { score: null, goal: null }
  const kicked = []
  const scene = new Scene()
  const play = soccerPlay(scene, () => 0, {
    show: (text) => (shown.score = text),
    goal: (text) => (shown.goal = text),
  }, room, (move) => kicked.push(move))
  let time = 1000
  const run = (seconds, player = beside(), active = true) => {
    for (const end = time + seconds * 1000; time < end; time += 1000 / 60)
      play.tick(time, player, { x: 0, z: 0 }, 1 / 60, active)
  }
  const at = (i = 0) => scene.getObjectByName('soccer ball ' + i).position
  return { play, shown, kicked, run, at, scene }
}
const north = (move = kickVelocity(0, 0, false)) => () => move

describe('kicking', () => {
  test('a kick with the ball in reach goes at once and is reported', () => {
    const { play, kicked, run, at } = game()
    run(0.05)
    expect(play.kick(beside(), north())).toBe(true)
    expect(kicked).toEqual([kickVelocity(0, 0, false)])
    run(1)
    expect(at().z).toBeLessThan(z - 6)
  })

  test('the Kick the ball offer is reported too', () => {
    const { play, kicked, run } = game()
    run(0.05)
    play.offer(beside())[1]()
    expect(kicked).toHaveLength(1)
  })

  test('nearest reports how far the closest ball is', () => {
    const { play, run } = game()
    run(0.05)
    expect(play.nearest(beside(2.5))).toBeCloseTo(2.5)
  })

  test('a press just before the ball arrives fires when it does', () => {
    const { play, kicked, run } = game()
    run(0.05)
    expect(play.kick(beside(2.6), north())).toBe(false)
    run(0.1, beside(2.6))
    expect(kicked).toHaveLength(0)
    // The player steps into reach within the quarter second.
    run(0.05, beside(1))
    expect(kicked).toHaveLength(1)
    run(0.3, beside(1))
    expect(kicked).toHaveLength(1)
  })

  test('the velocity is worked out when the ball arrives', () => {
    const { play, kicked, run } = game()
    const player = beside(2.6)
    run(0.05, player)
    play.kick(player, () => passVelocity(player.yaw))
    Object.assign(player, beside(1, 0.5))
    run(0.05, player)
    expect(kicked).toEqual([passVelocity(0.5)])
  })

  test('a press is forgotten after a quarter second', () => {
    const { play, kicked, run } = game()
    run(0.05)
    play.kick(beside(2.6), north())
    run(0.3, beside(2.6))
    run(0.2, beside(1))
    expect(kicked).toHaveLength(0)
  })

  test('a kept press is dropped by cancel or by leaving play', () => {
    const { play, kicked, run } = game()
    run(0.05)
    play.kick(beside(2.6), north())
    play.cancel()
    run(0.05, beside(1))
    play.kick(beside(2.6), north())
    run(0.05, beside(1), false)
    run(0.05, beside(1))
    expect(kicked).toHaveLength(0)
  })

  test('a soft pass back through your own feet keeps going', () => {
    const { play, run, at } = game()
    const player = beside(1.25, Math.PI)
    run(0.05, player)
    play.kick(player, () => passVelocity(player.yaw))
    run(1.5, player)
    expect(at().z).toBeGreaterThan(z + 5)
  })

  test('in a room a pass is sent as the ball command', () => {
    const sent = []
    const { play, run } = game(() => ({ now: 1_800_000_000_000, balls: newMatch(), send: (m) => sent.push(m) }))
    run(0.05)
    play.kick(beside(), () => passVelocity(0))
    expect(sent).toEqual([{ type: 'ball', pitch: 0, ...passVelocity(0) }])
    expect(validCommand(sent[0])).toBe(true)
  })
})

describe('goals and lost balls', () => {
  // A room is the simplest way to put a ball anywhere.
  const placed = (ball) => {
    const balls = newMatch()
    balls[0] = { ...balls[0], ...ball }
    return balls
  }

  test('a goal is announced near the pitch while it is celebrated', () => {
    const balls = placed({ u: -52, du: -9, t: 1000 })
    const room = { now: 1000, balls, send() {} }
    const { play, shown } = game(() => room)
    const [gx, gz] = toWorld(0, -48, 0)
    const near = { x: gx, z: gz, yaw: 0 }
    const tick = (now, player = near) => {
      room.now = now
      play.tick(now, player, { x: 0, z: 0 }, 1 / 60, true)
    }
    tick(1010)
    expect(shown.goal).toBeNull()
    tick(1600)
    expect(shown.goal).toBe('North Field · 0 – 1')
    tick(1700, { x: 0, z: 0, yaw: 0 })
    expect(shown.goal).toBeNull()
    tick(5000)
    expect(shown.goal).toBeNull()
  })

  // Roll the ball just over a touchline, short of the boards.
  function lost() {
    const world = game()
    const { play, run, at } = world
    const a = pitches[0][2]
    const player = { x: x + 0.9 * Math.sin(a), z: z - 0.9 * Math.cos(a), yaw: 0, pitch: 0 }
    run(0.05, player)
    play.kick(player, () => ({ vx: -14.2 * Math.sin(a), vz: 14.2 * Math.cos(a), vy: 0 }))
    const across = () => Math.abs(toPitch(0, at().x, at().z)[1])
    run(6, { x: x + 300, z, yaw: 0 })
    expect(across()).toBeGreaterThan(pitches[0][4] / 2)
    return { ...world, across }
  }
  const away = { x: x + 300, z, yaw: 0 }

  test('a solo ball left outside the lines goes back to the centre', () => {
    const { run, across } = lost()
    run(9, away)
    expect(across()).toBeLessThan(0.1)
  })

  test('not while someone is near it', () => {
    const { run, at, across } = lost()
    const close = { x: at().x + 10, z: at().z, yaw: 0 }
    run(20, close)
    expect(across()).toBeGreaterThan(pitches[0][4] / 2)
    // The eight seconds start once they have gone.
    run(4, away)
    expect(across()).toBeGreaterThan(pitches[0][4] / 2)
    run(5, away)
    expect(across()).toBeLessThan(0.1)
  })

  test('a shared ball is left to the room', () => {
    const balls = placed({ u: 0, v: pitches[0][4] / 2 + 1, t: 1000 })
    const room = { now: 1000, balls, send() {} }
    const { play, at } = game(() => room)
    for (const now of [1010, 5000, 12000, 30000]) {
      room.now = now
      play.tick(now, away, { x: 0, z: 0 }, 1 / 60, true)
    }
    expect(Math.abs(toPitch(0, at().x, at().z)[1])).toBeGreaterThan(pitches[0][4] / 2)
  })
})
