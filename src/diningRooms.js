import * as T from 'three'
import { exitTo, porchU, porchV, windows } from './brownePlan'
import { roomKit, counterProbe, polishedFloor, painted, warmRoom, prepareRoom } from './roomKit'
import { lightweight } from './quality'
import { diningCrowd } from './diningCrowd'
import { diningFurniture } from './diningFurniture'
import { servery } from './servery'
import { seating } from './seating'

const cream = '#f5e4c4',
  iron = '#3b3332',
  metal = '#aea897',
  trim = '#a27c4f'
const glass = '#b5d9ea'
const sides = [-1, 1]
const west = 6,
  corner = -9.24,
  north = -16.61,
  east = -22.41,
  south = 9.23

// The two entrances face east on entry. The west strip sits under the
// lower flat roof. North glazing sits beneath the tile slope. Connections
// between the photographed serving and seating groups are approximate.
function envelope({ box, drum, contact, panel }) {
  function door(x, z, w, h, transom) {
    box(x, h + transom + 0.063, z, w + 0.16, 0.124, 0.163, iron)
    box(x, h, z, w + 0.107, 0.077, 0.16, iron)
    box(x, h + transom / 2, z, w, transom, 0.023, glass, 'glass')
    box(x, h / 2, z, 0.071, h, 0.121, iron)
    for (const s of sides) {
      const u = x + s * w * 0.25
      box(u, h / 2, z, w * 0.5 - 0.071, h - 0.051, 0.022, glass, 'glass')
      box(u, 0.123, z, w * 0.5, 0.244, 0.13, iron)
      box(u, 1.07, z - 0.012, w * 0.5, 0.081, 0.155, iron)
      box(u, 1.105, z - 0.121, w * 0.438, 0.061, 0.061, metal, 'metal')
      box(x + s * w * 0.5, (h + transom) / 2, z, 0.083, h + transom, 0.153, iron)
      for (const end of sides)
        box(u + end * w * 0.176, 1.103, z - 0.092, 0.041, 0.071, 0.09, metal, 'metal')
    }
    box(x, 0.012, z - 0.76, w + 0.13, 0.024, 1.37, '#413536')
    for (let j = -6; j <= 6; j++) box(x, 0.025, z - 0.726 + j * 0.088, w, 0.002, 0.017, '#504641')
    box(x, h + transom + 0.239, z - 0.133, 0.431, 0.186, 0.048, '#473b30')
    box(x, h + transom + 0.239, z - 0.161, 0.397, 0.157, 0.019, '#a82420', 'light')
    // Stencil lettering remains sharp from either end of the aisle.
    const face = painted(192, 80, (c) => {
      c.fillStyle = '#ad2020'
      c.fillRect(0, 0, 192, 80)
      c.fillStyle = '#fff6db'
      c.font = 'bold 64px sans-serif'
      c.fillText('EXIT', 18, 63)
    })
    panel(x, h + transom + 0.239, z - 0.174, 0.391, 0.156, face, Math.PI)
  }
  // Door and window jambs share the outside centerlines.
  door(0, west, 1.98, 2.235, 0.488)
  const openings = [...windows.map((u) => [u, 0.494]), [0, 1.06]].sort(([x], [u]) => x - u)
  let prev = corner
  function wall(end) {
    const x = (end + prev) / 2,
      w = end - prev
    box(x, 1.81, west, w, 3.7, 0.22, cream)
    box(x, 0.133, west - 0.124, w, 0.263, 0.058, trim, 'wood')
    box(x, 1.174, west - 0.136, w, 0.059, 0.079, trim, 'wood')
    contact(x, west - 0.148, w, 0.14)
  }
  for (const [u, r] of openings) {
    wall(u - r)
    prev = u + r
    if (!u) {
      box(0, 3.242, west, 2.12, 0.84, 0.212, cream)
      continue
    }
    box(u, 0.248, west, 0.989, 0.496, 0.22, cream)
    box(u, 3.278, west, 0.989, 0.798, 0.22, cream)
    box(u, 1.713, west, 0.847, 2.365, 0.027, glass, 'glass')
    for (const x of [u - 0.463, u + 0.463]) box(x, 1.715, west, 0.073, 2.43, 0.197, iron)
    for (const h of [0.535, 2.24, 2.887]) box(u, h, west, 0.98, 0.059, 0.191, iron)
    box(u, 0.509, west - 0.043, 1.058, 0.061, 0.328, trim, 'wood')
  }
  wall(south)
  // The north porch has a shallow return on both sides of the glass.
  door(porchU, porchV, 2.98, 2.526, 0.507)
  box(porchU, 3.443, porchV, 3.24, 0.669, 0.185, cream)
  box(-11.51, 1.818, porchV, 4.54, 3.71, 0.204, '#ecce9f')
  box(-17.077, 1.818, porchV, 0.471, 3.71, 0.204, cream)
  box(corner, 1.831, 3.36, 0.212, 3.746, 5.39, cream)
  box(-17.285, 1.77, -2.42, 0.18, 3.61, 6.542, '#d7cb9b')
  box(-16.93, 1.77, -5.641, 0.757, 3.61, 0.132, cream)
  box(-16.989, 3.613, -2.42, 0.885, 0.15, 6.626, '#f1e6ce')
  box(-13.5, 1.588, 3.36, 0.206, 3.181, 5.22, '#ceb696')
  box(-17.118, 1.56, 1.259, 0.513, 3.146, 0.994, '#d8c2a9')
  box(-17.067, 1.56, 5.859, 0.743, 3.146, 0.728, '#d8c2a9')
  box(porchU, 3.182, 3.39, 3.86, 0.089, 5.26, '#c8b799')
  box(porchU, -0.089, 3.39, 3.86, 0.154, 5.26, '#d8c5a9')
  box(-17.2, 1.57, 5.77, 0.49, 3.15, 0.33, iron)
  // Nine north bays. The south and kitchen returns are opaque.
  for (let j = 0; j <= 9; j++) {
    const z = -5.68 - 1.504 * j
    box(north, 1.767, z, 0.168, 3.554, 0.085, iron)
    if (j < 9) box(north, 1.756, z - 0.752, 0.026, 3.347, 1.43, glass, 'glass')
  }
  for (const y of [0.117, 2.877, 3.494]) box(north, y, -12.448, 0.162, 0.093, 13.638, iron)
  box(north, 0.047, -12.448, 0.285, 0.141, 13.7, trim, 'wood')
  box(north, 1.795, -20.896, 0.231, 3.64, 3.32, cream)
  box(-3.62, 2.64, east, 25.93, 5.38, 0.226, cream)
  box(south, 2.665, -8.18, 0.27, 5.39, 28.57, '#d9a35e')
  for (const y of [0.117, 1.048]) {
    box(south - 0.143, y, -8.18, 0.085, y < 1 ? 0.216 : 0.057, 28.57, trim, 'wood')
    box(corner + 0.127, y, 3.36, 0.085, y < 1 ? 0.216 : 0.057, 5.22, trim, 'wood')
  }
  // West and north ceiling planes tuck under the tall open servery.
  box(0.03, 3.63, 1.93, 18.61, 0.141, 8.36, '#efe8d5')
  box(-12.993, 3.613, -10.804, 7.582, 0.15, 23.47, '#f1e6ce')
  box(-9.279, 4.371, -12.31, 0.185, 1.741, 20.41, cream)
  box(0, 4.39, -2.172, 18.59, 1.73, 0.19, '#b59772')
  box(0, 5.2, -12.36, 18.62, 0.16, 20.49, '#3d3936')
  for (let i = 0; i < 9; i++) {
    const z = -2.48 - 2.34 * i
    box(0, 4.937, z, 18.47, 0.294, 0.127, '#615c54')
    for (const y of [4.791, 5.065]) box(0, y, z, 18.47, 0.039, 0.204, '#756958')
  }
  for (const x of [-7.137, -1.634, 5.217]) {
    drum(x, 4.613, -12.46, 0.418, 19.94, 0.418, '#b5ada2', 'metal', 0, Math.PI / 2)
    for (let j = 0; j < 9; j++)
      drum(x, 4.613, -3.56 - 2.18 * j, 0.439, 0.071, 0.439, '#86847f', 'metal', 0, Math.PI / 2)
  }
  for (let j = 0; j < 4; j++)
    for (const x of [-15.42, -12.23, -10.265]) {
      const z = -0.876 - 6.28 * j
      drum(x, 3.526, z, 0.232, 0.049, 0.232, metal)
      drum(x, 3.493, z, 0.173, 0.021, 0.173, '#fff6d8', 'light')
    }
  for (const x of [-7.45, -4.132, -1.44, 1.44, 4.132, 7.45])
    for (const z of [0.32, 4.226]) {
      drum(x, 3.54, z, 0.212, 0.04, 0.212, trim)
      drum(x, 3.512, z, 0.15, 0.018, 0.15, '#fff9df', 'light')
    }
}

// Keep the ochre-brown polished floor of the food line distinct from the
// patterned carpet visible under the tables. Light through west bays follows
// the same six narrow openings as the masonry.
function diningFloor(kit) {
  const paint = (c) => {
    c.fillStyle = '#3d342e'
    c.fillRect(-17.4, -22.6, 8.11, 23.43)
    c.fillRect(-9.29, 0.8, 18.74, 5.4)
    for (const [x, z, w, d] of [
      [-17.4, -22.6, 8.11, 23.43],
      [-9.29, 0.8, 18.74, 5.4],
    ]) {
      for (let i = 0; i < w; i += 0.055) {
        c.fillStyle = i % 0.36 < 0.13 ? '#23161147' : '#a093851b'
        c.fillRect(x + i, z, 0.023, d)
      }
      for (let i = 0; i < d; i += 0.61) {
        c.fillStyle = '#23181766'
        c.fillRect(x, z + i, w, 0.019)
      }
    }
    c.fillStyle = '#393534'
    c.fillRect(4.38, -21.93, 4.83, 19.49)
    c.fillRect(-7.41, -14.2, 11.27, 3.25)
    for (const [x, z] of [
      [-3.7, -6],
      [2.8, -5.62],
      [1.4, -10.31],
      [-4, -13.59],
      [-10.9, -4.8],
    ]) {
      for (let j = 15; j > 0; j--) {
        c.fillStyle = '#f8d39604'
        c.beginPath()
        c.arc(x, z, j * 0.193, 0, Math.PI * 2)
        c.fill()
      }
    }
  }
  const light = `
   vec2 p=vec2(-17.4+26.85*coord.x,6.2-28.8*coord.y);
   float carpet=max(step(p.x,-9.29),step(.8,p.y));
   float side=exp(-max(0.,p.x+16.61)*.56)*step(-19.24,p.y)*step(p.y,-5.68);
   float t=(6.-p.y)/max(.01,sun.z);
   vec2 hit=vec2(p.x,0.)+t*sun.xy;
   float bay=0.;
   ${windows.map((u) => `bay=max(bay,1.-smoothstep(.33,.46,abs(hit.x-(${u.toFixed(2)}))));`).join('\n')}
   float beam=bay*smoothstep(.48,.61,hit.y)*(1.-smoothstep(2.76,2.91,hit.y))*smoothstep(.01,.15,sun.z);
   vec3 lit=base*(vec3(.98,.88,.76)+daylight*(vec3(.32,.32,.37)+vec3(1.2,1.33,1.5)*side+vec3(2.7,2.44,2.05)*beam));
   float reflection=(.062+.194*fresnel*fresnel)*(1.-.93*carpet);
 `
  const outline = [
    [-17.4, porchV],
    [-17.4, -5.68],
    [-16.8, -5.68],
    [-16.8, -22.6],
    [9.45, -22.6],
    [9.45, 6.2],
    [corner, 6.2],
    [corner, porchV],
  ]
  return polishedFloor(kit, -17.4, -22.6, 26.85, 28.8, { color: '#5d4439', paint, light, outline })
}

// Work during idle frames on the terrace. A jump inside finishes the same
// draft synchronously. A move to another district can discard it at any yield.
export function* diningRoom() {
  const kit = roomKit(52129)
  let room
  try {
    envelope(kit)
    const patrons = diningFurniture(kit)
    yield
    const crew = servery(kit)
    yield
    const crowd = diningCrowd(kit.scene, patrons, crew)
    const materials = kit.finish()
    yield
    const floor = diningFloor(kit)
    room = openRoom(kit, crowd, materials, floor)
    return room
  } finally {
    if (!room) kit.dispose()
  }
}

function openRoom(kit, crowd, materials, floor) {
  const { scene, seats, blocked } = kit
  const probe = counterProbe(scene, materials, floor.dry, [-0.31, 1.63, -10.8])
  const cam = new T.PerspectiveCamera(68, 1, 0.035, 68)
  const sky = new T.HemisphereLight(0xfff9ed, 0xecd7be, 1.334)
  const windowsLight = new T.DirectionalLight(0xe7efff, 0.871)
  windowsLight.position.set(-7.16, 5.56, 6.17)
  const ceiling = new T.DirectionalLight(0xfff2dd, 1.31)
  ceiling.position.set(2, 8, -3)
  const lamps = [
    [-0.9, 2.99, -10.24, 10.43, 10.8],
    [1.18, 3.075, -4.11, 12.34, 10.32],
    [-10.22, 2.444, -9.82, 3.197, 9.77],
    [-12.385, 2.027, -0.274, 3.477, 5.877],
    [1.26, 2.213, -15.421, 6.052, 7.426],
  ].map(([x, y, z, w, r]) => {
    const lamp = new T.PointLight(0xffe6bc, w, r, 1.56)
    lamp.position.set(x, y, z)
    return lamp
  })
  scene.background = new T.Color('#c5d3df')
  scene.add(sky, windowsLight, ceiling, ...lamps)
  let preparedLow
  function selectMaterials(low) {
    if (low) probe.clear()
    else probe.prepare()
  }
  return {
    scene,
    cam,
    title: 'Browne · Dining hall',
    lookout: 'terrace',
    start: 4.28,
    spawn: { x: 0, z: 4.28 },
    porch: { x: porchU, z: porchV - 1.58 },
    exit: 5.235,
    seating: seating(seats),
    exitTo,
    warm(renderer) {
      const low = lightweight(renderer.domElement.dataset.quality)
      selectMaterials(low)
      return warmRoom(renderer, scene, cam, floor.mirror, scene, () => {
        preparedLow = low
      })
    },
    blocked(x, z) {
      const left = z > -5.34 ? -17.285 : north
      if (x < left + 0.388 || x > south - 0.411 || z < east + 0.42 || z > west - 0.328) return true
      if (x < corner + 0.335 && z > porchV - 0.335) return true
      return blocked(x, z)
    },
    light(day, low, dir = [0, 1, 0], renderer) {
      crowd(day, cam)
      sky.intensity = 1.216 + day * 0.379
      windowsLight.intensity = 0.14 + day * 0.89
      ceiling.intensity = 1.04 + day * 0.164
      scene.background.set('#213042').lerp(new T.Color('#ceddeb'), day)
      floor.update(day, low, [-dir[2], dir[1], dir[0]])
      if (renderer && preparedLow !== low) {
        selectMaterials(low)
        prepareRoom(renderer, scene, cam, low ? null : floor.mirror)
        preparedLow = low
      }
      probe.update(renderer, day, low, crowd)
    },
    dispose() {
      probe.dispose()
      kit.dispose()
    },
  }
}
