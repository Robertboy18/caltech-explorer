import { profiles } from './profiles'

const dark = '#292e31',
  metal = '#a2a6a1'
const glazes = ['#415c6b', '#527483', '#466875', '#4e7783']
export function facadeBay(b, o, len, plane, box, pos, rnd) {
  const theme = profiles[o.code]
  if (!theme) return false
  const { style, wall, trim, pitch } = theme,
    h = o.h
  const n = Math.max(1, Math.round(len / pitch)),
    w = len / n
  const floors = Math.min(7, Math.max(1, Math.round(h / 4))),
    fh = h / floors
  const panel = (u, y, width, height, depth, color) =>
    plane(u - width / 2, y, width, height, depth, color)
  const glazing = (
    u,
    y,
    W,
    H,
    depth = 0.075,
    glass = glazes[(rnd() * 4) | 0],
  ) => {
    panel(u, y, W, H, depth, dark)
    panel(u, y + 0.068, W - 0.115, H - 0.135, depth + 0.026, glass)
  }
  function stripe(y, H, d, c) {
    box(len / 2, y, len + 0.025, H, d * 0.45, d, c)
  }
  function diagonal(u, v, U, V, width, d, c) {
    const a = Math.atan2(V - v, U - u),
      x = Math.sin(a) * width * 0.5,
      y = Math.cos(a) * width * 0.5
    b.quad(
      pos(u - x, v + y, d),
      pos(U - x, V + y, d),
      pos(U + x, V - y, d),
      pos(u + x, v - y, d),
      c,
    )
  }
  if (style === 'mall') return false
  if (len < 1.4) return true
  if (style === 'plant') {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w
      box(i * w, h * 0.5, 0.31, h, 0.17, 0.33, trim)
      if (i % 3 === 1)
        for (let j = 0; j < 8; j++)
          panel(u, h * 0.46 + 0.14 * j, w * 0.7, 0.106, 0.11, '#5c5c56')
    }
    stripe(h - 0.45, 0.22, 0.47, trim)
    return true
  }
  if (style === 'garage') {
    for (let j = 0; j < floors; j++) {
      plane(0, j * fh + 0.78, len, fh - 1, 0.06, '#303235')
      stripe(j * fh + 0.52, 0.98, 0.51, wall)
    }
    for (let i = 0; i < n; i++) box(i * w, h / 2, 0.47, h, 0.21, 0.67, trim)
    return true
  }
  if (['prism', 'bronze', 'fins', 'blades', 'quantum'].includes(style)) {
    if ((o.code === '036' && len > 40) || (o.code === '143' && len > 25))
      return true
    const bronze = style === 'bronze',
      blade = style === 'blades',
      fins = style === 'fins'
    const tint = bronze
      ? '#276c71'
      : fins
        ? '#567691'
        : blade
          ? '#797966'
          : '#68899c'
    for (let j = 0; j < floors; j++) {
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) * w,
          v = j * fh
        glazing(u, v, w, fh, 0.115, k % 4 === 0 ? '#415c6b' : tint)
        panel(u, v + fh * 0.68, w, 0.042, 0.16, dark)
        if (j > 0 && (k * 7 + j) % 9 === 0)
          panel(u, v + fh * 0.62, w - 0.23, fh * 0.32, 0.165, '#939488')
      }
      stripe(j * fh + 0.08, bronze ? 0.35 : 0.12, 0.33, dark)
      if (blade)
        for (let i = 1; i <= 5; i++)
          stripe(j * fh + (i * fh) / 6, 0.12, 0.78, i === 5 ? trim : '#897960')
    }
    for (let k = 0; k <= n; k++) {
      box(k * w, h / 2, 0.072, h, 0.21, 0.19, bronze ? dark : trim)
      if (bronze && (k % 7 < 3 || k < 3 || k >= n - 3)) {
        for (let i = 0; i < 6; i++) {
          const u = k * w + (i * w) / 6
          if (u < len)
            box(
              u,
              h * 0.63,
              0.158,
              h * 0.75,
              0.39,
              0.6,
              i % 2 ? '#86573e' : '#704632',
            )
        }
      } else if (blade) box(k * w, h / 2, 0.51, h, 0.5, 1.24, '#c7a97a')
      else if (style === 'prism' && k % 3 === 0)
        box(k * w, h * 0.63, 0.1, h * 0.73, 0.32, 0.45, '#d5d8ce')
    }
    if (fins) {
      for (let u = -5; u < len; u += 0.88) {
        const start = Math.max(0, u),
          end = Math.min(len, u + 5)
        diagonal(
          start,
          3.7 + ((start - u) * (h - 3.7)) / 5,
          end,
          3.7 + ((end - u) * (h - 3.7)) / 5,
          0.14,
          0.57,
          '#edece7',
        )
        diagonal(
          start,
          3.7 + ((start - u) * (h - 3.7)) / 5 - 0.16,
          end,
          3.7 + ((end - u) * (h - 3.7)) / 5 - 0.16,
          0.13,
          0.49,
          '#77848d',
        )
      }
      stripe(3.73, 0.34, 0.83, trim)
    }
    if (len > 10) {
      stripe(h, 0.25, bronze || blade ? 2.1 : 0.65, trim)
      stripe(3.51, 0.13, style === 'prism' ? 2.1 : 0.84, '#897854')
      for (let i = 1; i < n; i += 4)
        box(i * w, 1.7, 0.13, 3.55, 1.05, 0.15, dark)
      const u = len * 0.5
      box(u, 3.23, 6, 0.16, 1.54, 3.35, metal)
      for (let s of [-1, 1]) {
        glazing(u + s * 0.87, 0, 1.74, 3.17, 0.51, '#315565')
        box(u + s * 0.19, 1.32, 0.047, 0.75, 0.67, 0.11, '#edcd92')
      }
    }
    return true
  }
  if (style === 'copper') {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * w
      glazing(u, 0, w, 3, 0.1, '#315565')
      for (let j = 0; j < 2; j++) {
        let v = 3 + (j * (h - 3)) / 2,
          H = (h - 3) / 2,
          d = 0.55 + ((i + 2 * j) % 3) * 0.18
        box(
          u,
          v + H * 0.5,
          w - 0.028,
          H - 0.025,
          d,
          0.65,
          (i + j) % 3 === 0 ? '#a7554c' : '#b05d50',
        )
        box(u, v + H * 0.25, w - 0.06, 0.031, d + 0.34, 0.04, '#633027')
        if ((i + j) % 5 === 0)
          panel(u, v + 0.22, 0.81, H - 0.32, d + 0.39, '#315565')
        else glazing(u, v + H * 0.4, w - 0.09, H * 0.39, d + 0.39, '#344454')
      }
    }
    return true
  }
  if (len < 2.3) return true
  const arches = /arcade|cloister|institute|avery/.test(style),
    classical = /portal|stone|classical|institute/.test(style)
  const strip = /strip|ledge|ribs|terrace/.test(style)
  const house = /cottage|timber|dorm|balcony|portalhouse/.test(style)
  if (style === 'storefront' && o.code === '096C' && len < 6) return true
  if (o.code === '051' && len < 9 && len > 8) return true
  if (classical || house) {
    stripe(0.32, 0.5, 0.25, trim)
    stripe(h - 0.43, 0.15, 0.6, trim)
    stripe(h - 0.7, 0.1, 0.34, '#aa9581')
  }
  if (style === 'bechtel') stripe(2.9, 0.18, 0.76, '#a29380')
  for (let j = 0; j < floors; j++) {
    const v = j * fh,
      top = j === floors - 1
    if (strip || style === 'broad') {
      stripe(v + 0.48, 0.9, style === 'ledge' ? 1.74 : 0.44, wall)
      stripe(v + 0.92, 0.13, 0.41, trim)
      if (style === 'ledge') stripe(v + fh - 0.21, 0.3, 1.86, trim)
    }
    if (style === 'classical' && j > 0) stripe(v, 0.19, 0.39, trim)
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) * w,
        door =
          j === 0 &&
          k === Math.floor(n / 2) &&
          n >= 4 &&
          ![
            '014',
            '053',
            '054',
            '055',
            '057',
            '058',
            '059',
            '060',
            '088',
            '089',
            '099',
          ].includes(o.code)
      if (arches && j === 0 && n > 2) {
        const r = w * 0.415,
          H = Math.max(1.52, fh - r - 0.39)
        panel(u, -0.23, r * 2, H + 0.25, 0.11, '#362e28')
        glazing(u, 0.03, r * 1.21, H - 0.22, 0.14, '#364543')
        box(u - w / 2, H / 2, w * 0.165, H + 0.17, 0.32, 0.79, wall)
        box(u - w / 2, H, 0.8, 0.27, 0.34, 1.04, trim)
        for (let i = 0; i < 10; i++) {
          const arc = (a, s, d) =>
            pos(
              u + Math.cos((a * Math.PI) / 10) * s,
              H + Math.sin((a * Math.PI) / 10) * s,
              d,
            )
          b.quad(
            arc(i, r, 0.13),
            arc(i + 1, r, 0.13),
            arc(0, 0, 0.13),
            arc(0, 0, 0.13),
            '#362e28',
          )
          b.quad(
            arc(i, r, 0.13),
            arc(i + 1, r, 0.13),
            arc(i + 1, r, 0.71),
            arc(i, r, 0.71),
            '#8e7961',
          )
          b.quad(
            arc(i, r, 0.71),
            arc(i + 1, r, 0.71),
            arc(i + 1, r + 0.18, 0.71),
            arc(i, r + 0.18, 0.71),
            trim,
          )
        }
        continue
      }
      if (style === 'gym' && j === 1 && floors > 2) continue
      if (style === 'dining' && k % 3 === 0 && !door) continue
      const width = door
        ? Math.min(2.58, w * 0.84)
        : w *
          (style === 'ribs'
            ? 0.73
            : strip
              ? 0.96
              : style === 'storefront'
                ? 0.89
                : style === 'gym'
                  ? 0.39
                  : house
                    ? 0.46
                    : style === 'broad'
                      ? 0.64
                      : 0.49)
      const height = door
        ? fh * 0.84
        : fh *
          (strip
            ? 0.61
            : style === 'storefront'
              ? 0.84
              : style === 'gym'
                ? 0.37
                : style === 'ribs'
                  ? 0.79
                  : 0.52)
      const Y = door ? 0 : v + (fh - height) / 2
      glazing(
        u,
        Y,
        width,
        height,
        0.08,
        door ? '#49332a' : house ? '#374449' : undefined,
      )
      panel(u, Y, width + 0.09, 0.094, 0.148, trim)
      panel(u, Y, width * 0.036, height, 0.15, house ? dark : trim)
      if (classical || house || style === 'ribs') {
        for (let s of [-1, 1])
          box(
            u + (s * width) / 2,
            Y + height / 2,
            0.097,
            height,
            0.148,
            0.27,
            door ? trim : wall,
          )
        box(u, Y + height, width + 0.22, 0.16, 0.15, 0.3, door ? trim : wall)
        box(u, Y, width + 0.29, 0.13, 0.19, 0.42, trim)
        panel(u, Y + height * 0.64, width, 0.038, 0.166, house ? dark : trim)
      }
      if (style === 'bechtel' && k % 2 === 0 && j > 0) {
        panel(u, v, w * 0.8, fh, 0.05, '#726f69')
        for (let a = -2; a <= 2; a++)
          box(u + a * 0.23, v + fh / 2, 0.054, fh, 0.27, 0.24, '#a29c90')
      }
      if (style === 'ribs') box(k * w, v + fh / 2, 0.27, fh, 0.24, 0.65, trim)
      if (style === 'broad') {
        box(u, Y + height, width + 0.23, 0.14, 0.41, 0.91, '#b5bbb9')
        for (let s of [-1, 1])
          box(
            u + (s * width) / 2,
            Y + height / 2,
            0.12,
            height,
            0.27,
            0.55,
            '#e1e2d9',
          )
      }
      if (style === 'cottage' || style === 'timber') {
        for (let s of [-1, 1])
          panel(u + s * width * 0.65, Y, width * 0.23, height, 0.19, trim)
      }
      if (
        (style === 'balcony' || style === 'classical') &&
        j === 1 &&
        k % 2 === 0
      ) {
        box(u, Y - 0.07, width + 0.41, 0.19, 0.42, 0.84, wall)
        box(u, Y + 0.74, width + 0.33, 0.057, 0.83, 0.052, dark)
        for (let m = -4; m <= 4; m++)
          panel(u + (m * (width + 0.31)) / 8, Y, 0.035, 0.75, 0.83, dark)
      }
      if (door && (house || classical || style === 'dining')) {
        for (let s of [-1, 1]) {
          box(
            u + s * (width / 2 + 0.23),
            height * 0.53,
            0.31,
            height * 1.09,
            0.32,
            0.46,
            trim,
          )
          box(u + s * (width / 2 + 0.23), height, 0.45, 0.25, 0.37, 0.52, wall)
          box(u + s * 0.14, 1.31, 0.046, 0.43, 0.22, 0.09, '#b99553')
        }
        box(u, height + 0.25, width + 1, 0.31, 0.3, 0.7, trim)
        box(u, height + 0.46, width + 1.23, 0.15, 0.37, 0.85, wall)
      }
    }
  }
  return true
}
