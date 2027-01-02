import { profiles } from '../kit/profiles'
import { roomGlow } from '../../engine/lighting'
import { facade } from '../kit/campus'
import { grasses } from '../grounds/commons'
import { dabneyEntrance, dabneyRails } from './dabneyEntrance'
import { gardenDoors } from './dabneyBays'
import { loungeWest, loungeHeight, inset, insetTile } from './dabneyPlan'

const stone = '#c2b49c',
  light = '#dfd2b9',
  shadow = '#94856f',
  iron = '#252425'
const sides = [-1, 1]

// The plan gives the wall endpoints. Vertical dimensions and relief are
// estimated from the courtyard photographs, relative to the entrance grade.
export function historicFront(b, o, x, z, X, Z, ground) {
  const gates = o.code === '031'
  // Leave the low exterior east wing to dabneyGarden.
  if (gates) {
    if (x <= -48 || X <= -48 || Z >= z) return false
  } else if (o.code !== '040' || (x > 18 && X > 18)) return false
  const north = !gates && z < 18 && Z < 18
  const south = !gates && z > 56 && Z > 56
  const courtyard = !gates && !north && !south && x > -18
  const t = Math.atan2(z - Z, X - x),
    len = Math.hypot(X - x, Z - z)
  const cx = (x + X) / 2,
    cz = (z + Z) / 2,
    y = south ? 1.12 : ground(cx, cz)
  const { box, pt } = facade(b, cx, y, cz, t)
  const top = o.base + o.h - y
  const garden = courtyard && X<x && z>46 && z<47 && Z>46 && Z<47
  const arcade = south && x < -18 && X > 18
  // The upper hall rises far past the entrance datum. Spread its two upper
  // rows and the frieze to match the west front in the walk footage.
  const lift = gates ? 0 : Math.max(0, top - 11.6)
  const second = 5.58 + .8 * lift, third = 8.44 + lift, frieze = 7.32 + lift
  let run=len, mid=0
  const wall=(u,w,h)=>box(u,(h-4)/2,-.12,w,h+4,.24,gates ? '#eee4d1' : profiles['040'].wall)
  if (garden || arcade) {
    const sign = garden ? -1 : 1
    run=(loungeWest-Math.min(x,X))/Math.abs(Math.cos(t))
    mid=sign*(run-len)/2
    wall(sign*run/2,len-run,loungeHeight(garden ? z : Z)-y-.046)
  }
  // The courtyard wall stops at the eave of the tiled inset, as measured
  // along the wall from its middle.
  const stops = courtyard && !garden && top > 11.6
    ? [cz - inset.south, cz - inset.north] : undefined
  const spans = stops
    ? [[-len / 2, stops[0], top], [stops[0], stops[1], insetTile(loungeWest) - y], [stops[1], len / 2, top]]
    : [[mid - run / 2, mid + run / 2, top]]
  for (const [from, to, high] of spans) {
    if (to - from < .01) continue
    wall((from + to) / 2, to - from, high)
    box((from + to) / 2, high - 0.04, 0.04, to - from, 0.11, 0.21, light)
  }
  if (len < 4) return true
  // The three leaves open straight onto the garden paving. The flights
  // are on the west and the garden return, not on the lounge wall.
  if (garden) {
    gardenDoors(b, { pt }, t, cx)
    return true
  }
  const rod = (u, v, U, V, r, d, c) =>
    b.box(
      ...pt((u + U) / 2, (v + V) / 2, r),
      Math.hypot(U - u, V - v) + 0.008,
      d,
      d,
      c,
      t,
      Math.atan2(V - v, U - u),
    )
  function arc(u, v, w, h, r, d, c, fill) {
    let a = u + w,
      l = v
    for (let i = 1; i <= 20; i++) {
      const angle = (i * Math.PI) / 20,
        A = u + w * Math.cos(angle),
        L = v + h * Math.sin(angle)
      rod(a, l, A, L, r, d, c)
      if (fill)
        b.quad(
          pt(a, v, r - 0.04),
          pt(a, l, r - 0.04),
          pt(A, L, r - 0.04),
          pt(A, v, r - 0.04),
          fill,
        )
      a = A
      l = L
    }
  }
  // The two leaves of a door pass one room value between them.
  function windowBay(u, v, w, h, n, m, frame, r = 0.08, room) {
    box(u, v, r - 0.04, w + 0.13, h + 0.14, 0.09, '#423f35')
    b.box(...pt(u, v, r), w, h, 0.04, gates ? '#415c6b' : '#315565', t, 0, 0, room)
    for (let i = 0; i <= n; i++)
      box(
        u + w * (i / n - 0.5),
        v,
        r + 0.05,
        i === n / 2 ? 0.074 : 0.031,
        h,
        0.056,
        frame,
      )
    for (let i = 0; i <= m; i++)
      box(u, v + h * (i / m - 0.5), r + 0.05, w, 0.03, 0.053, frame)
    if (frame !== '#48312a')
      box(u, v - h / 2 - 0.07, r, w + 0.27, 0.11, 0.31, stone)
  }
  function tread(u, v, r, w, d, c) {
    b.tread(...pt(u, v - 1, r), w, 2, d, c, t)
  }
  if (north) {
    // Plain stucco end, tiled accents and a deep stepped stone surround.
    box(0,.46,.045,len,1.46,.1,shadow)
    tread(0,.51,4, len,8.03,'#ba8064')
    for(let i=0;i<3;i++) tread(0,.38-.14*i,8.21+.38*i,3.9,.39,'#98573e')
    const door = roomGlow(...pt(0,2.03,.31))
    for(const s of sides){
      box(s*1.16,2.55,.16,.34,4.15,.36,stone)
      box(s*1.01,2.43,.28,.1,3.91,.18,shadow)
      box(s*.47,1.94,.19,.94,2.85,.18,'#3e2923')
      windowBay(s*.47,2.03,.73,2.18,2,5,'#48312a',.31,door)
      box(s*.1,1.93,.41,.04,.42,.07,'#c19d60')
      box(s*1.7,2.89,.18,.17,.39,.29,iron)
      box(s*1.7,2.9,.25,.11,.24,.2,'#eac795')
      for(let i=0;i<5;i++)for(let j=0;j<14;j++)
        box(s*(1.92+i*.64),1.52+j*.37,.018,.085,.085,.05,(i+j)%3?shadow:'#485c60')
    }
    windowBay(0,3.83,1.85,.8,4,2,'#48312a',.22,door)
    box(0,4.38,.16,2.4,.2,.4,shadow)
    box(0,4.59,.22,2.84,.21,.55,stone)
    return true
  }
  if (!gates) {
    const teal = '#295858'
    box(mid, frieze, 0.085, run - 0.8, 0.52, 0.19, stone)
    for (const v of [frieze - .29, frieze + .31]) box(mid, v, 0.14, run - 0.74, 0.1, 0.32, shadow)
    if (arcade) {
      // Facilities maps an entry here, between two window sills. The door's
      // size and details are estimated. The plinth stays whole below it.
      const u = (-10.44 - cx) / Math.cos(t),
        half = 0.59
      for (const s of sides) {
        const run = len / 2 - s * u - half
        box(u + s * (half + run / 2), 0.05, 0.04, run, 0.92, 0.1, shadow)
        box(u + s * 0.54, 1.15, 0.07, 0.1, 2.3, 0.16, stone)
      }
      box(u, -0.205, 0.04, 2 * half, 0.41, 0.1, shadow)
      box(u, 2.35, 0.07, 2 * half, 0.1, 0.16, stone)
      box(u, 1.15, 0.025, 0.98, 2.3, 0.07, '#513328')
      windowBay(u, 1.55, 0.5, 0.9, 2, 3, '#48312a')
      box(u + 0.4, 1, 0.09, 0.04, 0.2, 0.08, '#c39d58')
    } else box(0, 0.05, 0.04, len, 0.92, 0.1, shadow)
    for (const s of sides) {
      const bays = courtyard
        ? (len<25 ? [[3.7,1.02],[7.45,3.45]] : [[4,.94],[7.9,3.45],[12.1,2.56]])
        : [[4,.94],[8,3.45],[13,3.45],[17,1.44]]
      for (const [offset, w] of bays) {
        if (!arcade || s<0) {
          windowBay(s * offset, third, w * 0.83, 1.48, w > 2 ? 6 : 3, 4, teal)
          windowBay(s * offset, second, w, 2.15, w > 2 ? 9 : 3, 5, teal)
        }
        if (offset > 4 && !(south && s===1 && offset===8))
          windowBay(s * offset, 2.41, w, 2.22, w > 2 ? 9 : 3, 5, teal)
      }
      for (let i = 0; i < (arcade ? 11 : Math.round((frieze - .29) / .439)); i++) {
        const width = i < 10 ? 2.38 : 1.94
        box(
          (s * (width + 1)) / 2,
          0.22 + i * 0.439,
          0.13,
          width - 1,
          0.429,
          0.28,
          i % 3 ? stone : '#bcaf97',
        )
      }
      if (!courtyard && !south) continue
      box(s * 1.33, 3.94, 0.5, 0.42, 0.54, 0.54, shadow)
      box(s * 1.74, 3, 0.56, 0.23, 0.52, 0.25, iron)
      box(s * 1.74, 3, 0.58, 0.16, 0.34, 0.28, '#ecd2a0')
      box(s * 1.74, 3.28, 0.5, 0.33, 0.08, 0.34, iron)
      if (south) continue // Existing arcade landing and east stair.
      box(s * 2.57, 0.43, 1.33, 0.58, 1.32, 2.66, stone)
    }
    if (!south) {
      dabneyRails(b, { box, pt }, t)
      tread(0, 0.73, 0.64, 4.57, 1.3, '#954e37')
      for (let j = 0; j < 4; j++)
        tread(0, 0.73 - (j + 1) * 0.16, 1.46 + j * 0.36, 4.57, 0.365, '#ad5e40')
    }
    if (!arcade) {
      // The stone surround climbs to the frieze.
      const foot = south || courtyard ? 2.835 : 3.853, crown = 7.025 + lift
      box(0, (foot + crown) / 2, 0.13, 2.07, crown - foot, 0.24, stone)
      windowBay(0, 5.55 + .8 * lift, 1.91, 2.1, 6, 5, shadow, 0.3)
      windowBay(0, third, 2.12, 1.48, 6, 4, teal)
    }
    // The carved balcony under the west front's middle window.
    if (lift && !south && !courtyard) {
      const sill = 5.55 + .8 * lift - 1.17
      box(0, sill - .5, .5, 2.5, .86, .5, stone)
      box(0, sill - .02, .54, 2.68, .14, .62, light)
      box(0, sill - 1.02, .42, 2.2, .2, .4, shadow)
      for (const u of [-.78, 0, .78])
        b.quad(pt(u - .34, sill - .84, .756), pt(u + .34, sill - .84, .756),
          pt(u, sill - .22, .756), pt(u, sill - .22, .756), shadow)
    }
    if (!south && !courtyard) {
      dabneyEntrance(b, { box, pt }, t, arc)
      return true
    }
    // The arcade floor is already level with the threshold.
    const drop = south ? .72 : 0
    box(0, 1.93-drop/2, 0.31, 1.97, 2.42+drop, 0.14, '#31231d')
    const door = roomGlow(...pt(0, 2.22, 0.42))
    for (const s of sides) {
      windowBay(s * 0.45, 2.22, 0.66, 1.41, 3, 4, '#48312a', 0.42, door)
      box(s * 0.45, 1.12-drop/2, 0.41, 0.68, 0.43+drop, 0.09, '#513328')
      box(s * 0.098, 1.71-drop*.6, 0.53, 0.039, 0.36, 0.05, '#c39d58')
    }
    arc(0, 3.14, 0.96, 0.59, 0.32, 0.13, shadow, iron)
    box(0, 3.88, 0.37, 2.53, 0.43, 0.38, stone)
    box(0, 4.13, 0.69, 3.21, 0.17, 1.42, stone)
    box(0, 4.92, 1.29, 3.22, 0.13, 0.28, light)
    for (let i = 0; i < 6; i++)
      rod(
        -1.5 + i * 0.5,
        i % 2 ? 4.87 : 4.2,
        -1 + i * 0.5,
        i % 2 ? 4.2 : 4.87,
        1.28,
        0.17,
        stone,
      )
    return true
  }

  // Parsons-Gates: arched lower lights and individual iron balconies.
  box(0, 1.42, 0.09, len, 0.23, 0.22, stone)
  for (const v of [top - 0.76, top - 0.91])
    box(0, v, 0.1, len, 0.1, 0.32, stone)
  for (const s of sides) {
    for (let j = 1; j <= 4; j++) {
      const u = s * 3.52 * j
      windowBay(u, 3.27, 1.72, 2.76, 4, 6, light)
      arc(u, 4.64, 0.98, 0.28, 0.21, 0.15, stone, '#434440')
      windowBay(u, 7.26, 1.72, 2.72, 4, 6, light)
      for (const k of sides) {
        for (const v of [3.27, 7.26])
          box(u + k * 0.96, v, 0.14, 0.16, 2.92, 0.29, stone)
        box(u + k * 1.05, 6.73, 0.39, 0.04, 0.06, 0.66, iron)
        for (const r of [0.16, 0.42])
          box(u + k * 1.05, 6.29, r, 0.032, 0.87, 0.032, iron)
        box(u + k * 0.88, 5.49, 0.22, 0.23, 0.38, 0.39, shadow)
      }
      box(u, 5.76, 0.36, 2.34, 0.18, 0.82, stone)
      box(u, 6.73, 0.72, 2.18, 0.058, 0.07, iron)
      for (let i = -6; i <= 6; i++)
        box(u + i * 0.175, 6.29, 0.72, 0.029, 0.87, 0.035, iron)
      box(u, top - 1.21, 0.04, 0.53, 0.52, 0.12, '#554d40')
      box(u, top - 1.5, 0.11, 0.69, 0.09, 0.3, stone)
    }
  }
  const landing = 1.65
  box(0, 3.68, 0.17, 4.32, 4.38, 0.37, stone)
  windowBay(0, 7.08, 1.04, 1.93, 2, 5, light, 0.32)
  box(0, 3.02, 0.4, 2.33, 2.76, 0.11, '#746551')
  arc(0, 4.39, 1.18, 1.18, 0.51, 0.135, light, '#695c4c')
  for (let i = -7; i <= 7; i++) {
    const u = i * 0.15
    box(u, 3.03, 0.5, 0.042, 2.76, 0.05, iron)
    rod(0, 4.39, u, 4.39 + Math.sqrt(1.31 - u * u), 0.57, 0.033, '#514b40')
  }
  for (const v of [2, 3.36, 4.31, 4.46])
    box(0, v, 0.51, 2.34, 0.092, 0.13, iron)
  function flower(u, v, r, size) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      rod(
        u,
        v,
        u + size * Math.cos(angle),
        v + size * Math.sin(angle),
        r,
        size * 0.33,
        light,
      )
    }
    for (let j = 0; j < 16; j++) {
      const a = (j * Math.PI) / 8,
        A = a + Math.PI / 8
      rod(
        u + size * Math.cos(a),
        v + size * Math.sin(a),
        u + size * Math.cos(A),
        v + size * Math.sin(A),
        r,
        size * 0.18,
        stone,
      )
    }
    box(u, v, r + 0.05, size * 0.45, size * 0.45, 0.15, shadow)
  }
  for (const s of sides) {
    for (const [u, v, h, r] of [
      [1.76, 3.74, 4.18, 0.24],
      [1.01, 7.35, 2.54, 0.14],
    ]) {
      b.cyl(...pt(s * u, v, 0.55), r, h, light)
      for (const k of sides)
        for (let j = 0; j < 4; j++)
          b.cyl(
            ...pt(s * u, v + k * (h / 2 - 0.09 - j * 0.12), 0.55),
            r * (1.7 - j * 0.19),
            0.1,
            stone,
          )
      flower(s * u, v + h / 2 - 0.31, 0.86, 0.24)
    }
    flower(s * 1.13, 5.47, 0.57, 0.31)
    for (let i = 0; i < 28; i++) {
      const p = (i) => [
        s * (0.38 + Math.cos(i * 0.32) * i * 0.014),
        5.89 + Math.sin(i * 0.32) * i * 0.014,
      ]
      rod(...p(i), ...p(i + 1), 0.77, 0.084, light)
    }
  }
  box(0, 5.97, 0.29, 2.85, 1.01, 0.34, stone)
  box(0, 8.43, 0.18, 2.65, 0.86, 0.32, stone)
  arc(0, 8.69, 1.3, 0.61, 0.36, 0.15, light, stone)
  flower(0, 8.61, 0.54, 0.51)
  tread(0, landing, 1.72, 6.5, 3.45, stone)
  // Revolve a single continuous stone profile. The turned necks need no
  // hidden end caps between courses. Wall bowls use just the front half.
  function turned(u, v, r, profile, segments, wall = false) {
    let previous
    for (let i = 0; i <= segments; i++) {
      const a = ((wall ? 1 : 2) * Math.PI * i) / segments
      const x = Math.cos(a),
        z = Math.sin(a)
      const ring = profile.map(([dy, radius]) => pt(u + x * radius, v + dy, r + z * radius))
      if (previous) {
        for (let j = 1; j < ring.length; j++)
          b.quad(previous[j - 1], previous[j], ring[j], ring[j - 1], profile[j][2], 0.94)
      }
      previous = ring
    }
  }
  const baluster = [
    [0, 0.118], [0.11, 0.118, stone], [0.16, 0.082, light],
    [0.29, 0.148, stone], [0.38, 0.148, light], [0.62, 0.068, light],
    [0.73, 0.114, stone], [0.84, 0.114, light],
  ]
  function spindle(u, v) {
    b.fine?.(() => turned(u, v, 3.28, baluster, 8))
  }
  box(0, 2.52, 3.28, 6.62, 0.15, 0.39, stone)
  for (let j = -6; j <= 6; j++) spindle(j * 0.45, landing)
  for (const s of sides) {
    const foot = ground(cx + 1.8, cz - s * 6.85) - y,
      rise = landing - foot
    for (let i = 0; i < 10; i++) {
      const u = s * (3.43 + i * 0.36),
        v = landing - (rise * (i + 1)) / 10
      tread(u, v, 1.72, 0.363, 3.45, stone)
      spindle(u, landing - (rise * (Math.abs(u) - 3.22)) / 3.63)
      if (i % 3 === 0) b.cyl(...pt(u, v + 0.47, 1.13), 0.031, 0.94, iron)
    }
    for (const [u, v] of [
      [3.24, landing],
      [6.85, foot],
    ])
      box(s * u, v + 0.4, 3.28, 0.46, 1.04, 0.5, stone)
    for (const h of [0, 0.86])
      rod(s * 3.22, landing + h, s * 6.85, foot + h, 3.28, 0.19, stone)
    rod(s * 3.25, landing + 0.92, s * 6.85, foot + 0.92, 1.13, 0.065, iron)
    grasses(b, ground, cx + 3.94, cz + s * 2.63, 0.7, 3.74, 52)
  }
  // Two bowls beneath the east inscription. Estimate their profiles from
  // the courtyard walk. The catch basin sits at the planting bed's grade.
  const [fx, , fz] = pt(0, 0, 3.44)
  const [bx, , bz] = pt(0, 0, 3.75)
  const floor = ground(bx, bz)
  const foot = floor - y
  b.contacts?.circle(fx, fz, 0.49, floor - 0.08, floor + 0.12)
  b.contacts?.circle(fx, fz, 0.27, floor, floor + 0.92)
  b.fine?.(() => {
    box(0, foot + 0.412, 3.474, 0.49, 0.79, 0.064, shadow)
    turned(0, foot, 3.44, [
      [-0.08, 0.438], [0.041, 0.486, shadow], [0.085, 0.49, stone],
      [0.112, 0.425, light], [0.064, 0.389, shadow], [0.064, 0, '#4b6253'],
    ], 16, true)
    turned(0, foot, 3.44, [
      [0.469, 0.072], [0.534, 0.163, shadow], [0.611, 0.237, stone],
      [0.664, 0.254, light], [0.69, 0.204, stone], [0.632, 0, shadow],
    ], 12, true)
    // Fluted shell and a shallow stone boss above the lip.
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.316
      rod(
        0, foot + 0.127, 0.247 * Math.sin(a), foot + 0.166 + 0.289 * Math.cos(a),
        3.518, 0.043, j % 2 ? stone : light,
      )
    }
    turned(0, foot, 3.44, [
      [0.71, 0.041], [0.79, 0.122, stone], [0.873, 0.092, light], [0.917, 0, stone],
    ], 8, true)
  })
  return true
}
