import { campusEntrances } from './quads'
import { residences } from './residences'
import * as T from 'three'
const { sin: S, cos: C, PI } = Math,
  tau = 2 * PI
const ivory = '#fff7e9',
  steel = '#263842',
  glass = '#3c5b64',
  sand = '#d3c6ae'
export function facade(b, x, y, z, t) {
  const pt = (u, v, r) => [
    x + C(t) * u + S(t) * r,
    y + v,
    z - S(t) * u + C(t) * r,
  ]
  const box = (u, v, r, w, h, d, c) => b.box(...pt(u, v, r), w, h, d, c, t)
  return { pt, box }
}
function tower(b, y) {
  const x = -77.5,
    z = 92
  b.box(x, y + 18, z, 22, 38, 14.9, ivory)
  b.box(-62, y + 1.9, z, 10, 5, 5, glass)
  b.cyl(-53, y + 2, z, 6.7, 5, '#243440')
  for (let i = 0; i < 24; i++) {
    const { box } = facade(b, -53, y, z, (i * tau) / 24)
    box(0, 2, 6.72, 0.14, 5, 0.16, ivory)
    box(0, 3.75, 6.79, 1.82, 0.1, 0.09, sand)
  }
  for (let h of [0.13, 4.52]) b.cyl(-53, y + h, z, 7.35, 0.35, ivory)
  for (let i = 0; i < 4; i++) {
    const { box, pt } = facade(b, x, y, z, (i * PI) / 2)
    if (i % 2) {
      for (let k of [-1, 1]) {
        box(3.97 * k, 19, 11.05, 5.85, 35, 0.16, steel)
        for (let j = 0; j < 9; j++) {
          box(
            3.97 * k,
            3.4 + j * 3.88,
            11.15,
            5.7,
            3.8,
            0.1,
            ['#42525c', '#4f6470', '#384a53'][j % 3],
          )
          for (let n = -1; n < 2; n++)
            box(
              3.97 * k + n * 1.4,
              3.4 + j * 3.88,
              11.22,
              0.045,
              3.85,
              0.06,
              steel,
            )
        }
      }
      box(0, 18, 11.24, 4.02, 38, 0.52, ivory)
      for (let u of [-2.026, -1, 0, 1, 2.026])
        box(u, 18.46, 11.514, 0.021, 37.4, 0.029, '#bbb2a7')
      for (let side of [-1, 1]) {
        box(side * 6.97, 18.6, 11.29, 0.36, 37.8, 0.49, ivory)
        box(side * 2.04, 18.6, 11.24, 0.062, 37.8, 0.064, '#877e70')
        for (let j = 0; j < 18; j++)
          box(
            side * 4.45,
            1.8 + j * 1.93,
            11.244,
            4.79,
            0.041,
            0.047,
            '#384446',
          )
      }
      for (let j = 1; j <= 17; j++) box(0, j * 2, 11.51, 4, 0.022, 0.03, sand)
    } else {
      box(0, 18, 7.5, 21.6, 37, 0.2, sand)
      for (let j = 0; j < 9; j++) {
        const h = 1.2 + j * 3.91
        for (let k = -6; k < 6; k++) {
          let u = k * 1.73 + 0.12
          b.quad(
            pt(u, h, 7.66),
            pt(u + 1.49, h, 7.66),
            pt(u + 1.49, h + 2.46, 7.66),
            pt(u, h + 2.46, 7.66),
            '#415c6b',
            0.48,
          )
        }
        box(0, h - 0.16, 7.8, 21, 0.32, 0.6, ivory)
      }
      for (let k = -6; k <= 6; k++)
        box(k * 1.73, 18.8, 7.86, 0.34, 36.8, 0.89, ivory)
    }
  }
  b.box(x, y + 37, z, 22.7, 1, 16.9, ivory)
  b.box(x, y + 38, z, 18, 1.6, 11, sand)
  b.box(x, y + 39, z, 7, 1.45, 9, ivory)
  b.cyl(x, y + 42, z, 0.067, 7, steel)
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      b.box(x + 6 * s, y + 38.96, z + 3 * j - 3, 3.51, 0.59, 2.6, '#d7d6cd')
      for (let n of [-1, 1])
        b.cyl(
          x + 6 * s + 0.81 * n,
          y + 39.28,
          z + 3 * j - 3,
          0.61,
          0.15,
          '#4e5350',
        )
    }
  for (let i = 0; i < 24; i++) {
    const f = facade(b, -53, y, z, (i * tau) / 24)
    f.box(0, 4.05, 6.92, 1.86, 0.12, 0.22, ivory)
    f.box(0, 0.32, 6.99, 1.86, 0.41, 0.35, '#aba193')
    f.box(0, 2, 6.94, 0.124, 4.18, 0.18, ivory)
    for (let j = 0; j < 3; j++)
      f.box(
        0,
        4.05 + 0.101 * j,
        6.92 + 0.05 * j,
        0.17 * (1 + j),
        0.12,
        0.23,
        ivory,
      )
  }
}
function auditorium(b, y) {
  const x = -22,
    z = -165.6
  b.cyl(x, y - 0.19, z, 24, 0.6, '#ddcdbc')
  b.cyl(x, y + 6.1, z, 18, 12.2, ivory)
  for (let i = 0; i < 24; i++) {
    let t = (i * tau) / 24
    let { box, pt } = facade(b, x, y, z, t)
    if (i % 4 === 0) {
      box(0, 5.14, 18, 3.91, 10.3, 0.3, '#282d30')
      for (let k = -2; k <= 2; k++)
        box(k * 0.86, 5.23, 18.19, 0.065, 10.46, 0.1, '#695844')
      box(0, 2.65, 18.22, 4, 0.17, 0.15, sand)
    } else {
      for (let j = 0; j < 10; j++) {
        for (let k = -1; k <= 1; k++) {
          const u = k * 1.48,
            v = 0.65 + j * 1.15,
            r = 18.07 - 0.07 * Math.abs(k)
          b.quad(
            pt(u - 0.71, v, r),
            pt(u, v - 0.56, r),
            pt(u + 0.71, v, r),
            pt(u, v + 0.56, r),
            '#e6decb',
            0.87,
          )
        }
      }
    }
    const f = facade(b, x, y, z, t + PI / 24)
    b.cyl(...f.pt(0, 5.75, 21.55), 0.27, 11.6, ivory)
    for (let j = 0; j < 5; j++) {
      const r = 0.26 + 2.56 * (j / 5) ** 2,
        R = 0.26 + 2.56 * ((j + 1) / 5) ** 2
      b.shape(
        new T.CylinderGeometry(R, r, 0.43, 12),
        ...f.pt(0, 10.37 + j * 0.42, 21.55),
        1,
        1,
        1,
        ivory,
      )
    }
  }
  for (let i = 0; i < 24; i++) {
    const f = facade(b, x, y, z, (i * tau) / 24 + PI / 24)
    f.box(0, 12.36, 22.83, 6.14, 0.28, 2.48, ivory)
    f.box(0, 12.19, 23.96, 6.25, 0.037, 0.089, '#b3a58d')
    f.box(0, 12.52, 24.12, 6.36, 0.127, 0.19, ivory)
    for (let side of [-1, 1])
      for (let j = 0; j < 9; j++) {
        const a = ((j + 0.5) * PI) / 18
        f.box(
          side * (0.23 + 2.43 * (1 - Math.cos(a))),
          9.94 + 2.32 * Math.sin(a),
          21.54,
          0.225,
          0.453,
          0.14,
          ivory,
          -side * a,
        )
      }
    if (i % 2 === 0) {
      f.box(0, 2.95, 21.93, 0.055, 1.22, 0.33, '#393731')
      f.box(0, 3.21, 22.12, 0.24, 0.38, 0.24, '#433c31', 0.785)
      f.box(0, 3.21, 22.246, 0.137, 0.224, 0.045, '#e6d6ad')
    }
  }
  b.cyl(x, y + 12.32, z, 24, 0.42, ivory)
  b.shape(new T.ConeGeometry(24, 6.5, 48), x, y + 15.7, z, 1, 1, 1, '#fffcef')
  for (let i = 0; i < 96; i++) {
    const f = facade(b, x, y, z, (tau * i) / 96)
    b.box(
      ...f.pt(0, 15.716, 12),
      0.044,
      0.061,
      24.81,
      '#dedaca',
      (tau * i) / 96,
      0,
      0.2645,
    )
  }
  b.cyl(x, y + 19.25, z, 0.115, 2, steel)
  b.cyl(x, y + 19.1, z, 0.36, 0.3, '#a6845d')
}
function patio(b, x, y, z, color) {
  const chair = x > 130 && x < 152 ? '#b88450' : steel
  b.cyl(x, y + 0.79, z, 0.78, 0.08, '#9c7e5a')
  b.cyl(x, y + 1.48, z, 0.05, 3, steel)
  b.shape(new T.ConeGeometry(1.93, 0.72, 8), x, y + 2.93, z, 1, 1, 1, color)
  for (let i = 0; i < 4; i++) {
    const { box } = facade(b, x, y, z, (i * PI) / 2 + 0.24)
    box(0, 0.47, 1.11, 0.5, 0.08, 0.5, chair)
    box(0, 0.75, 1.33, 0.49, 0.49, 0.066, chair)
    for (let s of [-1, 1]) box(0.2 * s, 0.23, 1.11, 0.04, 0.48, 0.4, chair)
  }
}
function braun(b, y) {
  const { box, pt } = facade(b, -185.22, y, 407, 2.131)
  box(0, 5, 0, 17.65, 12, 0.5, ivory)
  for (let j = 0; j < 4; j++)
    box(0, 9.7 + j * 0.32, 0.28, 17.7, 0.15, 0.55 + j * 0.16, sand)
  for (let j = -2; j <= 2; j++) {
    let u = 3.25 * j
    box(u, 2.72, 0.26, 2.45, 5.7, 0.24, steel)
    for (let i = 0; i < 14; i++) {
      const arc = (n, r) =>
        pt(u + C((n * PI) / 14) * r, 5.56 + S((n * PI) / 14) * r, 0.41)
      b.quad(arc(i, 1.23), arc(i + 1, 1.23), arc(0, 0), arc(0, 0), steel)
      b.quad(arc(i, 1.23), arc(i + 1, 1.23), arc(i + 1, 1.4), arc(i, 1.4), sand)
    }
    for (let k = -1; k <= 1; k++) {
      box(u + k * 0.78, 4.31, 0.41, 0.72, 2.32, 0.04, glass)
      box(u + k * 0.78, 1.36, 0.4, 0.68, 2.3, 0.06, '#273536')
      box(u + k * 0.78, 1.2, 0.47, 0.38, 0.042, 0.06, sand)
    }
    box(u, 2.87, 0.49, 2.46, 0.33, 0.28, ivory)
    if (j < 2) {
      box(u + 1.62, 3.46, 0.44, 0.25, 0.7, 0.34, steel)
      box(u + 1.62, 3.5, 0.63, 0.16, 0.47, 0.07, '#ffe2a0')
    }
  }
}
export function landmark(b, o) {
  let y = o.base
  switch (o.code) {
    case '091':
      auditorium(b, y)
      return true
    case '032':
      tower(b, y)
      return true
    case '003':
      braun(b, y)
      break
    case '001': {
      const arc = (i, z) => [
        -59.8 + 20.35 * C((PI * i) / 32),
        y + 7.95 + 8 * S((PI * i) / 32),
        z,
      ]
      for (let i = 0; i < 32; i++) {
        b.quad(
          arc(i, 418),
          arc(i + 1, 418),
          arc(i + 1, 451),
          arc(i, 451),
          i % 2 ? '#998e7e' : '#a49785',
        )
        for (let z of [418, 451])
          b.quad(
            arc(i, z),
            arc(i + 1, z),
            [-60, y + 7.7, z],
            [-60, y + 7.7, z],
            ivory,
          )
      }
      b.box(-60, y + 15.8, 434, 5, 1.25, 25, '#9a9b91')
      b.box(-59, y + 2, 417.3, 5, 4, 1, '#1f5884')
      break
    }
    case '096C': {
      if (o.bounds[2] < -130.26) {
        for (let i = 0; i < 10; i++) {
          const { box } = facade(
            b,
            -130.3,
            y,
            -222.82,
            PI + (i * PI) / 20 + PI / 40,
          )
          box(0, 2.2, 3.84, 0.68, 4.6, 0.15, glass)
          box(0.32, 2.2, 3.72, 0.054, 4.6, 0.09, ivory)
          box(0, 3, 3.69, 0.66, 0.07, 0.1, ivory)
          box(0, 4.65, 3.31, 0.73, 0.41, 1.56, sand)
        }
      }
      break
    }
    case '036':
    case '143': {
      const gx = o.code === '036'
      const { box } = facade(b, gx ? 8.3 : 261.9, y, gx ? 185.5 : -337.2, 0)
      const w = gx ? 45 : 26
      for (let i = 0; i < w; i++) {
        let u = i - (w - 1) / 2
        const d = gx ? 1 + Math.abs(u) * 0.1 : 1
        for (let j = 0; j < o.h / 4.5; j++) {
          box(
            u,
            2.05 + j * 4.5,
            d,
            1.01,
            4.6,
            0.22,
            j === 0 ? '#28424b' : '#517383',
          )
          box(
            u,
            4.24 + j * 4.5,
            d + 0.16,
            1.05,
            0.38,
            0.48,
            gx ? '#dbb583' : sand,
          )
        }
        box(
          u + 0.5,
          o.h / 2,
          d + 0.2,
          0.093,
          o.h,
          0.39,
          gx ? '#e3c098' : '#414447',
        )
      }
      if (!gx) box(0, 9, 2, 27, 6.52, 3.24, '#dbc8a5')
      break
    }
  }
  return false
}
export function details(scene, b, ground, data) {
  function sign(
    x,
    z,
    h,
    w,
    text,
    t = 0,
    bg = steel,
    ink = ivory,
    height = 1.1,
  ) {
    const { pt, box } = facade(b, x, ground(x, z), z, t)
    box(0, h, 0, w, height, 0.14, bg)
    let a = document.createElement('canvas')
    a.width = 1536
    a.height = Math.min(512, Math.round((1536 * height) / w))
    const ctx = a.getContext('2d')
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + Math.round(0.61 * a.height) + 'px sans-serif'
    ctx.fillText(text, 768, a.height * 0.54, 1440)
    const tex = new T.CanvasTexture(a)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    let mesh = new T.Mesh(
      new T.PlaneGeometry(w, height),
      new T.MeshBasicMaterial({ map: tex, transparent: true }),
    )
    mesh.position.set(...pt(0, h, 0.081))
    mesh.rotation.y = t
    scene.add(mesh)
  }
  residences(b, ground, sign)
  campusEntrances(b, ground, sign)
  sign(
    -184.77,
    406.72,
    8.53,
    12.7,
    'BRAUN  ATHLETIC  CENTER',
    2.131,
    '#e5dac6',
    steel,
  )
  sign(
    134.3,
    -213.36,
    3.22,
    15,
    'WALTER & LEONORE ANNENBERG CENTER',
    0,
    '#383831',
    ivory,
    0.68,
  )
  sign(
    -162.82,
    -270.95,
    0.82,
    12.73,
    'TIANQIAO & CHRISSY CHEN',
    0,
    '#482f25',
    '#eeae7d',
    1,
  )
  sign(
    -154.3,
    -270.51,
    0.43,
    9.95,
    'NEUROSCIENCE RESEARCH BUILDING',
    0,
    '#e7e2d6',
    steel,
    0.56,
  )
  sign(-92, 221.96, 3.24, 12, 'CAHILL CENTER', PI, '#6d352a', ivory, 0.75)
  sign(
    -187.6,
    -119,
    0.73,
    9.42,
    'RESNICK SUSTAINABILITY CENTER',
    PI,
    '#6c706c',
    '#fffaf1',
    0.77,
  )
  sign(
    121.6,
    -23,
    0.77,
    8.66,
    'EARLE M. JORGENSEN LABORATORY',
    0,
    '#464442',
    '#e6e4df',
    0.61,
  )
  sign(-59, 416.55, 4.26, 9, 'SCOTT BROWN GYM', PI)
  sign(130.2, 23.94, 3.79, 3.5, 'RED DOOR  CAFÉ', PI, '#a4161d', ivory, 0.49)
  sign(
    138.95,
    68.03,
    4.62,
    10.9,
    'H A M E E T M A N    C E N T E R',
    0,
    '#edece6',
    '#33322c',
    0.57,
  )
  sign(176, -8.14, 3.54, 13, 'LEE F. BROWNE  DINING HALL', PI)
  sign(-132.65, -224.13, 3.47, 4.78, 'CAFÉ AT BROAD', 0.43, steel, ivory, 0.65)
  sign(
    8,
    187.55,
    4.16,
    19,
    'GINSBURG CENTER   /   QUANTUM PRECISION MEASUREMENT',
  )
  sign(
    246.04,
    -93.14,
    7.2,
    6.91,
    'CENTER FOR STUDENT SERVICES',
    -PI / 2,
    '#b99a7a',
    '#352b21',
    0.62,
  )
  sign(262, -335.72, 4.5, 19, 'AWS CENTER FOR QUANTUM COMPUTING')
  sign(69, 78.44, 4.3, 21, 'GATES–THOMAS LABORATORY')
  for (let [x, z] of [
    [136.7, 31],
    [142, 33.2],
    [138.2, 36.6],
    [143, 39.5],
    [142.2, 46.6],
    [147, 45.45],
    [-126, -217],
    [-139, -217],
    [169, -13],
    [186, -13],
  ])
    patio(
      b,
      x,
      ground(x, z),
      z,
      x < 0 ? '#f3d1a2' : x < 152 ? '#db321e' : '#db8540',
    )
  for (let x of [-156.55, -131.1]) {
    for (let j = -3; j <= 3; j++) {
      const u = x + 2.35 * j
      b.box(u, ground(u, 417.7) + 0.3, 417.7, 0.55, 0.6, 0.6, ivory)
      for (let n = 0; n < 11; n++) {
        let z = 419 + n * 2
        b.box(
          u - 1.17,
          ground(u, z) + 0.1,
          z,
          0.1,
          0.12,
          2,
          n % 2 ? '#206f9a' : ivory,
        )
      }
    }
  }
  for (let x of [-169, -118])
    for (let z of [417, 444]) {
      b.cyl(x, ground(x, z) + 6, z, 0.115, 12, steel)
      b.box(x, ground(x, z) + 12, z, 2.3, 0.85, 0.5, ivory)
    }
  for (let x of [8.5])
    for (let i = -101; i < -40; i += 4) {
      const y = data.buildings.find((o) => o.code === (x < 0 ? '076' : '077'))
      b.box(x, y.top - 1.5, i, 16, 0.15, 3.57, '#354657', 0, 0, 0.11)
      for (let j = -7; j < 8; j += 2)
        b.box(x + j, y.top - 1.41, i, 0.04, 0.02, 3.57, '#aaa9a8', 0, 0, 0.11)
    }
  for (let x of [-42, -22]) {
    const y = ground(x, 92)
    b.cyl(x, y + 0.21, 92, 0.3, 0.33, sand)
    for (let j = 0; j < 18; j++) {
      const t = j * 2.4
      for (let k = 0; k < 8; k++) {
        const p = (n) => [
          x + S(t) * n * 0.22,
          y + 0.3 + 1.65 * (1 - (n / 8) ** 2),
          92 + C(t) * n * 0.22,
        ]
        const q = (n) => {
          let a = p(n)
          a[0] += 0.037
          return a
        }
        b.quad(p(k), q(k), q(k + 1), p(k + 1), '#d9f2ed')
      }
    }
    b.cyl(x, y + 1, 92, 0.07, 1.95, '#d4f4f7')
  }
}
