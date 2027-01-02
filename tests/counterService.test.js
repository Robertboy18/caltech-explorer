import { expect, test } from 'vitest'
import * as T from 'three'
import { brewTime, returnTime } from '../src/gameplay/cafe'
import { counterService } from '../src/gameplay/counterService'
import { espresso } from '../src/world/hameetman/espressoMachine'
import { orderDesk } from '../src/world/hameetman/storeLobby'

function station() {
  const scene = new T.Group()
  const serve = counterService(scene)
  const get = (name) => scene.getObjectByName(name)
  const round = scene.children.find(
    (child) => child.isInstancedMesh && child.geometry.type === 'SphereGeometry',
  )
  // Read the actual instanced hands, including any arm-length clamp.
  function palms() {
    const hands = [],
      m = new T.Matrix4(),
      scale = new T.Vector3()
    for (let i = 0; i < round.count; i++) {
      round.getMatrixAt(i, m)
      scale.setFromMatrixScale(m)
      if (Math.abs(scale.x - 0.046) < 1e-4 && Math.abs(scale.z - 0.07) < 1e-4)
        hands.push(new T.Vector3().setFromMatrixPosition(m))
    }
    return hands
  }
  return { get, serve, palms, scene, cup: get('Espresso'), bag: get('Pastry bag') }
}

test('the grate supports a hollow cup beneath the spouts and the streams meet the rising crema', () => {
  const { get, cup, serve } = station()
  const pour = get('Extraction'),
    coffee = get('Crema')
  serve({ elapsed: 1700 })
  expect(coffee.visible).toBe(false)
  expect(pour.visible).toBe(false)
  let level = espresso.grate
  for (const elapsed of [2000, 2300, 2600]) {
    serve({ elapsed })
    expect(pour.visible).toBe(true)
    expect(coffee.visible).toBe(true)
    const mug = new T.Box3().setFromObject(cup, true)
    expect(mug.min.y).toBeCloseTo(espresso.grate, 5)
    expect(mug.max.y).toBeLessThan(espresso.y - 0.02)
    const stream = new T.Box3().setFromObject(pour, true)
    expect(stream.max.y).toBeCloseTo(espresso.y, 5)
    expect(stream.min.y).toBeCloseTo(coffee.getWorldPosition(new T.Vector3()).y, 5)
    expect(stream.min.y).toBeGreaterThan(level)
    expect(stream.min.y).toBeLessThan(mug.max.y)
    level = stream.min.y
  }
  serve({ elapsed: 2800 })
  expect(pour.visible).toBe(false)
})

test('from the till to the board, the bag and cup stay in their own hand and clear the counter', () => {
  const { serve, palms, cup, bag } = station()
  const idle = palms()
  expect(idle).toHaveLength(2)
  let last = idle
  for (let frame = 0; frame <= 249; frame++) {
    const elapsed = (frame * 1000) / 30 + 0.01
    serve({ elapsed, pastry: true })
    const [hand, other] = palms()
    expect(hand.distanceTo(last[0])).toBeLessThan(0.16)
    expect(other.distanceTo(last[1])).toBeLessThan(0.16)
    last = [hand, other]
    const paper = new T.Box3().setFromObject(bag, true)
    const mug = new T.Box3().setFromObject(cup, true)
    if (elapsed < 175) {
      expect(paper.min.y).toBeCloseTo(orderDesk.top, 5)
      expect(paper.max.z).toBeLessThan(orderDesk.z + orderDesk.depth / 2)
    } else if (elapsed < 5080) {
      const fold = new T.Vector3(0, 0.092, 0).applyMatrix4(bag.matrixWorld)
      expect(fold.distanceTo(other)).toBeLessThan(0.002)
    }
    if (elapsed >= 2760 && elapsed < 5080) {
      const handle = new T.Vector3(-0.084, 0, 0).applyMatrix4(cup.matrixWorld)
      expect(handle.distanceTo(hand)).toBeLessThan(0.002)
      expect(mug.min.y).toBeGreaterThanOrEqual(espresso.board - 0.001)
    }
    if (hand.x < 2.49 && Math.abs(hand.z - espresso.z) < 0.46)
      expect(hand.y - 0.035).toBeGreaterThan(espresso.grate - 0.001)
    if (elapsed >= brewTime) {
      for (const item of [mug, paper]) {
        expect(item.min.y).toBeCloseTo(espresso.board, 5)
        expect(item.max.x).toBeLessThan(2.365)
        expect(item.min.z).toBeGreaterThan(0.815)
        expect(item.max.z).toBeLessThan(1.645)
      }
      expect(mug.intersectsBox(paper)).toBe(false)
    }
  }
  for (const i of [0, 1]) expect(last[i].distanceTo(idle[i])).toBeLessThan(0.001)
})

test('a restored order can change within one frame and waiting eventually reuses the canvas', () => {
  const { cup, bag, serve, scene } = station()
  const elapsed = brewTime + returnTime
  const first = serve({ elapsed, pastry: false })
  expect(cup.visible).toBe(true)
  expect(bag.visible).toBe(false)
  const waiting = serve({ elapsed, pastry: true })
  expect(waiting).not.toBe(first)
  expect(bag.visible).toBe(true)
  const before = cup.position.clone()
  expect(serve({ elapsed: 3600000, pastry: true })).toBe(waiting)
  expect(cup.position.equals(before)).toBe(true)
  expect(serve({ elapsed, pastry: true, collected: true })).not.toBe(waiting)
  const visible = []
  scene.traverseVisible((o) => {
    if (o.isMesh && !o.isInstancedMesh) visible.push(o.name)
  })
  expect(visible).toEqual([])
  serve(null)
  expect(cup.visible).toBe(false)
})

test('a full café queue leaves space to hand over the final espresso and pastry', () => {
  const { serve, scene } = station()
  const waiting = Array.from({ length: 8 }, (_, i) => ({ ticket: i + 1, pastry: true }))
  const seven = waiting.slice(0, 7)
  const overlap = []
  const total = brewTime + returnTime
  for (let i = 0; i <= Math.round(total * 0.03); i++) {
    const elapsed = (i * 1000) / 30 + 0.01
    const done = elapsed >= total
    serve({ elapsed, pastry: true, collected: done, waiting: done ? waiting : seven })
    const bounds = []
    for (const part of scene.children) {
      if (!part.visible || !['Espresso', 'Pastry bag'].includes(part.name)) continue
      const box = new T.Box3().setFromObject(part, true)
      if (bounds.some((b) => b.intersectsBox(box))) overlap.push(i)
      if (done) {
        expect(box.min.y).toBeCloseTo(espresso.board, 5)
        expect(box.min.x).toBeGreaterThan(1.615)
        expect(box.max.x).toBeLessThan(2.365)
        expect(box.min.z).toBeGreaterThan(0.815)
        expect(box.max.z).toBeLessThan(1.645)
      }
      bounds.push(box)
    }
    expect(bounds).toHaveLength(16)
  }
  expect(overlap[0]).toBeUndefined()
})

test('switching rooms overhead can replace a waiting order without an idle frame', () => {
  const { scene, serve } = station()
  const waiting = (pastry) =>
    serve({
      elapsed: brewTime + returnTime,
      collected: true,
      waiting: [{ ticket: 1, pastry }],
    })
  const bags = () => scene.children.filter((o) => o.visible && o.name === 'Pastry bag')
  const pastry = waiting(true)
  expect(bags()).toHaveLength(1)
  const espresso = waiting(false)
  expect(espresso).not.toBe(pastry)
  expect(bags()).toHaveLength(0)
  expect(waiting(false)).toBe(espresso)
  expect(waiting(true)).toBe(pastry)
  expect(bags()).toHaveLength(1)
})
