import { lightweight } from '../../engine/quality'
import { bentChair, burl, liveEdge, oakTable, stoolShell, pedestal } from './marketFurniture'
import { marketDoor, doorFrame, counterWindows, patioGlass } from './marketDoor'
import { air, shower } from '../../engine/weather'
import { cafePatio } from './cafePatio'
import * as T from 'three'
import { roomKit, painted, polishedFloor, counterProbe, prepareRoom, warmRoom } from '../../interiors/roomKit'
import { conversation } from '../../gameplay/marketTalk'
import { patronCount, diningCrowd } from '../../gameplay/diningCrowd'
import { cafe, marketExit } from '../../gameplay/cafe'
import { counterService } from '../../gameplay/counterService'
import { shadeCounters } from './worktopShade'
import { market, menu } from './market'
import { lightMarket, marketSlab } from './marketLight'
import { serviceLine, storeLobby } from './storeLobby'

// North doors in campus coordinates (130.2,25.55); local east glass at x=-3.3.
// See docs/realism.md for the matched views and the limits of this survey.
const dark = '#26252b',
  metal = '#9f9fa0',
  white = '#eeede8',
  red = '#e11323'
const pi = Math.PI

function shell({ box, drum, solid, panel }) {
  const frame = '#29292a'
  // End the lower deck at the gallery edge beside the Caltech Store.
  box(2.6, 4.28, -8.2, 12.1, .21, 27.4, '#272629')
  box(10.25, 4.28, -4.3, 3.2, .21, 19.6, '#272629')
  // Folded ribs of the dark exposed deck, behind the suspended lights.
  for (let j = 0; j < 85; j++) box(1.27, 4.139, 5.2 - j * 0.32, 9.14, 0.075, 0.106, '#3e3d40')
  // The lounge opens up to the south. A service wall separates the C-store.
  box(11.72, 2.12, 1.25, 0.2, 4.24, 8.5, white)
  box(8.8, 2.12, -2.79, 5.94, 4.24, 0.16, white)
  box(5.92, 2.12, -8.409, 0.2, 4.24, 11.274, white)
  box(5.79, 0.08, -8.401, 0.075, 0.16, 11.28, dark)
  box(9.79, 2.12, 5.43, 4.1, 4.24, 0.17, white)
  box(4.76, 0.12, 5.32, 5.93, 0.24, 0.19, metal)
  box(-2.45, 0.12, 5.32, 1.71, 0.24, 0.19, metal)
  for (const x of [-3.31, -1.51, ...counterWindows]) {
    box(x, 2.1, 5.38, 0.079, 4.2, 0.17, frame)
  }
  for (const [x, w] of [
    [-2.425, 1.75],
    [4.613, 6.126],
  ])
    box(x, 0.21, 5.38, w, 0.064, 0.165, frame)
  for (const y of [3.19, 3.99]) box(2.2, y, 5.38, 11.06, 0.064, 0.165, frame)
  box(4.65, 1.75, 5.4, 6.14, 3.09, 0.018, '#b0dbdf', 'glass')
  box(-2.48, 1.75, 5.4, 1.69, 3.09, 0.018, '#b0dbdf', 'glass')
  for (let j = 1; j < counterWindows.length; j++) {
    const left = counterWindows[j - 1], right = counterWindows[j]
    box((left + right) / 2, .647 - marketDoor.rise, 5.316, right - left - .082, .847, .014, '#9fb8ac')
  }
  // One translucent woven screen across four independently lowered bays.
  // Leave gaps at the window posts so there is no dark outline in the glass.
  const shades = painted(896, 272, c => {
    const g = c.createLinearGradient(0, 0, 0, 272)
    g.addColorStop(0, '#161818fc')
    g.addColorStop(.14, '#202427f0')
    g.addColorStop(.94, '#30363bd9')
    g.addColorStop(1, '#292e31e1')
    for (let i = 0; i < 4; i++) {
      const x = 5 + i * 224, h = i === 3 ? 251 : 272
      c.fillStyle = g
      c.fillRect(x, 0, 214, h)
      c.fillStyle = '#a9aebb0d'
      for (let y = 1; y < h; y += 3) c.fillRect(x, y, 214, 1)
    }
  })
  const blind = panel(-3.19, 3.12, 5.38 - 2 * 1.437, 4 * 1.437, 1.74, shades, pi / 2)
  Object.assign(blind.material, { transparent: true, depthWrite: false, alphaTest: .1 })
  blind.material.side = T.DoubleSide
  blind.material.forceSinglePass = true
  blind.renderOrder = 1
  for (let j = 0; j <= 19; j++) {
    const z = 5.38 - j * 1.437
    if (j !== 18) box(-3.295, 2.1, z, 0.181, 4.2, 0.058, frame)
    if (j % 5 === 4) {
      solid(-3.15, z, 0.36, 0.29)
      box(-3.15, 2.08, z, 0.36, 4.16, 0.29, '#393738')
    }
    // Partially lowered roller shades along the slab. The upper edge
    // returns to the ceiling, leaving the courtyard visible at eye level.
    if (j < 4) {
      const low = j === 3 ? 2.39 : 2.25
      box(-3.165, 3.96, z - .718, .086, .092, 1.376, '#404345')
      box(-3.18, low, z - .718, .032, .024, 1.35, '#22262a')
    }
    if (j < 17) box(-3.3, 1.73, z - 0.718, 0.018, 3.03, 1.389, '#a6d0dc', 'glass')
  }
  for (const y of [3.19, 3.99])
    box(-3.295, y, -8.265, .2, .065, 27.32, frame)
  // Stop the glass wall's raised sill at the door jambs. The two leaves
  // have their own low rails, on the same plane as the entrance pulls.
  const middle = marketDoor.originZ - patioGlass.z
  const opening = 2 * patioGlass.halfLeaf
  // Set the final bays into the patio frame, behind the near side of
  // the aluminium rails. A continuous pane here would veil both leaves.
  const east = marketDoor.x - patioGlass.x
  for (const [a, b] of [[-21.925, middle-opening], [middle+opening, 5.38 - 17 * 1.437]])
    box(east - .014, 1.73, (a+b)/2, .018, 3.03, b-a, '#a6d0dc', 'glass')
  const doorPane = east - patioGlass.pane
  for (const s of [-1, 1])
    box(doorPane, 1.335, middle + s * patioGlass.halfLeaf,
      .018, 2.4, opening - .111, '#bad7d7', 'glass')
  box(doorPane, 2.889, middle, .018, .558, opening * 2, '#a6d0dc', 'glass')
  for (const [a, b] of [[-21.925, middle-opening], [middle+opening, 5.395]])
    box(-3.295, .16, (a+b)/2, .2, .23, b-a, frame)
  // Pankow cafeteria views 1 and 6 show fixed sidelights beside the pair.
  const { reveal, half, top, head, leaf, bar } = marketDoor
  const face = marketDoor.originZ - marketDoor.z
  const inner = 5.14,
    glassWall = marketDoor.originZ - marketDoor.wall
  const jamb = (half + reveal) * 0.5
  doorFrame(
    (x, y, w, h) => box(x, y, face - 0.031, w, h, 0.062, '#393638'),
    (x, y, w, h) => box(x, y, face - 0.04, w, h, 0.023, '#b1cfde', 'glass'),
  )
  box(0, (top + head) / 2, (inner + glassWall) / 2, 2 * reveal, top - head, glassWall - inner, red)
  for (const s of [-1, 1]) {
    box(jamb * s, top / 2, (inner + glassWall) / 2, half - reveal, top, glassWall - inner, red)
    solid(jamb * s, (inner + glassWall) / 2, half - reveal, glassWall - inner)
    box(jamb * s, 1.579, inner - 0.004, half - reveal, 0.012, 0.008, '#921725')
    box(s * leaf, (top + 3.19) / 2, 5.38, 0.052, 3.19 - top, 0.123, frame)
    // Push bars, latch housings and overhead closers.
    box(0.47 * s, bar, face - 0.137, 0.857, 0.039, 0.044, '#a3a09c', 'metal')
    for (const x of [0.077, 0.897])
      box(x * s, bar, face - 0.091, 0.056, 0.065, 0.092, '#555256', 'metal')
    box(s * 0.066, bar - 0.036, face - 0.093, 0.049, 0.192, 0.055, '#777778', 'metal')
    box(s * 0.54, 2.439, face - 0.116, 0.308, 0.091, 0.112, '#aaa9a4', 'metal')
    box(s * 0.55, 2.508, face - 0.178, 0.346, 0.018, 0.045, '#68676b', 'metal')
    for (const y of [0.28, 1.26, 2.28])
      box(leaf * s, y, face - 0.07, 0.023, 0.086, 0.041, metal, 'metal')
  }
  box(-jamb, 1.086, inner - 0.02, 0.1, 0.144, 0.041, '#ac1421')
  box(-jamb, 1.097, inner - 0.051, 0.062, 0.023, 0.044, '#fff8ee', 'light')
  box(0, 0.003, 5.3, 2 * reveal, 0.012, 0.16, '#85817c')
  box(0, 3.146, inner, 0.41, 0.03, 0.107, frame)
  panel(
    0,
    3.061,
    inner,
    0.298,
    0.157,
    painted(288, 152, (c, w, h) => {
      c.fillStyle = '#15231d'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#60e75b'
      c.font = 'bold 139px sans-serif'
      c.fillText('EXIT', 14, 126, w - 26)
    }),
    pi,
  )
  // Both entrance and collection mats carry the same orange lettering.
  const logo = painted(616, 152, (c, w, h) => {
    c.fillStyle = '#191c23'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ef9229'
    c.font = 'bold 142px sans-serif'
    c.textAlign = 'center'
    c.fillText('Caltech', w / 2, 127)
  })
  box(0, 0.007, 4.865, 1.856, 0.014, 0.709, '#15181e')
  panel(0, 0.015, 4.865, 1.764, 0.459, logo, pi, -pi / 2)
  box(1.04, 0.009, 1.63, 0.949, 0.018, 3.52, '#191c23')
  panel(1.05, 0.019, 2.6, 1.3, 0.317, logo, -pi / 2, -pi / 2)
  // Exposed ducts with collars, drops, diffuser rings and suspended strips.
  for (const x of [-2.15, 0.91, 3.29]) {
    drum(x, 3.836, -8.18, 0.453, 27.24, 0.453, '#48474b', 'matte', 0, pi / 2)
    for (let j = 0; j < 17; j++)
      drum(x, 3.836, 4.69 - j * 1.52, 0.468, 0.028, 0.468, '#39383b', 'matte', 0, pi / 2)
  }
  // The queue view shows the underside of a dark grid between the ducts.
  // Run the webs up to the deck and leave a shadow line below each crossing.
  for (const x of [-0.61, 1.58, 4.78]) {
    box(x, 3.898, -8.18, 0.082, 0.438, 27.16, '#30323a')
    box(x, 3.664, -8.18, 0.158, 0.032, 27.16, '#353943')
  }
  for (let j = 0; j < 11; j++) {
    const z = 4.45 - j * 2.42
    box(1.09, 3.96, z, 8.76, 0.4, 0.19, dark)
    box(1.09, 3.747, z, 8.76, 0.038, 0.32, '#393939')
    drum(1.18, 3.71, z, 0.027, 8.8, 0.027, '#922e28', 'matte', 0, 0, pi / 2)
    for (const x of [-1.29, 1.97]) {
      if (x > 0 && j < 3) continue
      for (const s of [-1, 1]) drum(x + s * 0.96, 3.76, z, 0.009, 0.9, 0.009, metal)
      box(x, 3.321, z, 2.21, 0.094, 0.109, '#aeb2bc')
      box(x, 3.264, z, 2.18, 0.023, 0.101, '#edf5ff', 'light')
    }
    const x = j % 2 ? -2.44 : 0.13
    drum(x, 3.66, z - 1.09, 0.38, 0.67, 0.38, '#3f4146')
    for (let i = 0; i < 4; i++) {
      drum(
        x,
        3.352 - i * 0.036,
        z - 1.09,
        0.81 - 0.153 * i,
        0.038,
        0.81 - 0.153 * i,
        i % 2 ? '#898987' : '#e5e5e1',
        i % 2 ? 'metal' : 'light',
      )
    }
  }
  // Floor-to-ceiling transmittance is approximate. Keep the adjacent room
  // opaque where the public photos stop.
  for (let j = 0; j < 4; j++) {
    const z = 3.95 - j * 1.98
    box(9.63, 3.08, z, 3.33, 0.12, 0.135, white)
    box(9.63, 3.01, z, 3.29, 0.023, 0.12, '#fff8df', 'light')
  }
}

function seating({ box, drum, solid, contact, seats, random, profile, panel }) {
  const patrons = []
  const maple = profile('Plywood', 'wood', bentChair())
  const stool = profile('Study stool', 'matte', stoolShell())
  const base = profile('Pedestal', 'matte', pedestal())
  const rail = { reach: 0.208, height: 0.296 }
  function chair(x, z, high, tone, yaw, slab = false) {
    solid(x, z, 0.482, 0.472, false, yaw)
    contact(x, z, 0.415, 0.413, 0.21, yaw)
    if (!high) {
      const tints = slab
        ? ['#be8a5c', '#c79463', '#b47f55', '#c38756']
        : ['#ead4b9', '#f2e2d3', '#eedabe', '#fff5e8']
      maple(x, 0, z, tints[tone % 4], yaw)
      const c = Math.cos(yaw),
        s = Math.sin(yaw)
      // Twin dark straps run under the seat, then up behind it to the back.
      if (slab)
        for (const v of [-0.075, 0.075])
          for (const [u, y, w, h, roll] of [
            [0.1595, 0.446, 0.071, 0.008, 0.2],
            [0.1933, 0.5715, 0.008, 0.239, 0.006],
          ])
            box(x + u * c + v * s, y, z - u * s + v * c, w, h, 0.012, '#29282a', 'metal', yaw, 0, roll)
      for (const a of [-0.185, 0.185])
        for (const b of [-0.124, 0.124])
          contact(x + a * c + b * s, z - a * s + b * c, 0.04, 0.096, 0.63, yaw)
      return
    }
    stool(x, 0, z, '#f4f0e8', yaw)
    for (const a of [-1, 1]) {
      const v = z + 0.182 * a
      box(x, 0.008, v, 0.485, 0.016, 0.016, metal, 'metal')
      contact(x, v, 0.487, 0.027, 0.41)
      for (const b of [-1, 1])
        box(x + 0.198 * b, 0.383, v, 0.014, 0.759, 0.014, metal, 'metal', 0, 0, 0.105 * b)
    }
    box(x - Math.cos(yaw) * rail.reach, rail.height - 0.009, z, 0.018, 0.018, 0.38, metal, 'metal')
  }
  // Long live-edge slab against the east window bank.
  const { x: center, z: middle, length } = oakTable
  solid(center, middle, 0.91, length, false)
  contact(center, middle, 0.965, length, 0.25)
  profile('Dining slab', 'wood', liveEdge(random), burl())(center, 0.737, middle, '#dcc8b2')
  // Open trestles visible under the slab. Member sizes are estimates.
  for (const z of [middle - length * .41, middle, middle + length * .41]) {
    for (const s of [-1, 1]) box(center + s * 0.24, 0.402, z, 0.08, 0.584, 0.091, '#493529')
    box(center, 0.22, z, 0.41, 0.07, 0.07, '#493529')
    box(center, 0.055, z, 0.77, 0.11, 0.15, '#392c27')
  }
  box(center, 0.22, middle, 0.08, 0.06, length * .82, '#493529')
  for (let j = 0; j < 9; j++) {
    const z = -2.67 + j * 0.69
    for (const s of [-1, 1]) {
      const x = center + s * (0.697 + random() * 0.052)
      chair(x, z, false, j + s + 1, s > 0 ? 0 : pi, true)
      if (s > 0) seats.push({ x, z, y: 1.22, yaw: -pi / 2 })
      else if (j === 1 || j === 6) patrons.push([x, z, pi / 2, 0.458, 0.7805])
    }
    // Small stainless clips sit directly on the slab. One table number
    // is readable in the photographer's view over the end of the table.
    drum(center, 0.786, z, 0.074, 0.012, 0.074, '#b3b6b9', 'metal')
    drum(center, 0.796, z, 0.048, 0.013, 0.048, metal, 'metal')
    drum(center, 0.891, z, 0.005, 0.182, 0.005, metal, 'metal')
    for (const a of [-1, 1]) {
      box(center, 0.993, z + a * 0.009, 0.005, 0.031, 0.004, metal, 'metal', 0, a * 0.51)
      box(center, 1.016, z + a * 0.009, 0.005, 0.023, 0.004, metal, 'metal', 0, -a * 0.71)
    }
    if (j === 6) {
      const number = painted(96, 114, (c, w, h) => {
        c.fillStyle = '#fffdf4'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#192439'
        c.textAlign = 'center'
        c.font = 'bold 81px Arial'
        c.fillText('26', w / 2, 86, w - 10)
      })
      box(center, 1.059, z, 0.004, 0.108, 0.092, white)
      for (const s of [-1, 1])
        panel(center + s * 0.0023, 1.059, z, 0.092, 0.108, number, (s * pi) / 2)
    }
  }
  // Round tables and taller study tables along the glass.
  for (const [i, z] of [-5.1826, -7.6126, -10.12, -13.46, -16.18, -18.43].entries()) {
    const high = z < -11,
      h = high ? 1.049 : 0.761,
      x = high ? -1.708 : -1.65 + 0.097 * Math.sin(2 * i)
    solid(x, z, 1.17, high ? 1.87 : 1.16)
    if (high) {
      box(x, h, z, 1.071, 0.063, 1.87, '#674837', 'wood')
      drum(x, h / 2, z, 0.099, h, 0.099, metal, 'metal')
      drum(x, 0.037, z, 0.644, 0.063, 0.644, metal, 'metal')
    } else {
      // Fill just the pocket between the angled backs and the glass.
      solid(x - 1.1, z, 0.1, 0.1, false, pi / 4, 0.85)
      drum(x, h, z, 1.16, 0.043, 1.16, '#fffafa')
      base(x, 0, z, '#f4ede3')
    }
    for (const s of [-1, 1])
      for (const dz of [-0.338, 0.338]) {
        const px = x + s * 0.745,
          pz = z + dz
        const facing = high ? (-s * pi) / 2 : Math.atan2(-s * 0.745, -dz)
        chair(px, pz, high, i + s + 1, facing + pi / 2)
        if (dz > 0 && ((s === -1 && i % 2 === 0) || (s === 1 && i === 2)))
          patrons.push([
            px,
            pz,
            facing,
            high ? 0.763 : 0.458,
            h + (high ? 0.0315 : 0.0215),
            high ? rail : undefined,
          ])
      }
  }
  // A second staggered row sits directly beside the backless queue seats.
  for (const z of [-6.19, -9.186]) {
    const x = z < -7 ? 0.997 : 1.097
    solid(x, z, 0.974, 0.974)
    drum(x, 0.745, z, 0.981, 0.045, 0.981, '#f3ebe3')
    drum(x, 0.367, z, 0.094, 0.733, 0.094, '#58585d', 'metal')
    drum(x, 0.035, z, 0.588, 0.059, 0.588, '#65636a', 'metal')
    for (const s of [-1, 1]) {
      const cz = z + s * 0.717
      solid(x, cz, 0.457, 0.46)
      box(x, 0.449, cz, 0.447, 0.042, 0.452, '#a57954', 'wood')
      box(x, 0.726, cz + s * 0.219, 0.422, 0.295, 0.042, '#a5724c', 'wood', 0, s * 0.094)
      for (const r of [-1, 1]) {
        box(
          x + r * 0.187,
          0.359,
          cz + s * 0.197,
          0.031,
          0.696,
          0.03,
          '#323032',
          'metal',
          0,
          s * 0.067,
        )
        box(
          x + r * 0.187,
          0.215,
          cz - s * 0.164,
          0.03,
          0.432,
          0.031,
          '#323032',
          'metal',
          0,
          -s * 0.084,
        )
      }
      if (s < 0) patrons.push([x, cz, 0, 0.484, 0.7675])
      else seats.push({ x, z: cz, y: 1.22, yaw: 0 })
    }
    drum(x - 0.124, 0.841, z + 0.149, 0.083, 0.152, 0.083, '#f5f0e5')
    drum(x - 0.124, 0.921, z + 0.149, 0.086, 0.014, 0.086, dark)
    box(x, 0.776, z - 0.134, 0.362, 0.015, 0.251, '#46474a', 'metal')
    box(x, 0.878, z - 0.024, 0.351, 0.209, 0.015, '#78797c', 'metal', 0, 0.244)
    box(x, 0.879, z - 0.032, 0.325, 0.182, 0.013, '#486989', 'matte', 0, 0.244)
  }
  for (const [z, color] of [
    [-13.23, '#627e9b'],
    [-17.9, '#547598'],
  ]) {
    for (let j = z === -13.23 ? -1 : -2; j <= 2; j++) {
      const cz = z + j * 0.73
      solid(0.92, cz, 0.848, 0.727, false)
      contact(0.92, cz, 0.78, 0.72, 0.63)
      box(0.92, 0.28, cz, 0.813, 0.287, 0.721, color)
      box(0.64, 0.59, cz, 0.19, 0.502, 0.722, j % 3 ? color : '#b2b7b8', 'matte', 0, 0, 0.096)
      box(0.989, 0.439, cz, 0.669, 0.097, 0.713, j % 3 ? color : '#b2b7b8')
      for (const s of [-1, 1])
        for (const r of [-1, 1])
          drum(0.92 + s * 0.316, 0.073, cz + r * 0.29, 0.033, 0.146, 0.033, metal)
      seats.push({ x: 1.04, z: cz, y: 1.21, yaw: pi / 2 })
    }
    for (const s of [-1, 1]) {
      const cz = z + s * 0.86
      solid(2.19, cz, 0.93, 0.93)
      drum(2.19, 0.521, cz, 0.949, 0.05, 0.949, s < 0 ? white : '#ae794c')
      drum(2.19, 0.258, cz, 0.063, 0.517, 0.063, '#46464a')
      drum(2.19, 0.044, cz, 0.392, 0.044, 0.392, '#46464a')
      solid(3.097, cz, 0.512, 0.512)
      drum(3.097, 0.235, cz, 0.526, 0.453, 0.526, s > 0 ? '#b93737' : '#35486e')
    }
  }
  // Low counter against the lounge wall, with a bank of pumps.
  solid(5.44, -4.99, 0.645, 2.34)
  box(5.44, 0.47, -4.99, 0.645, 0.935, 2.34, metal, 'metal')
  box(5.44, 0.96, -4.99, 0.684, 0.065, 2.36, dark)
  for (const z of [-4.12, -4.5]) {
    drum(5.46, 1.204, z, 0.327, 0.423, 0.327, metal, 'metal')
    drum(5.46, 1.422, z, 0.341, 0.079, 0.341, dark)
    box(5.274, 1.17, z, 0.134, 0.084, 0.051, dark)
  }
  for (let j = 0; j < 7; j++) {
    const z = -5.97 + 0.17 * j
    drum(5.51, 1.155, z, 0.131, 0.329, 0.131, ['#9c4928', '#421f14', '#bd7636'][j % 3])
    drum(5.51, 1.174, z, 0.134, 0.16, 0.134, white)
    box(5.48, 1.38, z, 0.033, 0.126, 0.023, dark)
    box(5.44, 1.443, z, 0.11, 0.028, 0.03, metal)
  }
  return patrons
}

function studyDetails({ box, drum }) {
  for (const z of [-2.09, 0.29, 2.302]) {
    drum(-1.66, 0.857, z, 0.091, 0.154, 0.091, '#e4decc')
    drum(-1.66, 0.94, z, 0.096, 0.013, 0.096, dark)
    box(-1.69, 0.794, z + 0.179, 0.234, 0.028, 0.173, '#244d68', 'matte', 0.21)
    box(-1.69, 0.805, z + 0.179, 0.219, 0.01, 0.16, '#ded5be', 'matte', 0.21)
  }
}

// Keep the assembly private until every piece, including the floor, is
// complete. A flyover can pause it and a jump out of the district cancels it.
export function* redDoor(base) {
  const kit = roomKit(51, { smallParts: true })
  let room
  try {
    shell(kit)
    market(kit)
    const patrons = seating(kit)
    studyDetails(kit)
    serviceLine(kit, menu)
    const westWindow = storeLobby(kit)
    yield
    const people = diningCrowd(kit.assembly, patrons, [[4.477, -0.58, -0.917]])
    const serve = counterService(kit.assembly)
    const finishes = kit.finish()
    yield
    const scenery = new T.Group()
    kit.scene.add(scenery)
    const patio = cafePatio(kit, scenery, base)
    scenery.traverse((o) => o.layers.set(2))
    yield
    const floor = polishedFloor(kit, -3.32, -22, 15.08, 27.41, marketSlab)
    room = openMarket(kit, people, serve, finishes, scenery, patio, floor, westWindow, patrons)
    return room
  } finally {
    if (!room) kit.dispose()
  }
}

function openMarket(kit, people, serve, finishes, scenery, patio, floor, westWindow, patrons) {
  const { scene, assembly: model, blocked, seats, dispose } = kit
  shadeCounters(model)
  lightMarket(finishes, floor)
  const cam = new T.PerspectiveCamera(68, 1, 0.035, 82)
  // The low resolution floor reflection always uses the local scenery.
  cam.layers.enable(2)
  floor.mirror.getReflectionCamera(cam).layers.enable(2)
  const sky = new T.HemisphereLight(0xf6f7ff, 0xdbcbbd, 2.11)
  const fill = new T.DirectionalLight(0xffedd1, 1)
  fill.position.set(-8, 7, 5)
  const sun = new T.DirectionalLight(0xffeacb, 1)
  const counter = new T.PointLight(0xffebcf, 5, 8, 1.5)
  counter.position.set(1.58, 2.56, 1.15)
  const lounge = new T.PointLight(0xffebcd, 6, 13, 1.4)
  lounge.position.set(1.1, 2.94, -9.9)
  scene.add(sky, fill, sun, counter, lounge)
  scene.background = new T.Color()
  scene.fog = new T.Fog(0xcddbe1, 26, 82)
  const probe = counterProbe(scene, finishes, floor.dry)
  const clearDay = new T.Color('#b7dff7')
  const target = conversation(patrons)
  let occupied = 0
  let drops, preparedLow
  function light(day, low, dir = [0, 1, 0], renderer, localView = low) {
    const cloud = air.overcast.value
    const diffuse = day * (1 - cloud * .23)
    occupied = patronCount(day,patrons.length)
    people(day, cam)
    floor.update(diffuse, low, cloud > .8 ? [0, 1, 0] : dir)
    patio(day, cloud)
    westWindow(diffuse)
    sky.intensity = 1.03 + 0.53 * day
    fill.intensity = 0.13 + diffuse * 1.15
    sun.position.set(-dir[0], dir[1], -dir[2])
    sun.intensity = day * (1 - cloud) * 0.39 * T.MathUtils.smoothstep(dir[0], 0, 0.54)
    counter.intensity = 5.9 - 2.55 * day
    lounge.intensity = 7 - 1.8 * day
    scene.background.set('#142639').lerp(clearDay, day).lerp(air.skylight.value, cloud)
    scene.fog.color.copy(scene.background)
    if (localView && air.rainfall.value && !drops) {
      drops = shower(scenery, true)
      drops.layers.set(2)
    }
    if (drops) drops.visible = localView && air.rainfall.value > 0
    if (renderer && preparedLow !== low) {
      if (low) probe.clear()
      else probe.prepare()
      prepareRoom(renderer, scene, cam, low ? null : floor.mirror)
      preparedLow = low
    }
    probe.update(renderer, day, low, people)
  }
  light(1, false)
  return {
    scene,
    model,
    // While outside, the interior furniture is on the campus instead of
    // in this scene. Prepare it and the separate window layers in stages.
    warm(renderer) {
      const low = lightweight(renderer.domElement.dataset.quality)
      const views = warmRoom(renderer, scene, cam, floor.mirror, {
        next() {
          preparedLow = low
        },
      })
      return warmRoom(renderer, scene, cam, floor.mirror, {
        subject: model,
        probe: low ? null : probe,
        next: views,
      })
    },
    // Daylight through the glass is dimmer than direct outdoor light.
    windowLight(day) {
      people(day)
      westWindow(day)
      floor.update(day, true, [0, 1, 0])
      serve(null)
      probe.clear()
      for (const mat of finishes) {
        if (mat.isMeshBasicMaterial) continue
        mat.color.setScalar(0.52 + day * 0.105)
        mat.emissive.setRGB(0.178, 0.127, 0.078).multiplyScalar(1 - day)
      }
    },
    reset() {
      this.cafe = cafe(seats)
      for (const mat of finishes) {
        mat.color.setScalar(1)
        mat.emissive?.setScalar(0)
      }
    },
    cam,
    seats,
    light,
    get patioRain() { return drops?.visible },
    dispose() {
      drops?.geometry.dispose()
      drops?.material.dispose()
      probe.dispose()
      dispose()
    },
    cafe: cafe(seats),
    speaker(here, yaw) {
      return target(this.cafe.seat || here, yaw, occupied, serve.cashier)
    },
    serviceFrame(now) {
      return serve(this.cafe.service(now))
    },
    get seating() {
      return this.cafe
    },
    start: 4.48,
    exit: marketDoor.threshold,
    exitTo: marketExit,
    blocked: (x, z) =>
      x < -2.99 ||
      x > 11.37 ||
      z >= 5.11 ||
      z < -21.59 ||
      (x > 5.57 && z < -2.44 && z > -14.31) ||
      (x > 10.23 && z <= -14.31) ||
      blocked(x, z),
  }
}
