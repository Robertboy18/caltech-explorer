// East Bridge 201. Project photos, plan scale and remaining estimates in
// docs/feynman-hall.md. The teaching wall is local -z, the exits local +x.
import { BoxGeometry } from 'three'
import { lectureHeight, lectureTiers } from './lectureTiers'
import { doorExit } from '../../interiors/roomBoundary'
import { painted } from '../../interiors/roomKit'
import { demonstrationWall, ceiling, sideWalls } from './feynmanFittings'

const sides = [-1, 1]
const stairDoor = 5.025
const lobbyDoor = -4.607
const tread = '#c3b397'
const post = '#2b2425'
const rise = (z) => lectureHeight('033E', 0, z)

// Bend one low-poly shell across the shoulders. The dark reverse, blue
// cushion and end tablets remain distinct at the eye height of a visitor.
function chairBack(width, height, depth) {
  const geometry = new BoxGeometry(width, height, depth, 4, 1, 1)
  const p = geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const shoulder = (p.getX(i) / (width / 2)) ** 2
    p.setZ(i, p.getZ(i) + p.getY(i) * 0.159 - 0.074 * shoulder)
    if (p.getY(i) > 0) p.setY(i, p.getY(i) - 0.017 * shoulder)
  }
  geometry.computeVertexNormals()
  return geometry
}

function tabletShape() {
  const geom = new BoxGeometry(0.018, 0.36, 0.429, 1, 2, 2)
  const p = geom.attributes.position
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 0 && p.getZ(i) < 0) {
      p.setY(i, -0.121)
      p.setZ(i, -0.173)
    }
  }
  geom.computeVertexNormals()
  return geom
}

function chairs(k, { back, textile, tablet }, count, z, y) {
  const pitch = 0.546
  const width = pitch * count
  k.solid(0, z, width, 0.53, false, 0, y + 1.04)
  k.box(0, y + 0.007, z, width, 0.014, 0.61, '#493e37')
  for (let i = 0; i <= count; i++) {
    const x = (i - count / 2) * pitch
    k.box(x, y + 0.357, z, 0.041, 0.71, 0.29, post)
    k.box(x, y + 0.71, z, 0.055, 0.036, 0.422, '#843b28', 'wood')
    if (i === count) break
    const u = x + pitch / 2
    k.box(u, y + 0.446, z - 0.038, 0.419, 0.107, 0.407, '#395e90', 'upholstery')
    back(u, y + 0.731, z + 0.172, '#262a31')
    textile(u, y + 0.726, z + 0.106, '#3c5c84')
    tablet(x + 0.041, y + 0.505, z - 0.052, '#ecc18e')
    if (!i || i === count - 1) {
      const distance = Math.hypot(u, z + k.d)
      k.seats.push({
        x: u,
        z,
        y: y + 1.2,
        yaw: Math.atan2(-u, z + k.d),
        pitch: Math.atan2(1.32 - y, distance),
      })
    }
  }
}

function auditorium(k) {
  const { edges, count, landing } = lectureTiers[k.code]
  const parts = {
    back: k.profile('Bridge shell', 'leather', chairBack(0.494, 0.617, 0.06)),
    textile: k.profile('Woven inset', 'upholstery', chairBack(0.444, 0.578, 0.078)),
    tablet: k.profile('Folded tablet', 'wood', tabletShape()),
  }
  // Keep the middle uninterrupted. Only the chair on each side of a row
  // is close enough to the stair for a seated interaction.
  for (let i = 0; i <= count; i++) {
    const z = (edges[i] + edges[i + 1]) / 2
    const pitch = edges[i + 1] - edges[i]
    const y = rise(z)
    k.box(0, y / 2, z, k.w * 2, y, pitch, i === landing ? '#cabc9f' : tread)
    if (i === landing) continue
    chairs(k, parts, !i ? 14 : i < landing ? 16 : 18, z, y)
    for (const s of sides) {
      k.box(s * 5.75, y + 0.004, z - pitch / 2 + 0.032, 1.68, 0.012, 0.044, '#3d3630')
    }
  }
}

function guards({ box, solid }) {
  // The zig-zag rail beside the two front banks, with space to pass
  // between each end and the side stair. No rail crosses the bench gap.
  for (const s of sides) {
    const x = s * 4.17,
      z = -3.516
    solid(x, z, 0.78, 0.038, false, 0, 1.16)
    for (const t of sides) box(x + t * 0.37, 0.721, z, 0.032, 0.894, 0.037, post)
    box(x, 1.182, z, 0.803, 0.05, 0.061, '#6c3a26', 'wood')
    box(x, 0.43, z, 0.72, 0.02, 0.026, post)
    for (const t of sides)
      for (let i = 0; i < 6; i++) {
        box(x + t * 0.171, 0.5 + i * 0.12, z, 0.013, 0.175, 0.015, post, 'matte', 0, 0, i % 2 ? 0.8 : -0.8)
      }
  }
}

function exitDoors({ box, panel, w }) {
  const exit = painted(160, 60, (c) => {
    c.fillStyle = '#f1ecd5'
    c.fillRect(0, 0, 160, 60)
    c.textAlign = 'center'
    c.font = 'bold 54px Arial'
    c.fillStyle = '#066339'
    c.fillText('EXIT', 80, 50)
  })
  for (const [z, n] of [
    [lobbyDoor, 2],
    [stairDoor, 1],
  ]) {
    const y = rise(z)
    box(w - 0.048, y + 1.125, z, 0.14, 2.25, n * 0.9 + 0.132, '#39271f')
    for (let i = 0; i < n; i++) {
      const middle = z + (i - (n - 1) / 2) * 0.9
      box(w - 0.124, y + 1.076, middle, 0.05, 2.152, 0.876, '#734329', 'wood')
      for (let j = 0; j < 3; j++) {
        box(w - 0.156, y + 0.376 + j * 0.696, middle, 0.035, 0.547, 0.683, '#512e20', 'wood')
      }
      box(w - 0.191, y + 1.016, middle, 0.063, 0.048, 0.761, '#bf9462', 'metal')
    }
    box(w - 0.058, y + 2.39, z, 0.127, 0.208, 0.528, '#b1a996')
    panel(w - 0.124, y + 2.39, z, 0.509, 0.191, exit, -Math.PI / 2)
  }
}

export function feynmanHall(k) {
  auditorium(k)
  guards(k)
  ceiling(k)
  const display = sideWalls(k)
  exitDoors(k)
  demonstrationWall(k)
  return {
    windowless: true,
    fill: 0.54,
    customDoor: true,
    rise,
    display,
    spawn: { x: 5.32, z: lobbyDoor, yaw: -1.57, pitch: 0.02 },
    ...doorExit(k.w - 0.575, lobbyDoor, 0.834, 'east', stairDoor, 0.434),
  }
}
