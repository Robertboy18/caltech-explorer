import { CylinderGeometry } from 'three'
import {
  labDatum, labDeck, labCoping, labNorth, labEdges, labScreens, labPlant,
  terraceFloor, terraceWall, terraceRim, terraceTables, planting,
} from '../north/northRoofs'
import { quantumSunshade } from '../other/southBlades'
import { terraceFurniture } from './quantumTerrace'
import { hedge } from '../grounds/walkDetails'

const parasol = new CylinderGeometry(.19,1,1,8)

// Mapped Holliston setbacks. The lobby return and brick relief are estimated
// from the two November 2026 views. The laboratory rear is opaque.
export function quantumLab(b, g) {
  const y = g(248.52, -343)
  const stone = '#e5d6bf',
    joint = '#bcae98',
    steel = '#292b2c'
  const box = (x, v, z, ...args) => b.box(x, y + v, z, ...args)
  function mass(x0, x1, z0, z1, h, base = -2, capZ0 = z0 - 0.04) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      capZ1 = z1 + 0.04
    box(x, (h + base) / 2, z, x1 - x0, h - base, z1 - z0, stone)
    box(x, h, (capZ0 + capZ1) / 2, x1 - x0 + 0.08, 0.095, capZ1 - capZ0, joint)
  }
  const above = elevation => elevation - labDatum
  const deck = above(labDeck),
    wallTop = above(labCoping - .1),
    coping = above(labCoping)
  mass(244.4, 290.11, labNorth, -345.18, deck - 0.0475)
  // Its cap starts where the north cap ends, so the two never overlap.
  mass(251.56, 290.15, -345.18, -337.22, deck - 0.0475, -2, -345.14)
  function block(x0, x1, z0, z1, base, top, color) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
    box(x, (base + top) / 2, z, x1 - x0, top - base, z1 - z0, color)
  }
  // The 2021 photo resolves the stepped sill behind the terrace.
  const floor = above(terraceFloor), rim = above(terraceWall)
  block(275.36,290.23,-337.22,-330.91,-2,floor-.12,stone)
  block(275.36,290.23,-337.22,-330.91,floor-.12,floor,'#9a7867')
  for (const edge of terraceRim) {
    block(...edge,floor,rim-.09,stone)
    block(...edge,rim-.09,rim,joint)
  }
  quantumSunshade((x,Y,z,...rest)=>box(x,above(Y),z,...rest))
  const [l,r,t,d,h] = planting
  block(l,r,t,d,floor,floor+.5,'#887c70')
  for(let i=0;i<5;i++) {
    const u = l + (r-l)*i/5
    block(u,u+(r-l)/5,t,d-.27*(i%2),floor+.5,above(h)-.08*(i%3),i%2?'#65754a':'#536644')
  }
  terraceFurniture(b,y+floor,terraceTables)
  for (const [x,z] of terraceTables) {
    box(x,floor+1.04,z,.07,2.08,.07,steel)
    b.shape(parasol,x,y+above(10.78),z,1.14,.24,1.14,'#e8e4d9')
  }

  // Slim parapet around the main deck, open where the west projection rises.
  for (const edge of labEdges) {
    block(...edge, deck, wallTop, stone)
    block(...edge, wallTop, coping, joint)
  }
  // Silver screen on the west, north and south; the survey shows the east open.
  for (const [runs, color] of [[labScreens, '#c6c9c9'], [labPlant, '#d3d6d4']])
    for (const [l,r,t,d,h] of runs) block(l,r,t,d,deck,above(h),color)
  for (const h of [2.83, 5.66, 8.49]) {
    box(244.39, h, (labNorth - 345.18) / 2, 0.033, 0.03, -345.18 - labNorth, joint)
    box(267.25, h, labNorth - 0.01, 45.72, 0.03, 0.03, joint)
    if (h < floor) box(290.24, h, -334.06, 0.03, 0.03, 6.31, joint)
  }
  for (let i = 1; i <= 3; i++)
    box(244.39, wallTop / 2, labNorth + i * 3.42, 0.03, wallTop, 0.027, joint)
  // The projecting upper block has a staggered, undulating brick face.
  mass(248.44, 254.4, -344.29, -338.05, 11.92, 5.86)
  for (let j = 0; j < 46; j++) {
    for (let i = 0; i < 24; i++) {
      const u = i + (j % 2) * 0.5
      const wave = Math.cos(u * 0.86 + j * 0.32) + Math.cos(u * 0.86 - j * 0.36)
      const depth = 0.069 + 0.029 * wave
      box(
        248.44 - depth / 2,
        5.94 + j * 0.129,
        -344.16 + u * 0.255,
        depth,
        0.119,
        0.247,
        '#ebdeca',
      )
    }
  }
  const height = 5.84
  function curtain(x, z, width, count, angle) {
    const pane = (u, v, w, h, d, c) =>
      box(
        x + u * Math.sin(angle),
        v,
        z + u * Math.cos(angle),
        d,
        h,
        w,
        c,
        angle,
      )
    pane(0, height / 2, width, height, 0.105, '#415c6b')
    for (let i = 0; i <= count; i++)
      pane(width * (i / count - 0.5), height / 2, 0.077, height, 0.18, steel)
    for (const v of [0.08, 3.39, height]) pane(0, v, width, 0.079, 0.19, steel)
  }
  // Continuous glass around the southwest corner ends at the solid return.
  box(254.37, 1.9, -340.8, 11.56, 7.8, 7.16, stone)
  curtain(248.55, -340.765, 7.09, 6, 0)
  curtain(254.32, -337.18, 11.54, 10, Math.PI / 2)
  for (const z of [-344.26, -343.08, -341.9])
    box(248.41, 1.43, z, 0.15, 2.86, 0.079, steel)
  for (const z of [-343.19, -342.97])
    box(248.29, 1.21, z, 0.08, 0.59, 0.041, '#b5a58c')
  box(248.39, 2.87, -343.08, 0.16, 0.11, 2.44, steel)
  hedge(b, g, 249.38, -335.57, 17.9, 0, 2.16)
  hedge(b, g, 243.4, -358.7, 0, 11.16, 0.73)
}
