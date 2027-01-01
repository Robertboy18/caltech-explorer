import { brownWire } from './brownScreen'
import { courtShelter } from './courtShelter'
import { diamondScreens } from './diamondSeats'
import { fields, goals } from './fields'
import { fieldEquipment } from './southField'
import * as T from 'three'
import { tennisCrossing } from './tennisCrossing'
import { courts, fences, sites } from './tennis'

const iron = '#263932',
  white = '#fffef3'
export function tennis(scene, b, ground) {
  // A single alpha-blended mesh for the net cords and chain link.
  const wire = [],
    uv = []
  function panel(x, z, X, Z, lo, hi, endHi = hi, scale = 12, endLo = lo, square = false) {
    const a = ground(x, z),
      A = ground(X, Z),
      w = Math.hypot(x - X, z - Z) * scale
    wire.push(
      x,
      a + lo,
      z,
      X,
      A + endLo,
      Z,
      X,
      A + endHi,
      Z,
      x,
      a + lo,
      z,
      X,
      A + endHi,
      Z,
      x,
      a + hi,
      z,
    )
    const right = (endHi - endLo) * scale,
      left = (hi - lo) * scale
    // Turning the diagonal weave 45 degrees gives a square knotted net.
    const at = square ? (s, t) => [(s + t) / 2, (t - s) / 2] : (s, t) => [s, t]
    uv.push(
      ...at(0, 0),
      ...at(w, 0),
      ...at(w, right),
      ...at(0, 0),
      ...at(w, right),
      ...at(0, left),
    )
  }
  function surface(x, z, w, d, color, lift = 0) {
    const p = (u, v) => [x + u, ground(x + u, z + v) + 0.045 + lift, z + v]
    b.quad(
      p(-w / 2, -d / 2),
      p(-w / 2, d / 2),
      p(w / 2, d / 2),
      p(w / 2, -d / 2),
      color,
    )
  }
  for (const { x, z, site } of courts) {
    // A single weathered surface runs fence to fence at Athletics.
    if (site.paint !== site.apron) surface(x, z, 11.35, 24.16, site.paint)
    const stripe = (u, v, w, d) => surface(x + u, z + v, w, d, white, 0.012)
    for (const dir of [-1, 1]) {
      for (const u of [4.115, 5.485]) stripe(dir * u, 0, 0.074, 23.77)
      stripe(0, dir * 11.885, 11.02, 0.105)
      stripe(0, dir * 6.4, 8.23, 0.071)
      stripe(0, dir * 11.76, 0.06, 0.19)
      b.cyl(
        x + dir * 6.399,
        ground(x + dir * 6.399, z) + 0.59,
        z,
        0.048,
        1.1,
        iron,
      )
    }
    stripe(0, 0, 0.071, 12.8)
    const top = (u) => 0.965 + 0.155 * (u / 6.399) ** 2
    const tip = (u, d) => [x + u, ground(x + u, z) + top(u) + d, z]
    for (let i = -8; i < 8; i++) {
      const u = (i * 6.399) / 8,
        v = ((i + 1) * 6.399) / 8
      panel(x + u, z, x + v, z, 0.059, top(u), top(v), 24)
      b.quad(
        tip(u, -0.062),
        tip(v, -0.062),
        tip(v, -0.087),
        tip(u, -0.087),
        iron,
      )
      b.quad(tip(u, 0), tip(v, 0), tip(v, -0.062), tip(u, -0.062), white)
    }
    b.box(x, ground(x, z) + 0.515, z, 0.053, 0.93, 0.026, white)
  }
  for (const [x, z, X, Z, height] of fences) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 3.1)
    const rear = z === Z
    for (let i = 0; i <= n; i++) {
      const u = x + ((X - x) * i) / n,
        v = z + ((Z - z) * i) / n,
        y = ground(u, v)
      b.box(u, y + height / 2, v, 0.071, height + 0.045, 0.071, iron)
      if (i === n) break
      const a = x + ((X - x) * (i + 1)) / n,
        c = z + ((Z - z) * (i + 1)) / n
      panel(u, v, a, c, 0.06, height)
      const f = (s, t, h) => [s, ground(s, t) + h, t]
      for (const h of [0.15, height])
        b.quad(
          f(u, v, h),
          f(a, c, h),
          f(a, c, h - 0.057),
          f(u, v, h - 0.057),
          iron,
        )
      if (rear)
        b.quad(
          f(u, v, 0.25),
          f(a, c, 0.25),
          f(a, c, 2.76),
          f(u, v, 2.76),
          i % 2 ? '#354c42' : '#34493f',
        )
    }
  }
  for (const s of sites) {
    const w = s.w / s.cols,
      d = s.d / s.rows
    for (let i = 1; i < s.cols; i++) {
      const x = s.x + w * i
      for (let j = 0; j < s.rows; j++) {
        const z = s.z + (j + 0.5) * d,
          y = ground(x, z)
        for (const sign of [-1, 1]) {
          const end = z + sign * (d / 2 - 0.12),
            start = z + sign * 5
          panel(x, start, x, end, 0.1, 2.65)
          for (let k = 0; k < 5; k++) {
            const v = start + ((end - start) * k) / 5
            b.box(x, ground(x, v) + 1.34, v, 0.06, 2.68, 0.06, iron)
          }
          if (s.rows === 1 || j < 3) {
            const v = z + sign * 8.4
            b.cyl(x, y + 4.3, v, 0.085, 8.6, iron)
            b.box(x, y + 8.51, v, 1.52, 0.1, 0.11, iron)
            for (const a of [-0.58, 0.58]) {
              b.box(x + a, y + 8.43, v, 0.62, 0.25, 0.55, iron, 0, a * 0.6)
              b.box(x + a, y + 8.31, v, 0.58, 0.07, 0.49, '#fffae3', 0, a * 0.6)
            }
          }
          // Court-side seat slats, support and a cantilevered sun shade.
          // Athletics pairs share one canopy on its own posts instead.
          for (let v of [-1.7, 1.7]) {
            if (!s.shelters) b.box(x, y + 1.18, z + v, 0.074, 2.36, 0.08, iron)
            b.box(x + sign * 0.37, y + 0.25, z + v, 0.08, 0.5, 0.09, iron)
          }
          for (let k = 0; k < 4; k++)
            b.box(
              x + sign * (0.13 + 0.11 * k),
              y + 0.49,
              z,
              0.095,
              0.062,
              3.75,
              '#bd8955',
            )
          b.box(x + sign * 0.11, y + 0.8, z, 0.068, 0.31, 3.8, '#ae7344')
          if (s.shelters) continue
          b.box(
            x + sign * 0.62,
            y + 2.41,
            z,
            1.3,
            0.09,
            5.4,
            '#285047',
            0,
            -sign * 0.23,
          )
          b.box(x + sign * 1.24, y + 2.21, z, 0.05, 0.18, 5.4, '#203a34')
        }
        if (s.shelters) courtShelter(b, x, z, y)
      }
    }
  }
  fields(b, ground, panel)
  brownWire(panel)
  // Continue the back panel over the top. The filtered weave replaces
  // 43 separate white struts per goal, with no additional material.
  for (const { a, b: end, c, d } of goals) {
    for (const [x,z] of [a,end,c,a,c,d])
      wire.push(x,ground(x,z)+2.44,z)
    const w = Math.hypot(end[0]-a[0],end[1]-a[1])*6
    const back = 2.44*6, front = back - Math.hypot(d[0]-a[0],d[1]-a[1])*6
    uv.push(0,front,w,front,w,back,0,front,w,back,0,back)
  }
  fieldEquipment(b, ground, panel)
  diamondScreens(ground,panel)
  tennisCrossing(b,ground)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')
  ctx.strokeStyle = '#132520'
  // At twelve repeats per metre a 64-pixel tile gives a ~4 mm wire.
  // Keep the entire fence run in one filtered transparent draw.
  ctx.lineWidth = 3.18
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(64, 64)
  ctx.moveTo(64, 0)
  ctx.lineTo(0, 64)
  ctx.stroke()
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(wire, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      forceSinglePass: true,
    }),
  )
  scene.add(mesh)
}
