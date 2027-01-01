import { expect, test } from 'vitest'
import { Scene } from 'three'
import { soccerPlay } from '../src/gameplay/soccerPlay'
import { advance, newMatch, strike, toWorld } from '../src/gameplay/soccer'

const [x, z] = toWorld(0, 0, 0)
const flat = () => 0
// Standing beside the North Field ball, facing north toward one goal.
const beside = () => ({ x, z: z + 0.9, yaw: 0, pitch: 0 })
function game(room = () => undefined) {
  const board = { text: null, show(t) { this.text = t } }
  const scene = new Scene()
  const play = soccerPlay(scene, flat, board, room)
  const run = (from, seconds, player = beside(), velocity = { x: 0, z: 0 }) => {
    let moved = false
    for (let t = 0; t <= seconds * 1000; t += 16)
      moved = play.tick(from + t, player, velocity, 1 / 60, true) || moved
    return moved
  }
  return { play, board, run, ball: (i = 0) => scene.getObjectByName('soccer ball ' + i).position }
}

test('a resting ball offers a kick, which sends it where the player faces', () => {
  const { play, run, ball } = game()
  // Drawn once, then nothing to redraw while it lies still.
  expect(run(900, 0.02)).toBe(true)
  expect(run(1000, 0.1)).toBe(false)
  const [label, kick] = play.offer(beside())
  expect(label).toBe('Kick the ball')
  expect(play.offer({ ...beside(), z: z + 4 })).toBeUndefined()
  kick()
  expect(run(1200, 1)).toBe(true)
  expect(ball().z).toBeLessThan(z - 6)
  expect(ball().x).toBeCloseTo(x)
})

test('walking through the ball takes it along', () => {
  const { run, ball } = game()
  run(1000, 0.05)
  run(1100, 0.02, { x, z: z + 0.4, yaw: 0, pitch: 0 }, { x: 0, z: -5 })
  run(1200, 0.5)
  expect(ball().z).toBeLessThan(z - 1.5)
})

test('the scoreboard shows near a pitch and calls a goal', () => {
  const start = 1_800_000_000_000
  let room
  const { board, run } = game(() => room)
  run(1000, 0.1)
  expect(board.text).toBe('North Field · 0 – 0')
  run(1200, 0.1, { x: 0, z: 0, yaw: 0, pitch: 0 })
  expect(board.text).toBeNull()
  // A shot already on its way into the goal at the south end of the pitch.
  const balls = newMatch()
  balls[0] = { ...balls[0], u: -52, du: -9, t: start }
  room = { now: start + 600, balls, send() {} }
  const [gx, gz] = toWorld(0, -48, 0)
  run(1400, 0.1, { x: gx, z: gz, yaw: 0, pitch: 0 })
  expect(board.text).toBe('Goal! North Field · 0 – 1')
})

test('in a room a touch shows at once, then settles on the room’s ruling', () => {
  const start = 1_800_000_000_000
  const sent = []
  let balls = newMatch(), clock = start
  const { play, run, ball } = game(() => ({ now: clock, balls, send: (m) => sent.push(m) }))
  run(1000, 0.1)
  play.offer(beside())[1]()
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({ type: 'ball', pitch: 0 })
  clock = start + 500
  run(1500, 0.1)
  const predicted = ball().z
  expect(predicted).toBeLessThan(z - 3)
  // The room agrees, having heard it a moment later.
  balls = [strike(advance(newMatch()[0], start + 60), sent[0]), balls[1]]
  run(1620, 0.02)
  expect(Math.abs(ball().z - predicted)).toBeLessThan(2)
})

test('a touch the room does not accept is given up', () => {
  const start = 1_800_000_000_000
  const balls = newMatch()
  let clock = start
  const { play, run, ball } = game(() => ({ now: clock, balls, send() {} }))
  run(1000, 0.1)
  play.offer(beside())[1]()
  clock = start + 2000
  run(3000, 0.6)
  expect(ball().z).toBeCloseTo(z, 1)
})

test('leaving a room leaves a ball that still plays', () => {
  let room = { now: 1_800_000_000_000, balls: newMatch(), send() {} }
  const { play, run, ball } = game(() => room)
  run(1000, 0.1)
  room = undefined
  run(1200, 0.1)
  play.offer(beside())[1]()
  run(1400, 0.5)
  expect(ball().z).toBeLessThan(z - 3)
})

// Frames stop while the room panel is open, so a kick can come before the
// ball has noticed that it is now in a room.
test('a kick made before the next frame after joining still reaches the room', () => {
  const sent = []
  let room
  const { play, run } = game(() => room)
  run(1000, 0.1)
  room = { now: 1_800_000_000_000, balls: newMatch(), send: (m) => sent.push(m) }
  play.offer(beside())[1]()
  expect(sent).toHaveLength(1)
})

// Kicking back through yourself: the ball passes your own legs, not off them.
test('a kick toward your own side of the ball is not undone by your body', () => {
  const { play, run, ball } = game()
  run(900, 0.1)
  const facing = { ...beside(), yaw: Math.PI }
  play.offer(facing)[1]()
  run(1012, 1, facing)
  expect(ball().z).toBeGreaterThan(z + 4)
})
