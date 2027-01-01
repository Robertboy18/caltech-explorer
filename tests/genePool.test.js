import { expect, test } from 'vitest'
import * as T from 'three'
import { alignPaths } from '../src/world/grounds/alignPaths'
import { createContacts } from '../src/gameplay/contacts'
import { promenade, genePool, poolTrees } from '../src/world/grounds/genePool'
import { waterEdges } from '../src/gameplay/water'
import campus from '../public/data/campus.json'
import { walk } from './terrainFixture'
import { leaningTrunk } from '../src/world/grounds/grove'

function garden() {
  const scene = new T.Scene(),
    contacts = createContacts(),
    seats = []
  for (const [x, z, , h, lean, pitch] of poolTrees) {
    const tree = new T.Object3D()
    tree.rotation.set(pitch, x + z, lean, 'ZXY')
    tree.scale.set(h * 1.33, h, h * 1.43)
    tree.position.set(x, walk(x, z) - 0.12, z)
    tree.updateMatrix()
    leaningTrunk(contacts, tree)
  }
  const b = {
    box() {},
    cyl() {},
    steps: { shrubs: [] },
    contacts,
    bench(x, z, y, w, d, yaw) {
      seats.push({ x, z, y, w, d, yaw })
      contacts.box(x, z, w, d, yaw, y - 0.65, y + 0.05)
    },
  }
  promenade(scene, b, walk)
  const blocked = (x, z, r = 0.52) => contacts.hits(x, z, r, walk(x, z), walk(x, z) + 1.84)
  return { scene, blocked, seats }
}

test('the projecting rim and hedge lamps stop a rider while both campus paths stay clear', () => {
  const { blocked } = garden()
  const wet = waterEdges(campus)
  for (const paths of [campus.paths, alignPaths(campus.paths)])
    for (const id of [97, 375, 376, 377]) {
      const [p] = paths[id]
      for (let i = 1; i < p.length; i++) {
        const [x, z] = p[i - 1],
          [u, v] = p[i]
        const n = Math.ceil(Math.hypot(u - x, v - z) * 5)
        for (let k = 0; k <= n; k++) {
          const X = x + ((u - x) * k) / n,
            Z = z + ((v - z) * k) / n
          if (Math.abs(X - genePool.x) > 22 || Math.abs(Z - genePool.z) > 8.45) continue
          if (blocked(X, Z) || wet(X, Z, 1.02)) throw Error('Blocked on ' + id + ' at ' + [X, Z])
        }
      }
    }
  for (const s of [-1, 1]) {
    expect(blocked(-81, genePool.z + s * 4.11, 0.22)).toBe(true)
    expect(blocked(-81, genePool.z + s * 5.35)).toBe(false)
    expect(blocked(-96.45, genePool.z + s * 7.39, 0.1)).toBe(true)
    expect(blocked(-85, genePool.z + s * 8.73, 0.22)).toBe(true)
  }
})

test('seats on both sides face the pool and have a free standing position', () => {
  const { seats, blocked } = garden()
  expect(seats).toHaveLength(6)
  for (const { x, z, y, yaw } of seats) {
    const front = z + 0.92 * Math.cos(yaw)
    expect(Math.abs(front - genePool.z)).toBeLessThan(Math.abs(z - genePool.z))
    expect(blocked(x, front, 0.22)).toBe(false)
    expect(blocked(x, z, 0.22)).toBe(true)
    expect(y - walk(x, z)).toBeCloseTo(0.46)
  }
})

test('opposing streams start at their nozzles and share splash points on the centerline', () => {
  const { scene } = garden()
  const jet = scene.children.find((o) => o.isPoints)
  expect(jet.material.size).toBeLessThan(0.04)
  const { position, path, flight } = jet.geometry.attributes
  const nozzles = new Set()
  for (let i = 0; i < position.count; i += 13) {
    const z = position.getZ(i)
    nozzles.add(position.getX(i) + ' ' + z)
    expect(Math.abs(z)).toBeGreaterThan(3.37)
    expect(Math.abs(z)).toBeLessThan(genePool.halfDepth)
    expect(z + path.getZ(i)).toBeCloseTo(0)
    expect(position.getY(i) + path.getY(i)).toBeCloseTo(0)
    expect(flight.getY(i)).toBeGreaterThan(0)
  }
  expect(nozzles.size).toBe(32)
})

test('leaning trees block their rendered trunks without leaving invisible columns overhead', () => {
  for (const [x, z, , h, lean, pitch] of poolTrees) {
    const tree = new T.Object3D(),
      contacts = createContacts()
    tree.rotation.set(pitch, 2.27, lean, 'ZXY')
    tree.scale.set(h * 1.25, h, h * 1.18)
    tree.position.set(x, walk(x, z) - 0.12, z)
    tree.updateMatrix()
    leaningTrunk(contacts, tree)
    for (const knot of [
      [0.009, 0.084, 0.001],
      [-0.013, 0.3, 0.007],
      [0.02, 0.56, -0.014],
      [-0.018, 0.87, 0],
    ]) {
      const p = new T.Vector3(...knot).applyMatrix4(tree.matrix)
      expect(contacts.hits(p.x, p.z, 0.08, p.y - 0.04, p.y + 0.08)).toBe(true)
    }
    expect(contacts.hits(x, z, 0.25, walk(x, z), walk(x, z) + 1.82)).toBe(true)
    expect(contacts.hits(x, z, 0.1, walk(x, z) + h * 0.66, walk(x, z) + h * 0.78)).toBe(false)
  }
})

test('the Gene Pool floor has stable blue tesserae, two stepped strands and mipmaps', async () => {
  const { poolMosaic } = await import('../src/world/grounds/genePool')
  const texture = poolMosaic()
  expect(texture.generateMipmaps).toBe(true)
  expect(texture.minFilter).toBe(T.LinearMipmapLinearFilter)
  const { data, width, height } = texture.image
  expect((2 * genePool.halfWidth) / width).toBeCloseTo(0.075, 2)
  expect((2 * genePool.halfDepth) / height).toBeCloseTo(0.075, 2)
  const counts = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) {
    const kind = data[i + 2] > data[i] ? 0 : data[i + 1] < data[i] * 0.5 ? 1 : 2
    counts[kind]++
  }
  expect(counts[0]).toBeGreaterThan(0.85 * width * height)
  expect(Math.min(counts[1], counts[2])).toBeGreaterThan(0.025 * width * height)
  expect(Buffer.from(poolMosaic().image.data).equals(Buffer.from(data))).toBe(true)
})

test('colored runs connect over tile edges even at the sharpest bends', async () => {
  const { poolMosaic } = await import('../src/world/grounds/genePool')
  const { data, width, height } = poolMosaic().image
  const band = (i) => data[i] > data[i + 2]
  for (let x = 1; x < width; x++) {
    let across = 0
    for (let z = 0; z < height; z++) {
      const i = 4 * (x + width * z)
      if (band(i) && band(i - 4)) across++
    }
    expect(across).toBeGreaterThan(0)
  }
})
