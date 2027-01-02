import assert from 'node:assert/strict'
import { test } from 'vitest'
import data from '../public/data/campus.json'
import { oliveLabFace } from '../src/world/galcit/oliveLabs'

const firestone = { ...data.buildings.find(o => o.code === '050'), base: 0 }
const outline = firestone.p
const ends = i => [outline[i], outline[(i + 1) % outline.length]]
const glass = ['#333842', '#494b4e']
const red = '#b3262a'

function draw(i, o = firestone) {
  const [a, c] = ends(i)
  const L = Math.hypot(c[0] - a[0], c[1] - a[1])
  const boxes = [], planes = []
  const plane = (u, v, w, h, r, color) =>
    planes.push({ left: u, right: u + w, bottom: v, top: v + h, front: r, color })
  const box = (u, v, w, h, r, d, color) => boxes.push({
    left: u - w / 2, right: u + w / 2, bottom: v - h / 2, top: v + h / 2,
    back: r - d / 2, front: r + d / 2, color,
  })
  assert.equal(oliveLabFace(o, i, L, plane, box), true)
  return { L, boxes, planes }
}

const near = (a, b, d = 1e-6) => assert.ok(Math.abs(a - b) <= d, `${a} is not within ${d} of ${b}`)
const overlaps = (a, b) =>
  a.left < b.right && a.right > b.left && a.bottom < b.top && a.top > b.bottom

const north = draw(0)
const pitch = north.L / Math.round(north.L / 6)
const centre = north.L - pitch / 2
const deep = north.boxes.filter(o => o.front > 1)
const header = deep.find(o => o.right - o.left > 5)
const cheeks = deep.filter(o => o !== header).sort((a, b) => a.left - b.left)

test('the portal still meets the mapped stairs at the northwest corner', () => {
  const [a, c] = ends(0)
  near(Math.min(a[0], c[0]) + pitch / 2, 115.49, .15)
  near(a[1], 109.26, .15)
  near(c[1], 109.26, .15)
})

test('solid cheeks and a header make a 1.32 m recess below the second floor', () => {
  assert.equal(deep.length, 3)
  for (const part of deep) {
    near(part.front, 1.32)
    assert.ok(part.back < 0, 'the surround should be seated in the wall')
    assert.ok(part.top < 4.46, 'the surround should stay under the window sills')
    assert.ok(part.right <= north.L, 'the surround should not pass the corner')
  }
  for (const cheek of cheeks) near(cheek.top, header.bottom)
  near(cheeks[0].left, header.left)
  near(cheeks[1].right, header.right)
  for (const part of north.boxes.filter(o => o.top > 5)) assert.ok(part.front <= .72 + 1e-6)
})

test('the existing door stays visible and its approach stays open', () => {
  const door = { left: centre - 1.785, right: centre + 1.785, bottom: .72, top: 3.39 }
  const panes = north.planes.filter(o => glass.includes(o.color) && overlaps(o, door))
  assert.equal(panes.length, 1)
  near(panes[0].right - panes[0].left, 3.57)
  assert.deepEqual(north.boxes.filter(o => o.front > .4 && overlaps(o, door)), [])
})

test('no glazing runs into the projected surround', () => {
  for (const pane of north.planes.filter(o => glass.includes(o.color)))
    for (const cheek of cheeks) assert.equal(overlaps(pane, cheek), false)
})

test('three downlights hang from the soffit inside the recess', () => {
  const lenses = north.boxes.filter(o => o.color === '#fff3d4')
  assert.equal(lenses.length, 3)
  for (const lens of lenses) {
    const trim = north.boxes.find(o => o.color === '#cbcaca' &&
      Math.abs(o.bottom - lens.top) < .01 && o.left < lens.left && o.right > lens.right)
    assert.ok(trim, 'each lens needs a trim')
    assert.ok(trim.top >= header.bottom, 'the trim should touch the soffit')
    assert.ok(lens.bottom > 3.3 && lens.back > .2 && lens.front < header.front)
    assert.ok(lens.left > cheeks[0].right && lens.right < cheeks[1].left)
  }
})

test('one round bell hangs on the west wall by the portal corner', () => {
  const walls = outline.map((_, i) => i).filter(i => draw(i).boxes.some(o => o.color === red))
  assert.equal(walls.length, 1)
  const [a, c] = ends(walls[0])
  const [n, m] = ends(0)
  const corner = n[0] < m[0] ? n : m
  const far = a === corner ? c : a
  assert.ok(a === corner || c === corner)
  assert.ok(far[1] - corner[1] > 1 && Math.abs(far[0] - corner[0]) < .5, 'the wall should run south')

  for (const base of [0, .5]) {
    const { boxes, planes } = draw(walls[0], { ...firestone, base })
    const strips = boxes.filter(o => o.color === red)
    const bell = {
      left: Math.min(...strips.map(o => o.left)), right: Math.max(...strips.map(o => o.right)),
      bottom: Math.min(...strips.map(o => o.bottom)), top: Math.max(...strips.map(o => o.top)),
    }
    near(bell.right - bell.left, bell.top - bell.bottom, .01)
    assert.ok(bell.left > 0 && bell.right < .5)
    assert.ok(base + bell.top < 2.24, 'the bell should clear the bridge soffit')
    assert.ok(strips.every(o => o.back < 0 && o.front > 0))
    for (const pane of planes.filter(o => glass.includes(o.color)))
      assert.equal(overlaps(pane, bell), false)
  }
})

test('the other Firestone walls keep their shallow relief', () => {
  for (let i = 1; i < outline.length; i++)
    assert.ok(draw(i).boxes.every(o => o.front < .4))
})

test('the west return in the tour is a solid wall with a bell and soffit light', () => {
  const { planes, boxes } = draw(1)
  assert.equal(planes.filter(o => glass.includes(o.color)).length, 0)
  assert.ok(boxes.some(o => o.color === red))
  assert.ok(boxes.some(o => o.color === '#fff3d4' && o.left > 4))
})
