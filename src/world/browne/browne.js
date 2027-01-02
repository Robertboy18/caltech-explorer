import { CylinderGeometry, Euler, IcosahedronGeometry, Vector3 } from 'three'
import { browneReturn } from './browneReturn'
import { entryZ, front, lowDeck, mainDeck, portal, porchX, porchZ, signPier, westCanopy, windows } from './brownePlan'
import { hedge } from '../grounds/walkDetails'
import { roomGlow } from '../../engine/lighting'
import { hedgeRun } from '../grounds/bedPieces'

const stucco = '#e5cdb2',
  bronze = '#322e2b',
  stone = '#cba88c'
const darkGlass = '#38454a'
const sides = [-1, 1]

// Brushed U pulls turn back to the meeting stiles. Depth is measured from
// the metal face so that the mounts also work on the recessed leaves.
function pulls(box, face) {
  const nickel = '#a7b3b7'
  for (const s of sides) {
    box(s * 0.135, 1.093, face + 0.095, 0.026, 0.278, 0.027, nickel)
    for (const y of [0.962, 1.224]) {
      box(s * 0.088, y, face + 0.094, 0.104, 0.024, 0.026, nickel)
      box(s * 0.045, y, face + 0.039, 0.028, 0.027, 0.097, nickel)
    }
  }
}

// Views from San Pasqual and the supplied northbound walking tour. Tree
// positions and mature heights are estimates, registered to the path edges.
const westTree = [150.4, 7.8, 3, 12.6]
export const browneTrees = [
  westTree,
  [166.79, -10.14, 3, 6.55, 0, 0, false, .71],
  [184.2, -9.05, 3, 6.3],
  [155.88, -3.51, 3, 10.72],
  [135.83, 17.42, 3, 10.9],
  [146.33, 13.95, 3, 12.2],
  // Surveyed crown on the slope behind the two eastern terrace shades.
  [151.6, 30.1, 3, 9.94, 0, 0, false, 0.78],
]

// A flyer over the west tables can swing the lens into the leaves.
// Approximate the dense sprays only. Keep them out of movement contacts.
export function browneFlightShade(terrain) {
  const [u, v, , h] = westTree
  const center = terrain(u, v) - 0.12 + 0.7 * h
  const radius2 = (0.4 * h) ** 2
  const rise = 0.32 * h
  return (x, z, y) =>
    (x - u) ** 2 + (z - v) ** 2 < radius2 * (1 - ((y - center) / rise) ** 2)
}

export function browneWest(b) {
  // The 2024 terrace view shows a deep flat soffit, a coarse aggregate
  // fascia and narrow openings. Keep the lower two landings unobstructed.
  const wall = (z, y, depth, w, h, d, c, room) =>
    b.box(front - depth, y, entryZ + z, d, h, w, c, 0, 0, 0, room)
  wall(0, 1.56, -0.19, 18.78, 5.42, 0.34, stucco)
  wall(0, 3.62, 0.77, 18.78, 1.14, 2.17, '#d9b898')
  wall(0, 3.047, 0.79, 18.82, 0.04, 2.15, '#ecdac4')
  wall(0, 3.7, 1.84, 18.87, 0.99, 0.15, '#b6957f')
  wall(0, 4.24, 0.78, 18.95, 0.104, 2.45, '#e2cdb2')
  wall(0, 3.134, 1.85, 18.84, 0.081, 0.185, stone)
  for (let j = -4; j <= 4; j++) wall(j * 2.341, 3.68, 1.92, 0.038, 1.02, 0.033, '#dfbfa0')
  b.steps?.solids.box(...westCanopy)
  for (const u of windows) {
    wall(u, 1.74, 0.034, 0.97, 2.45, 0.087, bronze)
    wall(u, 1.71, 0.084, 0.83, 2.25, 0.026, '#40505a')
    wall(u, 0.52, 0.114, 1.11, 0.069, 0.218, stone)
    wall(u, 2.24, 0.118, 0.941, 0.052, 0.085, bronze)
  }
  wall(0, 1.37, 0.04, 2.074, 2.87, 0.151, bronze)
  // Both leaves and the light over them open on one lobby.
  const door = roomGlow(front, 1.2, entryZ)
  wall(0, 2.51, 0.121, 1.94, 0.432, 0.037, darkGlass, door)
  wall(0, 0.021, 0.151, 2.08, 0.044, 0.331, '#88786d')
  for (const s of sides) {
    wall(s * 0.481, 1.205, 0.138, 0.875, 1.921, 0.037, darkGlass, door)
    wall(s * 0.48, 1.031, 0.19, 0.951, 0.065, 0.101, bronze)
    wall(s * 0.987, 1.38, 0.136, 0.069, 2.75, 0.078, '#635548')
    wall(s * 1.56, 1.676, 0.043, 0.091, 2.74, 0.075, stone)
  }
  wall(0, 1.12, 0.143, 0.116, 2.199, 0.063, bronze)
  pulls(wall, 0.1745)
  wall(0, 2.9, 0.23, 0.492, 0.102, 0.25, bronze)
  wall(0, 2.863, 0.26, 0.38, 0.05, 0.183, '#ffe4a8')
  wall(0, 0.014, 0.724, 2.09, 0.026, 1.14, '#514339')
  // Surface-mounted conduit at the south return.
  for (const k of [0, 1]) {
    wall(8.23, 2.5 - k * 0.134, 0.059, 2.12, 0.044, 0.054, '#ac8a74')
    wall(7.19 + k * 0.119, 1.892 - k * 0.134, 0.059, 0.044, 1.23, 0.054, '#ac8a74')
  }
}

function porchLantern(b, x, z, angle) {
  const a = Math.sin(angle), c = Math.cos(angle)
  // The ring and thin rain cap extend past the cage. The bulb sits low
  // in the frame, below the dark mounting arm in the Facilities close-up.
  b.box(x + 0.103 * a, 2, z + 0.103 * c, 0.126, 0.167, 0.226, bronze, angle)
  b.box(x, 2, z, 0.089, 0.89, 0.088, bronze)
  b.cyl(x, 1.806, z, 0.071, 0.158, '#fff1c8')
  b.cyl(x, 1.683, z, 0.121, 0.055, bronze)
  b.cyl(x, 2.301, z, 0.209, 0.021, bronze)
  b.cyl(x, 2.353, z, 0.091, 0.084, bronze)
  for (const side of sides)
    b.box(x + side * 0.101 * c, 1.992, z - side * 0.101 * a, 0.017, 0.683, 0.017, bronze)
}

// At the other end of the tile roof, the original plan indents between
// x=183.61 and 185.59. The walk shows paired doors here and another pair in
// the glass ribbon. Both are exterior details, without a known route inside.
function northWindows(b) {
  const box = (...args) => b.box(...args)
  const left = 170.34, right = 183.06, center = (left + right) / 2
  const width = right - left
  box(center, 1.77, -6.488, width, 3.543, 0.175, darkGlass)
  // Keep the interior mullion pitch to the last, narrower light.
  for (let i = 0; i <= 9; i++)
    box(Math.min(right, left + i * 1.504), 1.765, -6.607, 0.081, 3.57, 0.133, bronze)
  for (const v of [0.12, 2.877, 3.495]) box(center, v, -6.614, width, 0.095, 0.116, bronze)

  const east = 184.6, middle = left + 4 * 1.504
  box(183.335, 1.58, -6.598, 0.55, 3.93, 0.574, stucco)
  box(185.795, 1.58, -6.598, 0.41, 3.93, 0.574, stucco)
  box(east, 3.28, -6.582, 2.01, 0.51, 0.603, stucco)
  box(east, 1.48, -6.444, 2.01, 3.1, 0.152, '#282c29')
  const door = roomGlow(east, 1.3, -6.5)
  box(east, 2.732, -6.531, 1.815, 0.439, 0.046, darkGlass, 0, 0, 0, door)
  for (const s of sides) {
    box(east + s * 0.494, 1.338, -6.538, 0.806, 2.184, 0.065, darkGlass, 0, 0, 0, door)
    box(middle + s * 1.011, 1.454, -6.614, 0.083, 2.862, 0.159, bronze)
  }
  for (const x of [middle, east]) {
    const z = x === middle ? -6.59 : -6.538
    const panel = (u, y, depth, w, h, d, c) => box(x - u, y, z - depth, w, h, d, c)
    panel(0, 1.26, 0.02, 0.149, 2.442, 0.158, bronze)
    for (const s of sides) {
      panel(s * 0.511, 1.068, 0.058, 0.927, 0.046, 0.074, '#989894')
      panel(s * 0.728, 2.428, 0.03, 0.246, 0.049, 0.1, '#817d72')
    }
    pulls(panel, 0.099)
  }
  // Orange circular decal on the right leaf. Keep fine marks out of the
  // distant mesh and omit the changing schedule.
  b.fine(() => {
    const point = (i, r) => {
      const angle = Math.PI * (0.1 + i * 0.15)
      return [east - 0.494 - r * Math.cos(angle), 1.549 + r * Math.sin(angle), -6.581]
    }
    for (let i = 0; i < 12; i++)
      b.quad(point(i, 0.122), point(i + 1, 0.122), point(i + 1, 0.042), point(i, 0.042), '#dd6738')
  })
}

function northCourt(b) {
  // Twin openings to a common vestibule. The doors are on the east return.
  const block = (l, r, a, d, top = portal) => {
    b.box((l + r) / 2, (top - 1) / 2, (a + d) / 2, r - l, top + 1, d - a, stucco)
    b.box((l + r) / 2, top, a, r - l, 0.081, 0.125, '#b38c73')
  }
  block(158.65, 160.5, -7.31, -6.85)
  block(158.65, 160.5, -3.45, 0.75)
  const {left,right,back}=signPier
  block(porchX, left, -7.31, 0.75)
  block(left, 166, back, 0.75)
  block(160.5, porchX, -3.3, 0.75)
  block(185.99, 194.26, -7.97, -4.4, lowDeck - 0.045)
  const box = (...args) => b.box(...args)
  box((158.63+left)/2, portal+.036,-3.28,left-158.63,.105,8.11,'#c6b699')
  box((left+166.02)/2,portal+.036,(back+.775)/2,166.02-left,.105,.775-back,'#c6b699')
  box(159.575, 5.44, -5.15, 1.85, 2.28, 3.4, stucco)
  box(162.2, 5.44, -5.25, 3.4, 2.28, 4.12, stucco)
  box((158.514+left)/2,4.39,-7.316,left-158.514,.029,.023,'#ad9178')
  box(162.2, 5.491, -7.321, 0.021, 2.159, 0.021, '#b99d82')
  box(158.74, 3.75, -5.15, 0.2, 1.2, 3.4, bronze)
  box(162.2, 3.75, -7.22, 3.4, 1.2, 0.2, bronze)
  const glass = b.count
  box(158.62, 3.75, -5.15, 0.05, 1.03, 3.23, '#aebbc0')
  box(162.2, 3.75, -7.34, 3.23, 1.03, 0.05, '#aebbc0')
  b.uplight?.(glass, (_, y) => 0.03 + 0.42 * (y - 3.23))
  box(162.2, 1.7, -3.323, 3.4, 3.6, 0.06, '#9e876f')
  box(163.194, 0.012, porchZ, 1.26, 0.035, 2.52, '#29272a')
  box(porchX + 0.088, 1.55, porchZ, 0.2, 3.2, 3.27, bronze)
  const shaded = '#232323'
  const porch = roomGlow(porchX, 1.3, porchZ)
  box(porchX - 0.02, 2.82, porchZ, 0.056, 0.488, 3.08, shaded, 0, 0, 0, porch)
  // The panels meet at x=160.5 and tuck into the east wall above the walk.
  box(162.21, 3.178, -5.23, 3.42, 0.06, 4.02, '#bdab95')
  box(159.575, 3.178, -5.15, 1.85, 0.06, 3.43, '#bdab95')
  const leaf = (u, y, depth, w, h, d, c, room) =>
    box(porchX - depth, y, porchZ + u, d, h, w, c, 0, 0, 0, room)
  leaf(0, 1.267, 0.045, 0.133, 2.53, 0.087, bronze)
  pulls(leaf, 0.0885)
  for (const s of sides) {
    box(158.65, 1.565, -5.15 + s * 1.65, 0.15, 3.21, 0.11, bronze)
    leaf(s * 0.764, 1.355, 0.04, 1.418, 2.236, 0.066, shaded, porch)
    leaf(s * 0.777, 1.07, 0.09, 1.442, 0.069, 0.057, bronze)
    box(162.2 + s * 1.65, 1.57, -7.31, 0.11, 3.21, 0.15, bronze)
    porchLantern(b, 162.2 + s * 1.93, -7.521, 0)
    porchLantern(b, 158.439, -5.15 + s * 1.94, Math.PI / 2)
  }
  // Receptacles against the rear wall. Keep their shaded backs within
  // the wall so the front rims leave the full arrival zone clear.
  for (const [x, color] of [[161.36, '#313131'], [161.87, '#c4c4bc']]) {
    b.cyl(x, 0.348, -3.301, 0.222, 0.69, color)
    b.contacts?.circle(x, -3.301, .237, -.03, .733)
    b.cyl(x, 0.709, -3.301, 0.237, 0.045, bronze)
  }

  // The window wall has plain piers at the entry end and a shaded recess
  // near the east. Leave a continuous strip of shadow below the tile.
  box(175.99, 1.68, -6.319, 20.03, 4.7, 0.13, stucco)
  // In the dedication and the 2023 walk the sign ends at a downpipe,
  // just before the wall recedes towards the north-facing glazing.
  box((right+170.3)/2,1.83,-6.574,170.3-right,4.22,.65,stucco)
  box((left+right)/2,1.45,(-7.31+back)/2,right-left,4.9,7.31+back,stucco)
  const pitchWidth=(right-left)/11
  for(let i=0;i<11;i++)
    box(left+pitchWidth*(i+.5),3.93,-7.351,pitchWidth-.003,.16,.16,
      ['#af6745','#a35b42','#c0795b','#b76850'][i%4])
  northWindows(b)
  box((right+186.02)/2,3.704,-6.726,186.02-right,.365,1.121,stucco)
  box((right+186.037)/2,3.9,-7.236,186.037-right,.102,.141,bronze)
  for (const x of [right+.071, 185.81]) b.cyl(x, 1.933, -6.94, 0.065, 4.12, bronze)
  // Cross section fitted to the north slope in B23. Ridges remain close
  // to the lift of the tile to avoid comb-like silhouettes from the air.
  const rise = mainDeck - 3.9,
    run = 8.43,
    pitch = -Math.atan2(rise, run),
    length = Math.hypot(rise, run)
  box(176, 5.045, -3.065, 20.07, 0.185, length, '#a05b42', 0, 0, pitch)
  const short=(back+7.28)/run
  box((left+165.965)/2,3.9+rise*short/2,(back-7.28)/2,165.965-left,.185,length*short,'#a05b42',0,0,pitch)
  for (let i = 0; i < 94; i++) {
    const x = 166.1 + i * 0.2129
    box(x, 5.142, -3.084, 0.104, 0.052, length, i % 3 ? '#bb704f' : '#ac6648', 0, 0, pitch)
  }
  // East cheek of the sloped roof where the adjoining flat wing steps down.
  b.quad([186, -0.01, -6.7], [186, 4.01, -6.7], [186, 6.164, 1.15], [186, 0, 1.15], stucco)
  for (const x of [166.103, 185.916])
    box(x, 4.953, -3.064, 0.221, 0.188, length, '#ae7557', 0, 0, pitch)
}

export function browneExterior(b) {
  browneWest(b)
  browneReturn(b)
  northCourt(b)
  // High center and service return over the lower east wing, stepped down
  // about two metres to the side roofs.
  for (const [x, z, w, d] of [
    [181.15, 10.3, 28.3, 18.3],
    [199.06, 6.14, 7.56, 8.68],
    [166.46, 1.374, 1.153, 1.45],
  ]) {
    b.box(x, 5.14, z, w, 2.09, d, '#beaa90')
    b.box(x, mainDeck, z, w + 0.049, 0.135, d + 0.048, '#a9a49c')
  }
}

// Five fieldstones on the sloping lawn across the walk from Browne.
// The line receding into the hedge is clear in the east approach.
// Individual offsets and dimensions are approximate.
export function browneRocks(b, ground) {
  const fieldstone = new IcosahedronGeometry(1, 1)
  const tips = fieldstone.attributes.position
  // Flatten the crown and interrupt the smooth outline just a little. Keep
  // the smooth normals and give coincident vertices the same displacement.
  for (let i = 0; i < tips.count; i++) {
    const x = tips.getX(i), y = tips.getY(i), z = tips.getZ(i)
    const r = .963 + .054 * Math.sin(5 * x + 4 * z + 2 * y)
    tips.setXYZ(i, x*r, y*(1.22 - .32*y*y)*r, z*r)
  }
  const tip = new Vector3(), scale = new Vector3(), tilt = new Euler(-.11, 0, .18, 'YXZ')
  for (const [x,z,w,h,d,angle,tint] of [
    [213.95,-22.92,.54,.382,.43,.25,'#ad937a'],
    [212.88,-24.78,.61,.53,.52,.93,'#c9b399'],
    [210.28,-25.96,.72,.43,.54,-.28,'#b89a7b'],
    [208.14,-26.25,.42,.33,.47,.82,'#c3b39a'],
    [205.85,-26.91,.63,.402,.52,.28,'#cdbca4'],
  ]) {
    const y = ground(x,z)
    b.shape(fieldstone,x,y+.04,z,w,h,d,tint,angle,tilt.z,tilt.x)
    // Fit the rotated tips. Heading about Y leaves both radius and height alone.
    scale.set(w, h, d)
    let radius = 0, top = 0
    for (let i = 0; i < tips.count; i++) {
      tip.fromBufferAttribute(tips, i).multiply(scale).applyEuler(tilt)
      radius = Math.max(radius, Math.hypot(tip.x, tip.z))
      top = Math.max(top, tip.y)
    }
    b.contacts?.circle(x,z,radius,y-.16,y+.04+top)
  }
}

export function browneGarden(b, ground) {
  browneRocks(b,ground)
  // Bare stems under the lettering in the dedication and spring walk.
  // Keep one core stem at distance and reuse the existing leaf batches.
  const leaf=new IcosahedronGeometry(1,0)
  const cane=new CylinderGeometry(.6,1,1,5,1,true)
  for(const [x,z,h,w] of [[164.86,-8.04,1.5,.85],[165.91,-8.29,1.95,1.07],
    [167.27,-8.32,1.86,.96],[169.25,-7.88,1.43,.82]]) {
    const y=ground(x,z),stem=h*.38
    b.steps?.shrubs?.push([x,y+stem,z,h-stem,w])
    b.shape(cane,x,y+stem*.75,z,.029,stem*1.7,.029,'#695039')
    for(const side of sides)
      b.shape(leaf,x+side*w*.167,y+h*.67,z,w*.38,h*.34,w*.428,
        side>0?'#526731':'#697b38',x,.13*side)
    b.fine?.(()=>{
      for(const side of sides)
        b.shape(cane,x+side*.139,y+stem*.76,z-.054,.019,stem*1.63,.019,
          '#80603e',0,-side*.322)
    })
  }
  // Fill between the stems, so the planting under the name reads as one mass.
  for(const [x,z,h,w] of [[165.35,-8.5,1.25,1.15],[166.6,-8.55,1.4,1.2],
    [168,-8.45,1.3,1.15],[168.75,-8.4,1.2,1]])
    b.steps?.shrubs?.push([x,ground(x,z)+.28,z,h,w])
  // Flower heads spill over a rounded shrub in the path cutout.
  for(const [x,z,h] of [[165.4,-11.48,.865],[165.99,-11.65,1.014],[166.50,-11.44,.754]]) {
    const y=ground(x,z)
    b.shape(leaf,x,y+h*.47,z,.57,h*.579,.623,'#53442e',x)
    b.steps?.blooms?.push([x,y+.022,z,h,1.22])
    b.fine?.(()=>{
      for(let j=0;j<6;j++){
        const t=x+1.0472*j
        b.shape(leaf,x+Math.sin(t)*.415,y+h*(.754+.103*Math.cos(2*t)),z+Math.cos(t)*.466,
          .16,.119,.17,j%2?'#a53157':'#882645',t)
      }
    })
  }
  hedge(b, ground, 159.51, -8.24, -1.752, 1.07, 1.359)
  hedge(b, ground, 170.39, -8.432, 4.39, 0, 1.124)
  hedge(b, ground, 177.91, -8.432, 5.14, 0, 1.124)
  hedge(b, ground, 186.22, -8.88, 5.31, -0.55, 1.08)
  // jsdMGj31Jmg at 14 s: one low hedge runs along the front of the bed, east
  // of the flowering island, with taller loose shrubs standing behind it.
  hedgeRun(b, ground, [[167.8,-10.8],[168.9,-11.35],[171.3,-11.55],[179.1,-9.95],
    [183.35,-9.85]], .86, .9)
  for(const [x,z,h,w] of [[169.9,-9.9,1.95,1],[171.7,-9.75,2.25,1.1],[174.1,-9.4,1.8,.95],
    [179.4,-9.05,2.05,1.05],[182.1,-9.1,1.85,.95]]) {
    const y=ground(x,z), stem=.42
    b.steps?.shrubs?.push([x,y+stem,z,h-stem,w])
    for(const side of sides)
      b.shape(cane,x+side*.09,y+stem*.75,z,.026,stem*1.7,.026,'#6d4334',0,-side*.24)
  }
}
