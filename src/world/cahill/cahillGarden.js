import * as T from 'three'
import { cahillEntry, lightWell, cahillBase } from './cahillPlan'
import { clipped } from '../../engine/distance'

// Diamond cable mesh between the square posts. One repeated texture for
// both runs. Mips carry the average coverage once the wires are subpixel.
export function gardenRail(scene, b, ground) {
  const { floor, back } = cahillEntry
  const { east, north, south } = lightWell
  const y = floor + 0.578
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const g = tile.getContext('2d')
  g.lineWidth = 2.4
  g.strokeStyle = '#b9c0bb'
  g.beginPath()
  for (let i = -1; i <= 1; i++)
    for (const d of [-1, 1]) {
      g.moveTo(i * 96, 0)
      g.lineTo((i + d) * 96, 96)
    }
  g.stroke()
  const map = new T.CanvasTexture(tile)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        east,
        y - 0.454,
        north,
        east,
        y + 0.454,
        north,
        east,
        y - 0.454,
        south,
        east,
        y + 0.454,
        south,
        back,
        y - 0.454,
        south,
        back,
        y + 0.454,
        south,
      ],
      3,
    ),
  )
  const u = (south - north) / 0.224,
    v = u + (east - back) / 0.224
  geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 0, 7, u, 0, u, 7, v, 0, v, 7], 2))
  geometry.setIndex([0, 2, 1, 2, 3, 1, 2, 4, 3, 4, 5, 3])
  const m = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      map,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      opacity: 0.87,
    }),
  )
  m.material.forceSinglePass = true
  m.name = 'Cahill garden mesh'
  scene.add(clipped(m, 63, 37))
  // Align the tighter steel mesh with the outer set of soffit modules.
  const paint = document.createElement('canvas')
  paint.width = paint.height = 128
  const ctx = paint.getContext('2d')
  ctx.fillStyle = '#152327'
  for (let i = 0; i < 128; i += 16) {
    ctx.fillRect(i, 0, 2, 128)
    ctx.fillRect(0, i, 128, 2)
  }
  const grid = new T.CanvasTexture(paint)
  grid.wrapS = grid.wrapT = T.RepeatWrapping
  grid.anisotropy = 4
  grid.colorSpace = T.SRGBColorSpace
  const h = floor + cahillBase.clearance - 0.121
  const soffit = new T.BufferGeometry()
  const edge = -53.98
  const points = [
    [back, 224.95],
    [edge, 222.57],
    [edge, 231.6],
    [back, 231.6],
  ]
  soffit.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      points.flatMap(([x, z]) => [x, h, z]),
      3,
    ),
  )
  soffit.setAttribute(
    'uv',
    new T.Float32BufferAttribute(
      points.flatMap(([x, z]) => [x * 2, z * 2]),
      2,
    ),
  )
  soffit.setIndex([0, 1, 2, 0, 2, 3])
  const grate = new T.Mesh(
    soffit,
    new T.MeshBasicMaterial({ map: grid, transparent: true, opacity: 0.68, depthWrite: false }),
  )
  grate.name = 'Cahill canopy grid'
  scene.add(clipped(grate, 59, 35))
  // The sidewalk falls to the east. Sink the cans into the graded run.
  for (let i = 0; i < 11; i++) {
    const x = east - 1.18 - i * 1.33,
      z = north - 0.63,
      h = ground(x, z)
    b.cyl(x, h - 0.018, z, 0.119, 0.063, '#858474')
    b.cyl(x, h + 0.017, z, 0.093, 0.011, '#fff3cf')
  }
}
