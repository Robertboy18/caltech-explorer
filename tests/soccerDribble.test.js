import { describe, expect, test } from 'vitest'
import { Scene } from 'three'
import { soccerPlay } from '../src/gameplay/soccerPlay'
import { newMatch, passVelocity, toWorld } from '../src/gameplay/soccer'
import { pitches } from '../src/world/athletics/pitches'

const [x, z] = toWorld(0, 0, 0)
const along = pitches[0][2]
const frame = 1000 / 60

function game(room = () => undefined) {
  const scene = new Scene()
  const play = soccerPlay(scene, () => 0, { show() {} }, room)
  const ball = () => scene.getObjectByName('soccer ball 0').position
  return { play, ball }
}

// Run from behind the centre spot toward one end, turning on the way if asked.
function dribble({ pace, offset = 0, turn = 0, rate = 104, seconds = 4 }) {
  const { play, ball } = game()
  let heading = along, turned = 0, far = 0, gap = 0
  const p = {
    x: x - Math.cos(along) - Math.sin(along) * offset,
    z: z - Math.sin(along) + Math.cos(along) * offset,
    pitch: 0, yaw: 0,
  }
  for (let i = 0; i < seconds * 60; i++) {
    if (i > 90 && Math.abs(turned) < Math.abs(turn)) {
      const step = Math.sign(turn) * Math.min(rate / 60, Math.abs(turn) - Math.abs(turned))
      turned += step
      heading += step * Math.PI / 180
    }
    const velocity = { x: Math.cos(heading) * pace, z: Math.sin(heading) * pace }
    p.x += velocity.x / 60
    p.z += velocity.z / 60
    p.yaw = Math.atan2(velocity.x, -velocity.z)
    play.tick(1000 + i * frame, p, velocity, 1 / 60, true)
    gap = Math.hypot(ball().x - p.x, ball().z - p.z)
    if (i > 60) far = Math.max(far, gap)
  }
  return { far, gap }
}

describe('keeping the ball', () => {
  test.each([[5, 0.03], [5, -0.2], [5, 0.4], [10, 0.03], [10, 0.2], [10, -0.4]])(
    'running at %i m/s, %f m off centre', (pace, offset) => {
      expect(dribble({ pace, offset }).far).toBeLessThan(pace > 5 ? 3 : 2)
    })

  test.each([[5, 30], [5, -90], [10, 60], [10, -90], [10, 90]])(
    'at %i m/s through a %i degree turn', (pace, turn) => {
      const { far, gap } = dribble({ pace, turn })
      expect(far).toBeLessThan(3.2)
      expect(gap).toBeLessThan(pace > 5 ? 3 : 2)
    })

  test('through a sudden swipe of the joystick', () => {
    for (const pace of [5, 10]) expect(dribble({ pace, turn: 37, rate: 3000 }).far).toBeLessThan(3.2)
  })

  test('a ball only run past is left alone', () => {
    const { play, ball } = game()
    for (let i = 0; i < 90; i++) {
      const gone = -5 + i / 6
      const p = { x: x + Math.cos(along) * gone - Math.sin(along) * 1.2, z: z + Math.sin(along) * gone + Math.cos(along) * 1.2, yaw: 0 }
      play.tick(1000 + i * frame, p, { x: Math.cos(along) * 10, z: Math.sin(along) * 10 }, 1 / 60, true)
    }
    expect(Math.hypot(ball().x - x, ball().z - z)).toBeLessThan(0.01)
  })
})

// Facing north, the given way south of the ball and to its side.
const at = (south, east = 0) => ({ x: x + east, z: z + south, yaw: 0, pitch: 0 })
const still = { x: 0, z: 0 }
const north = () => ({ vx: 0, vz: -14, vy: 1 })

describe('reaching for a kick', () => {
  const ready = (player) => {
    const { play, ball } = game()
    play.tick(1000, player, still, 1 / 60, true)
    return { play, ball }
  }

  test('a ball ahead is in reach from further than one beside', () => {
    expect(ready(at(2)).play.kick(at(2), north)).toBe(true)
    expect(ready(at(0, 2)).play.kick(at(0, 2), north)).toBe(false)
    expect(ready(at(0, 1.1)).play.kick(at(0, 1.1), north)).toBe(true)
    expect(ready(at(2.6)).play.kick(at(2.6), north)).toBe(false)
  })

  test.each([['solo', false, 3], ['in a room', true, 2.5]])(
    'a ball just dribbled is in reach further out, %s', (_, shared, most) => {
      const balls = newMatch()
      const room = { now: 1_800_000_000_000, balls, send() {} }
      const { play, ball } = game(() => (shared ? room : undefined))
      let t = 1000
      const tick = (velocity) => {
        t += frame
        room.now += frame
        play.tick(t, at(0.4), velocity, 1 / 60, true)
      }
      const gap = () => Math.hypot(ball().x - x, ball().z - z - 0.4)
      tick({ x: 0, z: -5 })
      // It rolls off while the player stays put.
      for (let i = 0; i < 120 && gap() < most - 0.1; i++) tick(still)
      expect(gap()).toBeGreaterThan(most - 0.1)
      expect(play.kick(at(0.4), north)).toBe(true)
    })
})

describe('charging a first-time shot', () => {
  // A ball coming straight at a player who is holding the kick.
  function incoming(pace) {
    const { play, ball } = game()
    const player = at(4.6)
    play.tick(1000, at(0, 0.9), still, 1 / 60, true)
    play.kick(at(0, 0.9), () => ({ vx: 0, vz: pace, vy: 0 }))
    play.trap(true)
    for (let i = 1; i <= 45; i++) play.tick(1000 + i * frame, player, still, 1 / 60, true)
    return { play, ball, player }
  }

  test.each([8, 12])('a ball arriving at %i m/s waits at the feet', (pace) => {
    const { play, ball, player } = incoming(pace)
    expect(Math.hypot(ball().x - player.x, ball().z - player.z)).toBeLessThan(1.3)
    expect(play.kick(player, north)).toBe(true)
  })

  test('a trapped ball is not touched again while it lies there', () => {
    const sent = []
    const balls = newMatch()
    const { play } = game(() => ({ now: 1_800_000_000_000, balls, send: (m) => sent.push(m) }))
    play.trap(true)
    for (let i = 0; i < 60; i++) play.tick(1000 + i * frame, at(0.4), still, 1 / 60, true)
    expect(sent).toHaveLength(0)
  })
})

test('a pass on the run goes well ahead of the runner', () => {
  expect(passVelocity(0, 10).vz).toBeCloseTo(-17)
  expect(passVelocity(0, 3).vz).toBeCloseTo(-12)
  expect(passVelocity(0, 0).vz).toBeCloseTo(-9)
  // Backing away is not running onto it.
  expect(passVelocity(0, -5).vz).toBeCloseTo(-9)
})

test('the pass is worked out from how the player is moving', () => {
  const { play } = game()
  play.tick(1000, at(0.9), { x: 0, z: -10 }, 1 / 60, false)
  let seen
  play.kick(at(0.9), (velocity) => {
    seen = velocity
    return north()
  })
  expect(seen).toEqual({ x: 0, z: -10 })
})

// Sustained turns, as with an arrow key held down.
test.each([5, 10])('running round in a circle at %i m/s keeps the ball', (pace) => {
  expect(dribble({ pace, turn: 360, seconds: 5 }).far).toBeLessThan(2.5)
})
