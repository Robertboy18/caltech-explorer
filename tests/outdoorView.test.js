import { expect, test } from 'vitest'
import { outdoorView } from '../src/engine/outdoorView.js'

function visitor() {
  return {
    camera: { position: { x: 0, y: 1, z: 3 }, fov: 64 },
    pose: { pitch: 0, yaw: 0, orbit: 0, braking: false },
    ready: false, mode: 0, riding: false, low: false, width: 768, height: 512, time: 0,
  }
}

test('idle frames reuse the last view until a visible input changes', () => {
  const v = visitor()
  const changed = outdoorView()
  const check = () => changed(v.camera, v.pose, v.ready, v.mode, v.riding, v.low, v.width, v.height, v.time)
  expect(check()).toBe(true)
  expect(check()).toBe(false)
  v.time = 14999
  v.pose.braking = true
  expect(check()).toBe(false)
  for (const [obj, key] of [
    [v.camera.position, 'x'], [v.camera.position, 'y'], [v.camera.position, 'z'],
    [v.camera, 'fov'], [v.pose, 'pitch'], [v.pose, 'yaw'], [v.pose, 'orbit'],
    [v, 'mode'], [v, 'ready'], [v, 'riding'], [v.pose, 'braking'], [v, 'low'],
    [v, 'width'], [v, 'height'], [v, 'time'],
  ]) {
    obj[key] = typeof obj[key] === 'boolean' ? !obj[key] : obj[key] + 1
    expect(check(), key).toBe(true)
    expect(check(), key).toBe(false)
  }
  expect(outdoorView()(v.camera, v.pose, v.ready, v.mode, v.riding, v.low, v.width, v.height, v.time)).toBe(true)
})
