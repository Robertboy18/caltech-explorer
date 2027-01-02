import * as T from 'three'
import { gardenTile } from './planting'
import { terraceAgaves } from '../athenaeum/pavilionBeds'
import { broadAgaves } from './broadWalk'
import { inStrip } from '../bechtel/northCourt'
import { inChenBed } from '../wilson/wilsonMarkers'
import { clipped } from '../../engine/distance'
import { haze } from '../../materials/detail'
import { lampGlow } from '../../engine/lighting'

// The Lura entrance beds have blue-green agave rosettes among low grasses.
// Each folded leaf rises out of the shaded crown, fans out and tapers to
// a point. Older leaves are longer and lie closer to the soil.
export function agaveGeometry() {
  const positions = [],
    colors = [],
    indices = []
  for (let j = 0; j < 21; j++) {
    const angle = j * 2.39996,
      c = Math.cos(angle),
      s = Math.sin(angle)
    const mature = j / 20,
      reach = 0.08 + 0.53 * mature,
      rise = 0.83 - 0.55 * mature
    const color = new T.Color(['#88a99c', '#85a599', '#709689', '#93ad9a'][j % 4])
    const start = positions.length / 3
    for (let i = 0; i < 4; i++) {
      const f = [0, 0.34, 0.69, 1][i],
        distance = reach * f
      for (const side of [-1, 0, 1]) {
        const w = side * [0.035, 0.105, 0.079, 0][i] * (0.73 + 0.39 * mature)
        const y = -0.025 + rise * f + 0.11 * Math.sin(f * Math.PI) + 0.39 * Math.abs(w)
        positions.push(c * distance - s * w, y, s * distance + c * w)
        const light = (0.43 + 0.57 * f) * (side === 0 ? 0.84 : 1)
        colors.push(light * color.r, light * color.g, light * color.b)
      }
      if (i)
        for (let k = 0; k < 2; k++) {
          const n = start + 3 * i + k
          indices.push(n - 3, n - 2, n)
          if (i < 3) indices.push(n, n - 2, n + 1)
        }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Low blue-green plants at the foot of Bechtel's two-storey screen, with a
// few larger rosettes toward the doors and bare soil beside the path.
// Returns [x, y, z, width, height, tint] with proportions estimated from film.
function gateBed(ground) {
  const accents = [7, 15, 23, 25, 33, 43]
  return Array.from({ length: 45 }, (_, i) => {
    const column = i % 9
    const oldX = 52.25 + column * .625 + .097 * Math.sin(i * 2.4)
    const oldZ = -269.73 + Math.floor(i / 9) * .637 + .131 * Math.cos(i * 5)
    const size = (.88 + .21*Math.sin(i*4)) * (1 + .13 * Math.sin(17 * oldX + oldZ))
    const x = oldX + .12 * Math.sin(i * 7.3) - (column === 8 ? .27 : 0)
    const accent = accents.includes(i)
    // Shrink both dimensions beside the path without changing proportions.
    const taper = column === 8 ? .76 : column === 7 && !accent ? .9 : 1
    const width = size * taper * (accent ? .94 : .8 + .035 * Math.sin(i * 3.1))
    const height = size * taper * (accent ? .93 : .55 + .035 * Math.cos(i * 2.7))
    // Keep open soil along Moore Walk, even at the widest leaf tips.
    const z = Math.min(-266.83 - .63 * width, oldZ + .13 * Math.cos(i * 11.1))
    const mix = Math.sin(i * 8.7)
    const tint = accent ? new T.Color(.62, .72, .73)
      : new T.Color(1.21 + mix * .12, 1.37 + mix * .08, 1.49 - mix * .04)
    return [x, ground(x,z), z, width, height, tint]
  })
}

export function rosettes(scene, tiles, ground, accents = []) {
  const geo = agaveGeometry()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  mat.onBeforeCompile = (s) => {
    haze(s)
    lampGlow(s)
  }
  const obj = new T.Object3D()
  const clusters = {}
  for (const [key,samples] of Object.entries(tiles)) {
    clusters[key] = samples.filter((p) => {
        if (!p) return false
        const [x, , z, h] = p
        if (inChenBed(x,z)) return false
        // Reuse only medium-size plants already clear of circulation and
        // doorways, clustering accents instead of changing the planting seed.
        if (inStrip(x,z)) return h > .38 && Math.sin(x * 37 + z * 23) > .62
        const dry = (x < -80 && z < -70) || (x > 147 && z < -50) || (z > 153 && z < 189)
        return dry && h > 0.44 && h < 0.86 && Math.sin(x * 37 + z * 23) > 0.85
    })
  }
  // Share the existing draws, keeping the other sites' transforms and
  // bounds local to each tile. Uncoloured instances retain white tint.
  const blue=new T.Color(1.15,1.31,1.44)
  for(const [x,z,w,h] of broadAgaves) {
    const patch=clusters[gardenTile(x,z)]
    if(patch)patch.push([x,ground(x,z),z,w,h,blue])
  }
  // Dry garden at the Lloyd turn and a thinner stand of blades along
  // the descending walk beside Page. Keep all leaf tips in the beds.
  for (const [x,z,w,h] of [[275.46,75.52,.94,1.05],[278.61,75.78,1.0,.88],
    [274.68,71.01,.48,.68],[274.70,68.72,.59,.76]]) {
    clusters[gardenTile(x,z)]?.push([x,ground(x,z),z,w,h,blue])
  }
  const straw=new T.Color(1.18,1.13,.68)
  for(let i=0;i<31;i++){
    const x=157.66 + (i%2)*.71+.079*Math.cos(i*7), z=23.23+.397*i
    if(Math.hypot(x-158.55,z-29.08)<.54) continue
    clusters[gardenTile(x,z)]?.push([x,ground(x,z),z,.61,.59+.12*Math.sin(i*7.9),straw])
  }
  for(const plant of terraceAgaves()) clusters[gardenTile(plant[0], plant[2])]?.push(plant)
  for (const plant of accents) {
    clusters[gardenTile(plant[0], plant[2])]?.push(plant)
  }
  const beds = [
    ...Object.values(clusters),
    // Wilson. Leave the paved link across the median (z=89.43–90.99)
    // clear all the way to the curb. Stagger the rows in the mulch.
    Array.from({length: 52}, (_,i) => {
      const row = Math.floor(i / 3)
      const x = -245.57 + 1.64 * (i % 3) + .34 * Math.sin(i*83.52)
      const z = 78.21 + row * 1.25 + (row >= 9 ? 2.56 : 0) + .29 * Math.cos(i*8)
      return [x, ground(x,z), z, .92 + .21*Math.sin(i*17)]
    }),
    gateBed(ground),
    // Lura's narrow island south of the two flights, and the Holliston beds.
    [
      [-179, -268.7],
      [-178.1, -268.9],
      [-177.1, -268.6],
      [-175.6, -269.35],
      [-180.1, -268.5],
      [-181.2, -268.1],
    ].map(([x, z]) => [x, ground(x, z), z, 1.04]),
    [
      [212, -198],
      [213, -198.4],
      [215, -197],
      [212, -185.3],
      [214, -185.2],
      [215, -185.4],
    ].map(([x, z]) => [x, ground(x, z), z, 1.04]),
  ]
  for (const bed of beds) {
    if (!bed.length) continue
    const mesh = new T.InstancedMesh(geo, mat, bed.length)
    mesh.name = 'Garden agaves'
    mesh.receiveShadow = true
    bed.forEach(([x, y, z, h, height, tint], i) => {
      obj.position.set(x, y, z)
      obj.rotation.y = x * 1.7 + z
      if (tint) mesh.setColorAt(i, tint)
      if (height === undefined) obj.scale.setScalar(h * (1 + 0.13 * Math.sin(17 * x + z)))
      else obj.scale.set(h, height, h)
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)
    })
    scene.add(clipped(mesh, 62, 28))
  }
}
