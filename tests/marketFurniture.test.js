import { describe, expect, test } from 'vitest'
import { DoubleSide, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3 } from 'three'
import { bentChair, diningBack, liveEdge, stoolShell } from '../src/world/hameetman/marketFurniture'
import { diningCrowd } from '../src/gameplay/diningCrowd'

describe('Dining room seating', () => {
  test.each([
    ['plywood chair', bentChair, 320],
    ['stool', stoolShell, 200],
    ['Browne seat back', diningBack, 108],
    ['table', () => liveEdge(() => 0.35), 800],
  ])('the %s sheet is closed at the cuts and within the compact budget', (_, make, budget) => {
    const mesh = make()
    const p = mesh.getAttribute('position')
    expect(mesh.index.count / 3).toBeLessThanOrEqual(budget)
    const edges = new Map()
    // Smooth faces and flat edges share physical points but have distinct
    // normals. Every edge needs exactly one mate going the other way.
    function key(i) {
      const k = mesh.index.getX(i)
      return [p.getX(k), p.getY(k), p.getZ(k)].join(',')
    }
    for (let i = 0; i < mesh.index.count; i += 3)
      for (let j = 0; j < 3; j++) {
        const a = key(i + j),
          b = key(i + ((j + 1) % 3))
        const edge = a < b ? a + '/' + b : b + '/' + a
        const dirs = edges.get(edge) ?? []
        dirs.push(a < b ? 1 : -1)
        edges.set(edge, dirs)
      }
    expect([...edges.values()].filter((d) => d.length !== 2 || d[0] + d[1] !== 0)).toEqual([])
  })

  test('each dining chair back rests against both uprights', () => {
    const shell = new Mesh(diningBack(), new MeshBasicMaterial({ side: DoubleSide }))
    for (const x of [-0.188, 0.188])
      for (const y of [0.57, 0.66, 0.716, 0.79]) {
        const rail = 0.223 + (y - 0.397) * Math.tan(0.069) - 0.015 / Math.cos(0.069)
        const [back, front] = new Raycaster(
          new Vector3(x, y, 0.47),
          new Vector3(0, 0, -1),
        ).intersectObject(shell)
        expect(back.point.z).toBeGreaterThanOrEqual(rail - 0.0001)
        expect(back.point.z - rail).toBeLessThan(0.002)
        expect(back.point.z - front.point.z).toBeCloseTo(0.012, 3)
      }
    const middle = new Raycaster(new Vector3(0, 0.71, 0.47), new Vector3(0, 0, -1)).intersectObject(
      shell,
    )[0]
    expect(middle.point.z).toBeGreaterThan(0.254)
  })

  test('both seats meet their supports and the handhold is open', () => {
    const shell = new Mesh(stoolShell(), new MeshBasicMaterial())
    const chair = new Mesh(bentChair(), shell.material)
    function hits(mesh, origin, dir) {
      return new Raycaster(new Vector3(...origin), new Vector3(...dir)).intersectObject(mesh)
    }
    chair.geometry.computeBoundingBox()
    expect(chair.geometry.boundingBox.min.y).toBeCloseTo(0, 4)
    for (const [mesh, height] of [
      [chair, 0.455],
      [shell, 0.758],
    ]) {
      expect(hits(mesh, [0, 1, 0], [0, -1, 0])[0].point.y).toBeCloseTo(height, 2)
    }
    for (const x of [-0.158, 0.158]) {
      const under = hits(shell, [x, 0, 0.182], [0, 1, 0])[0]
      expect(under.point.y).toBeLessThan(0.383 + (0.759 / 2) * Math.cos(0.105))
    }
    for (const [y, open] of [
      [0.804, true],
      [0.975, false],
      [1.105, true],
      [1.128, false],
    ]) {
      expect(hits(shell, [0.55, y, 0], [-1, 0, 0]).length === 0).toBe(open)
    }
  })

  test('people of different heights rest their hands and shoes on the same surfaces', () => {
    const scene = new Scene()
    const rail = { reach: 0.208, height: 0.296 }
    const patrons = Array.from({ length: 8 }, (_, i) =>
      i < 4 ? [i * 2, 0, 0, 0.458, 0.7805] : [i * 2, 0, 0, 0.763, 1.0805, rail],
    )
    const render = diningCrowd(scene, patrons, [])
    render(1)
    const [round] = scene.children
    const transform = new Matrix4()
    let hands = 0,
      feet = 0
    for (let i = 0; i < round.count; i++) {
      round.getMatrixAt(i, transform)
      const m = transform.elements,
        person = Math.round(m[12] / 2)
      const height = 0.945 + 0.032 * (person % 4)
      if (Math.abs(m[5] / height - 0.031) < 1e-5 && m[14] > 0.18) {
        expect(m[13] - m[5]).toBeCloseTo(person < 4 ? 0 : rail.height, 4)
        if (person >= 4) expect(m[14]).toBeCloseTo(rail.reach, 4)
        feet++
      }
      if (Math.abs(m[5] / height - 0.036) < 1e-5 && m[14] > 0.38) {
        expect(m[13] - m[5]).toBeCloseTo(patrons[person][4], 2)
        hands++
      }
    }
    expect([feet, hands]).toEqual([16, 16])
  })
})
