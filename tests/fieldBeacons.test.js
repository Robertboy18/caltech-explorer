import { test } from 'vitest'
import assert from 'node:assert/strict'
import { fieldBeacons } from '../src/world/athletics/fieldBeacons.js'
import { isBulb } from '../src/engine/lighting.js'

const phone = { x: -83.07, z: 414.21 }
const lamp = { x: -85.99, z: 414.35 }
const west = { x: -99.4, z: 414.42 }
const fixtures = [phone, lamp, west]
// Sloped, so each fixture has to sample the ground at its own position.
const ground = (x, z) => 2 + x * 0.01 + z * 0.002

function build(contacts = true) {
  const parts = [],
    circles = []
  const b = {
    cyl: (x, y, z, r, h, color) => parts.push({ x, y, z, rx: r, rz: r, h, color }),
    box: (x, y, z, w, h, d, color) => parts.push({ x, y, z, rx: w / 2, rz: d / 2, h, color }),
  }
  if (contacts) b.contacts = { circle: (...args) => circles.push(args) }
  fieldBeacons(b, ground)
  return { parts, circles }
}
const near = (parts, at) => parts.filter((p) => Math.hypot(p.x - at.x, p.z - at.z) < 0.5)
const bottom = (parts) => Math.min(...parts.map((p) => p.y - p.h / 2))
const top = (parts) => Math.max(...parts.map((p) => p.y + p.h / 2))
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`)

test('all fixtures stand on the ground at their surveyed positions', () => {
  const { parts } = build()
  assert.equal(
    fixtures.reduce((n, f) => n + near(parts, f).length, 0),
    parts.length,
  )
  for (const at of fixtures) close(bottom(near(parts, at)), ground(at.x, at.z))
  for (const p of parts) {
    assert.ok([p.x, p.y, p.z, p.rx, p.rz, p.h].every(Number.isFinite))
    assert.ok(p.rx > 0 && p.rz > 0 && p.h > 0)
  }
})

test('the phone column is narrow, 2.7 m tall and never emits', () => {
  const column = near(build().parts, phone)
  close(top(column) - ground(phone.x, phone.z), 2.7)
  for (const p of column) {
    assert.ok(p.rx <= 0.2 && p.rz <= 0.2)
    assert.equal(isBulb(p.color), false)
  }
})

test('the lamp is pedestrian height with one bulb under its disk', () => {
  for (const fixture of [lamp, west]) {
    const parts = near(build().parts, fixture)
    const height = top(parts) - ground(fixture.x, fixture.z)
    assert.ok(height > 2.5 && height < 4)
    const bulbs = parts.filter((p) => isBulb(p.color))
    assert.equal(bulbs.length, 1)
    const disk = parts.reduce((a, p) => (p.rx > a.rx ? p : a))
    assert.equal(isBulb(disk.color), false)
    assert.ok(bulbs[0].rx < disk.rx)
    close(bulbs[0].y + bulbs[0].h / 2, disk.y - disk.h / 2)
    assert.ok(disk.h >= 0.21)
  }
})

test('each fixture has a finite mast contact over its full height', () => {
  const { parts, circles } = build()
  assert.equal(circles.length, 5)
  const disk = near(parts, lamp).find((p) => p.rx === 0.31)
  const cap = circles.find(([x, z, r]) => x === lamp.x && z === lamp.z && r === disk.rx)
  assert.ok(cap)
  close(cap[3], ground(lamp.x, lamp.z) + 3.15)
  close(cap[4], top([disk]))
  for (const at of fixtures) {
    const found = circles.find(([x, z]) => x === at.x && z === at.z)
    assert.ok(found && found.every(Number.isFinite))
    const [, , r, low, high] = found
    assert.ok(r > 0 && r < 0.3)
    close(low, ground(at.x, at.z))
    close(high, top(near(parts, at)))
  }
})

test('builds without a contacts collector', () => {
  assert.equal(build(false).parts.length, build().parts.length)
})
