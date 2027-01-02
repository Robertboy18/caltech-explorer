import * as T from 'three'
import { dimAtNight, lamps } from '../../engine/lighting'
import { brownCladding } from './brownScreen'
import { poolOutline, poolTop } from '../braun/braunPlan'
import { poolWalk } from './poolWalk'
import { poolCanopies } from './poolCanopies'
import { northFieldPavilion } from './northFieldPavilion'
import { pavilionBarrier } from './northFieldPlan'
import { deckY as y, frontBarrier, northRails, poolRail, railZ } from './poolRail'
import { fieldBeacons } from './fieldBeacons'

// Caltech Facilities pool footprints, rectified to a flat 25-yard course.
// Retaining walls anchor the perimeter. Gate positions and heights are estimates.
export const lanes = [
  [-156.76, 9],
  [-131.15, 8],
]
const rearAndField = [
  [-168.4, 449.8, -152.2, 449.8, 'rail'],
  [-152.2, 449.8, -148.6, 449.8, 'gate'],
  [-148.6, 449.8, -113.9, 449.8, 'wall'],
  [-113.9, 449.8, -113.9, 445.3, 'wall'],
  [-172, 395, -116, 395, 'net'],
]
export const fence = [...northRails, ...rearAndField]

export function deckBarrier(x, z, h = 0, pad = 0.28, grounded = true) {
  if (x < -176 || x > -112 || z < 393 || z > 452 || h > 6.3) return false
  // In flight, roofContact already checks each part at its absolute elevation.
  if (grounded && pavilionBarrier(x, z, h, pad)) return true
  if (frontBarrier(x,z,h,pad)) return true
  return rearAndField.some(([a, b, c, d, kind]) => {
    if (h > (kind === 'net' ? 6.3 : kind === 'wall' ? 3 : 2.42)) return false
    const u = c - a,
      v = d - b
    const t = Math.max(
      0,
      Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)),
    )
    return (
      Math.hypot(x - a - t * u, z - b - t * v) <
      pad + (kind === 'wall' ? 0.26 : 0.2)
    )
  })
}
const stone = '#e2d3b8',
  iron = '#303b41',
  silver = '#959a9e',
  white = '#f4f2e9',
  rust = '#d05228'
const z0 = 429.15
export function deckGrade(x, z, h) {
  const d = Math.max(-174 - x, x + 113, 413 - z, z - 450)
  return T.MathUtils.lerp(y, h, T.MathUtils.smoothstep(d, 0, 4))
}

function fieldNet(scene, b, ground, x, z, X) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#4a5156'
  ctx.fillRect(0, 0, 128, 5)
  ctx.fillRect(0, 0, 5, 128)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set((X - x) * 9, 55)
  const m = new T.MeshBasicMaterial({
    map,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const net = new T.Mesh(new T.PlaneGeometry(X - x, 6.15), dimAtNight(m))
  net.userData.prepareShader = true
  net.position.set((x + X) / 2, ground((x + X) / 2, z) + 3.15, z)
  scene.add(net)
  for (let i = 0; i <= 10; i++) {
    const u = x + ((X - x) * i) / 10
    b.box(u, ground(u, z) + 3.12, z, 0.107, 6.39, 0.107, silver)
  }
  for (const h of [0.3, 3.15, 6.21])
    b.box((x + X) / 2, net.position.y + h - 3.15, z, X - x, 0.051, 0.05, silver)
}

function water(scene, x, count) {
  const t = { value: 0 }
  const mat = new T.MeshLambertMaterial()
  mat.onBeforeCompile = (s) => {
    s.uniforms.seconds = t
    s.uniforms.count = { value: count }
    s.uniforms.night = lamps.night
    s.vertexShader =
      'varying vec2 poolUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\npoolUV=uv;',
      )
    s.fragmentShader =
      'varying vec2 poolUV;uniform float seconds,count;uniform float night;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
    vec2 p=vec2((poolUV.x-.5)*18.36,poolUV.y*22.86);
    float t=seconds;
    float a=sin(7.*p.y+3.*p.x+t)+cos(6.7*p.x+1.9*p.y-1.7*t);
    float r=sin(21.7*p.y+a+6.*p.x-t)+cos(16.*p.x-3.*p.y+a+t*.7);
    float deep=smoothstep(5.3,7.8,p.y+.14*a);
    float u=abs(fract(poolUV.x*count+.014*a+.008*r)-.5)*18.36/count;
    float v=abs(p.y-11.43+.044*r);
    float mark=1.-smoothstep(.103,.127,min(max(u,v-9.62),max(.1+u-.51,abs(v-9.61))));
    float f=pow(1.-max(0.,normalize(vViewPosition).z),3.);
    vec3 color=mix(vec3(.006,.272,.388),vec3(.012,.455,.549),deep);
    color*=1.-.83*mark;
    color+=vec3(.024,.15,.14)*(r*.18+a*.065+.44*pow(abs(sin(1.8*a+.4*r)),12.));
    color+=vec3(.081,.13,.2)*f+vec3(.6)*pow(max(0.,r*.5),24.);
    diffuseColor.rgb=max(color,vec3(.007));
    // After dusk the blue night fill would leave the basin looking lit.
    diffuseColor.rgb*=mix(1.,.3,night);`,
      ).replace(
        '#include <opaque_fragment>',
        `outgoingLight+=night*vec3(.013,.021,.041)*(.35+1.8*f+.2*max(0.,r));
    #include <opaque_fragment>`,
      )
  }
  const plane = new T.Mesh(new T.PlaneGeometry(18.36, 22.86), mat)
  if (x === lanes[0][0]) plane.userData.prepareShader = true
  plane.onBeforeRender = () => {
    t.value = performance.now() * 0.001
  }
  plane.position.set(x, y + 0.047, z0)
  plane.rotation.x = -Math.PI / 2
  plane.receiveShadow = true
  scene.add(plane)
}

function barrier(scene, b, ground, sign) {
  poolRail(b)
  for (const [x, z, X, Z, kind] of rearAndField) {
    if (kind === 'net') {
      fieldNet(scene, b, ground, x, z, X)
      continue
    }
    const gate = kind === 'gate',
      wall = kind === 'wall'
    const len = Math.hypot(X - x, Z - z),
      angle = Math.atan2(z - Z, X - x)
    const box = (u, h, w, H, d, c) =>
      b.box(
        x + ((X - x) * u) / len,
        y + h,
        z + ((Z - z) * u) / len,
        w,
        H,
        d,
        c,
        angle,
      )
    if (wall) {
      box(len / 2, 1.03, len, 3.4, 0.45, '#c8bba6')
      box(len / 2, 2.72, len, 0.146, 0.61, stone)
      for (let i = 1; i < len; i += 4.8) {
        box(i, 1.34, 0.26, 2.8, 0.6, stone)
        if (i + 2.6 < len) box(i + 1.4, 2, 1.19, 0.4, 0.48, iron)
      }
      continue
    }
    const n = gate ? 2 : Math.max(1, Math.round(len / 4.7))
    const pitch = len / n
    if (!gate) box(len / 2, -0.04, len, 1.14, 0.38, stone)
    for (let i = 0; i <= n; i++) {
      if (gate && i === 1) box(pitch, 1.16, 0.105, 2.28, 0.083, iron)
      else {
        box(i * pitch, 0.92, 0.403, 2.94, 0.42, stone)
        box(i * pitch, 2.393, 0.484, 0.105, 0.49, '#b8aa96')
      }
    }
    const lo = gate ? 0.09 : 0.54
    for (const h of [lo + 0.04, 2.08, 2.22])
      box(len / 2, h, len, 0.045, 0.056, iron)
    for (let u = 0.09; u < len; u += 0.143)
      box(u, (2.36 + lo) / 2, 0.027, 2.36 - lo, 0.033, iron)
    if (gate) {
      box(pitch, 1.04, 0.38, 0.186, 0.143, iron)
      for (let s of [-1, 1])
        box(pitch + s * 0.126, 1.17, 0.033, 0.47, 0.206, silver)
    }
  }
  sign(
    -166.26,
    railZ-.085,
    1.57,
    3.13,
    'BRAUN  &  ALUMNI  POOLS',
    Math.PI,
    '#293f49',
    white,
    0.42,
  )
  sign(-150.39, 449.93, 1.61, 2.14, 'POOL  DECK', 0, iron, white, 0.36)
}

export function aquatics(scene, b, ground, sign) {
  barrier(scene, b, ground, sign)
  northFieldPavilion(b, ground)
  poolCanopies(b)
  fieldBeacons(b,ground)
  poolWalk(b,ground)
  const box = (x, h, z, w, H, d, c) => b.box(x, y + h, z, w, H, d, c)
  for (const [x, n] of lanes) {
    water(scene, x, n)
    const w = 18.36 / n
    for (let side of [-1, 1]) {
      box(x, 0.062, z0 + side * 11.58, 18.98, 0.159, 0.3, stone)
      box(x + side * 9.33, 0.062, z0, 0.3, 0.159, 22.86, stone)
      for (const edge of [-1, 1]) {
        const ox = x + side * 8.55,
          oz = z0 + edge * 11.64
        for (const s of [-1, 1]) {
          const a = ox + s * 0.27
          for (const dir of [-1, 1])
            box(a, 0.39, oz + dir * 0.33, 0.046, 0.71, 0.046, silver)
          box(a, 0.75, oz, 0.046, 0.05, 0.69, silver)
        }
      }
    }
    for (let j = 0; j < n; j++) {
      const u = x - 9.18 + (j + 0.5) * w
      box(u, 0.327, 417.12, 0.124, 0.57, 0.22, silver)
      box(u, 0.57, 417.11, 0.57, 0.11, 0.68, white)
      box(u, 0.634, 417.03, 0.45, 0.031, 0.08, rust)
      box(u, 0.13, 417.12, 0.47, 0.105, 0.4, iron)
      if (j > 0)
        for (let i = 0; i < 46; i++) {
          box(
            u - w / 2,
            0.093,
            417.968 + i * 0.496,
            0.076,
            0.074,
            0.482,
            i < 9 || i >= 37 ? white : i % 2 ? '#1c3943' : '#ed7838',
          )
        }
    }
    for (let z of [422.26, 436.04]) {
      for (let s of [-1, 1])
        box(x + s * 9.61, 1.11, z, 0.045, 2.22, 0.045, silver)
      for (let i = -19; i <= 19; i++) {
        const u = x + i * 0.48,
          h = y + 1.96 + 0.21 * (i / 19) ** 2
        b.box(u, h, z, 0.49, 0.017, 0.017, iron, 0, i * 0.0024)
        const point = [u, h - 0.314, z + 0.042]
        b.quad(
          [u - 0.183, h, z],
          [u + 0.183, h, z],
          point,
          point,
          i % 2 ? rust : iron,
        )
      }
    }
    // High board on the west pool. The east course has a low springboard.
    const h = n === 9 ? 3.03 : 1.03
    const a = x + (n === 9 ? 4.06 : -3.9)
    box(a, h, 441.68, 0.56, 0.098, 4.89, '#70ada5')
    for (let s of [-1, 1]) {
      box(a + s * 0.33, h / 2, 443.76, 0.14, h, 0.14, white)
      box(a + s * 0.33, h / 2, 442.12, 0.14, h, 0.14, white)
      if (h > 2) {
        for (let z of [442.02, 443.88])
          box(a + s * 0.45, h + 0.44, z, 0.059, 1.07, 0.059, white)
        for (let v of [0.4, 0.94])
          box(a + s * 0.45, h + v, 442.95, 0.06, 0.058, 1.93, white)
      }
    }
    for (let i = 1; i < h / 0.25; i++)
      box(a, i * 0.25, 443.76, 0.75, 0.044, 0.16, silver)
  }
  for (const z of [417.6, 432.4]) {
    b.cyl(-144, y + 6.6, z, 0.105, 13.25, '#736452')
    for (let i = -1; i <= 1; i++) {
      box(-144, 12.85, z + 0.68 * i, 0.38, 0.5, 0.65, iron)
      for (let s of [-1, 1])
        box(-144 + s * 0.204, 12.84, z + 0.68 * i, 0.031, 0.35, 0.55, white)
    }
  }
  // Central bleachers, poolside benches and two lifeguard shades.
  for (let i = 0; i < 3; i++) {
    box(-144 + i * 0.52, 0.32 + i * 0.29, 425, 0.4, 0.113, 9.98, silver)
    for (let s of [-4, -1.5, 1.5, 4])
      box(
        -144 + i * 0.52,
        0.17 + i * 0.145,
        425 + s,
        0.082,
        0.34 + i * 0.29,
        0.106,
        iron,
      )
  }
  for (let x of [-163, -156, -140, -132, -124]) {
    box(x, 0.48, 448.91, 5.47, 0.084, 0.42, '#b2aba2')
    for (let s of [-2, 2]) box(x + s, 0.24, 448.91, 0.11, 0.49, 0.39, iron)
  }
  for (const x of [-145, -122]) {
    b.cyl(x, y + 1.34, 445.8, 0.039, 2.65, iron)
    for (let i = 0; i < 10; i++) {
      const p = (k) => [
        x + 1.48 * Math.cos(k * 0.62832),
        y + 2.23,
        445.8 + 1.48 * Math.sin(k * 0.62832),
      ]
      const c = [x, y + 2.82, 445.8]
      b.quad(p(i), p(i + 1), c, c, i % 2 ? white : rust)
    }
    box(x, 1.29, 445.4, 0.76, 0.082, 0.56, white)
    for (let s of [-1, 1])
      box(x + s * 0.33, 0.65, 445.4, 0.062, 1.32, 0.066, silver)
    for (let i = 0; i < 4; i++)
      box(x, 0.21 + i * 0.29, 445.4, 0.72, 0.052, 0.13, silver)
  }
}

// Brown's west elevation overlooks the two pools. Its shaded windows and
// service doors face the deck, separate from the north-facing public entry.
export function brownFront(len, plane, box) {
  const mid = len / 2
  plane(0, 0, len, 3.36, 0.035, '#d4c8b2')
  box(mid, 3.28, len + 0.29, 0.26, 0.42, 1, '#e9e3d2')
  box(mid, 2.04, len - 12, 1.13, 0.157, 0.28, '#655c52')
  for (let i = -7; i <= 7; i++) {
    const u = mid + 1.18 * i
    plane(u - 0.52, 1.57, 1.02, 0.92, 0.31, '#344454')
    box(u + 0.56, 2.04, 0.085, 1, 0.33, 0.084, '#b3a497')
  }
  for (let s of [-1, 1]) {
    const u = mid + s * 10.8
    box(u, 1.35, 2.43, 2.74, 0.18, 0.31, iron)
    for (let j of [-1, 1]) {
      box(
        u + j * 0.566,
        1.32,
        1.09,
        2.59,
        0.36,
        0.07,
        s > 0 ? '#a44839' : '#5a4334',
      )
      box(u + j * 0.131, 1.15, 0.047, 0.31, 0.42, 0.084, silver)
    }
    box(u, 2.93, 2.8, 0.14, 0.61, 1.31, stone)
  }
  box(mid, 2.65, len - 12, 0.18, 0.38, 0.81, '#eae2cf')
  for (let i = -5; i <= 5; i++) {
    const u = mid + 1.23 * i
    box(u, 0.53, 0.76, 0.119, 1.06, 0.61, white)
    box(u, 0.88, 0.76, 0.76, 0.8, 0.08, white)
    for (let j of [-1, 1])
      box(u + j * 0.31, 0.264, 0.061, 0.56, 1.05, 0.37, silver)
  }
}
// The south-facing portion of the deck runs beneath the main gym roof.
// Its low white sheet roof is visible from both the pools and the track.
function poolWing(b, o) {
  const footprint = poolOutline(o.p)
  const top = ([x, z], offset = 0) => [x, poolTop(o, x, z) + offset, z]
  for (const triangle of T.ShapeUtils.triangulateShape(
    footprint.map(([x, z]) => new T.Vector2(x, z)),
    [],
  )) {
    for (const i of triangle) b.vertex(...top(footprint[i]), '#e3e5df')
  }
  for (const [i, a] of footprint.entries()) {
    const end = footprint[(i + 1) % footprint.length]
    if (i >= footprint.length - 2) {
      // Join the two returns of the high roof to the lower roof.
      const upper = ([x, z]) => [x, o.base + o.h, z]
      b.quad(top(a), top(end), upper(end), upper(a), '#ded8cc')
      b.quad(
        upper(a),
        upper(end),
        [end[0], o.base + o.h + 0.16, end[1]],
        [a[0], o.base + o.h + 0.16, a[1]],
        '#bcb8ab',
      )
      continue
    }
    const bottom = ([x, z]) => [x, o.base - 2, z]
    b.quad(bottom(a), bottom(end), top(end, -0.16), top(a, -0.16), '#d6cbb6')
    b.quad(top(a, -0.16), top(end, -0.16), top(end), top(a), '#939899')
  }
  // Folded seams on the drive side. Clip to the diagonal end walls.
  for (let z = 448.27; z < 451.7; z += 0.29) {
    const l = -179.9 + (z - 448.15) * (3.62 / 3.61)
    const r = -167.58 - Math.abs(z - 450.2)
    const x = (l + r) / 2
    b.box(x, poolTop(o, x, z) + 0.012, z, r - l, 0.031, 0.029, '#b2b7b8', 0, 0.047)
  }
}

export function gymRoof(b, o) {
  const y = o.base + o.h
  if (o.code === '001') {
    // Separate the raised square west of the gym from its barrel. Fit a
    // circular segment to the LA B23 eaves and crown, about 10.7 m at centre.
    b.box(-96, y + .93, 431, 19.9, 1.9, 19.9, '#bcb6a8')
    b.box(-96, y + 1.91, 431, 20.3, .17, 20.3, '#ddd9d1')
    const half = 20.42, rise = 7.37, radius = (half * half + rise * rise) / (2 * rise)
    const arc = (i, z) => {
      const dx = half * (i / 18 - 1)
      return [-59.9 + dx, y + rise + Math.sqrt(radius ** 2 - dx ** 2) - radius, z]
    }
    for (let i = 0; i < 36; i++) {
      b.quad(arc(i, 420.5), arc(i, 450.5), arc(i+1, 450.5), arc(i+1, 420.5), '#989792')
      for (const z of [420.5, 450.5]) {
        const a = arc(i, z), c = arc(i+1, z)
        b.quad([a[0], y-.12, z], [c[0], y-.12, z], c, a, z===420.5?'#f8f7f2':'#ecebe4')
      }
    }
    brownCladding(b,arc)
    // Long shallow lantern along the crown.
    b.box(-59.9, o.base + 10.87, 435.5, 6.65, .98, 23, '#627070')
    for (const s of [-1, 1]) {
      b.box(-59.9 + s*3.28, o.base + 11.77, 435.5, .14, .95, 23, '#a19d91')
      b.box(-59.9 + s*1.66, o.base + 11.83, 435.5, 3.46, .14, 23.2, '#deded6', 0, s*.26)
    }
    return
  }
  poolWing(b, o)
  // Braun. North array split around the roof hatches, with two banks
  // on the shallow south ridge. Fit the panel tops to LA B23, not the
  // higher isolated returns from the plant along the east edge.
  function row(l, r, z, y, tilt, depth = 1.7) {
    const w = r - l,
      x = (l + r) / 2,
      n = Math.round(w / 1.08)
    const c = Math.cos(tilt),
      s = Math.sin(tilt)
    b.box(x, y, z, w, 0.081, depth, '#304757', 0, 0, tilt)
    for (const side of [-1, 1])
      b.box(
        x,
        y - (side * s * depth) / 2,
        z + (side * c * depth) / 2,
        w,
        0.1,
        0.043,
        '#a2a6a1',
        0,
        0,
        tilt,
      )
    for (let i = 0; i <= n; i++)
      b.box(
        l + (i * w) / n,
        y + 0.045 * c,
        z + 0.045 * s,
        0.035,
        0.02,
        depth,
        '#9da8ae',
        0,
        0,
        tilt,
      )
    for (let i = 0; i < n; i += 3) {
      const offset = -0.21 * depth
      const height = 0.9 - offset * s
      b.box(
        l + ((i + 0.5) * w) / n,
        y - 0.92 + height / 2,
        z + offset * c,
        0.094,
        height,
        0.118,
        '#81888c',
      )
    }
  }
  for (let i = 0; i < 11; i++) {
    if (i === 6) continue
    const r = i < 4 ? -209.72 : i <= 7 ? -217.69 : -201.86
    row(-226.76, r, 396.91 + i * 2.207, 5.375 + i * 0.069, 0.091)
  }
  for (let i = 0; i < 4; i++) row(-228.94, -196.23, 426.79 + 2.796 * i, 6.19 + 0.249 * i, 0.157)
  // Keep the outer walls continuous below the raised roof planes.
  const ridge = 436.63,
    z0 = 425.22,
    z1 = 448.78,
    l = -230.38,
    r = -196.22
  for (const z of [z0, z1]) {
    b.quad([l, y, z], [r, y, z], [r, 6.254, ridge], [l, 6.254, ridge], '#c7c1b3')
    for (const x of [l, r]) {
      b.vertex(x, y, z, '#b2aa9a')
      b.vertex(x, y, ridge, '#b2aa9a')
      b.vertex(x, 6.254, ridge, '#b2aa9a')
    }
  }
  // Tight row spacing on the continuous south-facing bank.
  for (let i = -2; i <= 2; i++)
    row(-226.79, -201.75, 444.01 + i * 1.969, 6.219 - 0.164 * i, 0.083, 1.913)
  // Service plant envelopes rounded from LA B23. Centre heights are above
  // o.base and every lid or division stays inside the surveyed top.
  for (const [x, z, h, w, H, d, ribs] of [
    [-191.75, 423.05, 9.835, 2.65, 1.69, 5.6, 2], // A
    [-192.04, 433.3, 9.895, 3.14, 1.71, 7.04, 2], // B
    [-186.1, 429.64, 9.22, 2.79, 0.36, 5.88, 0], // C
    [-195.7, 437.64, 9.99, 8.54, 1.9, 1.68, 0], // D
    [-202.46, 403.96, 9.41, 2.38, 1.78, 5.1, 2], // E
    [-198.26, 414.78, 9.69, 5.60, 1.74, 2.48, 0], // F
  ]) {
    const top = o.base + h + H / 2
    const body = H - 0.13
    b.box(x, top - H + body / 2, z, w, body, d, '#b9bbb6')
    // Narrow shadow seam under a pale horizontal cap.
    b.box(x, top - 0.115, z, w - 0.08, 0.03, d - 0.08, '#596064')
    const cap = ribs ? 0.07 : 0.1
    b.box(x, top - 0.1 + cap / 2, z, w, cap, d, '#d2d3cd')
    for (let i = 1; i <= ribs; i++)
      b.box(x, top - 0.015, z + d * (i / (ribs + 1) - 0.5), w, 0.03, 0.09, '#a9aca8')
  }
}
