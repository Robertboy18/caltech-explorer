// The free ball makes way while a match is on its pitch.
import { expect, test } from 'vitest'
import { Scene } from 'three'
import { ballMesh, soccerPlay } from '../src/gameplay/soccerPlay'
import { toWorld } from '../src/gameplay/soccer'

const [x, z] = toWorld(0, 0, 0)
const beside = () => ({ x, z: z + 0.9, yaw: 0, pitch: 0 })
const still = { x: 0, z: 0 }

function game() {
  const board = { text: null, show(t) { this.text = t } }
  const scene = new Scene()
  const play = soccerPlay(scene, () => 0, board, () => undefined)
  const tick = (t) => play.tick(t, beside(), still, 1 / 60, true)
  return { play, board, tick, ball: (i) => scene.getObjectByName('soccer ball ' + i) }
}

test('a suspended pitch has no ball, kick or scoreboard, and gets them back', () => {
  const { play, board, tick, ball } = game()
  tick(1000)
  play.suspend(0)
  expect(tick(1016)).toBe(true)
  expect(ball(0).visible).toBe(false)
  expect(ball(1).visible).toBe(true)
  expect(board.text).toBeNull()
  expect(play.offer(beside())).toBeUndefined()
  expect(play.nearest(beside())).toBeGreaterThan(100)
  expect(play.kick(beside(), () => ({ vx: 0, vz: -10, vy: 0 }))).toBe(false)
  play.cancel()
  play.suspend(null)
  expect(tick(1032)).toBe(true)
  expect(ball(0).visible).toBe(true)
  expect(board.text).toContain('North Field')
  expect(play.offer(beside())?.[0]).toBe('Kick the ball')
})

test('the match can draw a ball of its own', () => {
  expect(ballMesh().geometry.attributes.color).toBeDefined()
})
