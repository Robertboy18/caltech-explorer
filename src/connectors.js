// The Facilities driveway crosses the north end of South Mudd. The
// cycleway to Broad Walk passes below the east link. Heights, glazing
// and trim are estimates. Both collision and rendering use the same soffit.
const mudd = {
  x: -205.41,
  z: 129.28,
  length: 10.48,
  depth: 3.62,
  clearance: 5.15,
  bays: 4,
}
const broad = {
  x: -161.51,
  z: -221.36,
  length: 3.56,
  depth: 10.6,
  clearance: 4.1,
  bays: 4,
}

export function belowLink(o, x, z, y) {
  if (o.code === '021')
    return z < mudd.z + mudd.depth / 2 && y < o.base + mudd.clearance
  if (o.code === '096')
    return (
      Math.abs(z - broad.z) < 2 &&
      Math.abs(x - broad.x) < broad.depth / 2 &&
      y < o.base + broad.clearance
    )
  return false
}

export function linkFace(o, i) {
  return (
    (o.code === '021' && (i === 0 || i === 10 || i === 11)) ||
    (o.code === '096' && (i === 17 || i === 25))
  )
}

export function connector(b, o) {
  const ns = o.code === '096'
  const { x, z, length, depth, clearance, bays } = ns ? broad : mudd
  const stone = ns ? '#dedcd3' : '#cbb595',
    trim = ns ? '#b4b3ad' : '#e3c89f'
  // u follows the direction of travel. v spans the opening.
  const box = (u, h, v, l, H, w, c) =>
    b.box(
      x + (ns ? v : u),
      o.base + h,
      z + (ns ? u : v),
      ns ? w : l,
      H,
      ns ? l : w,
      c,
    )
  if (!ns) box(0, (o.h - 4) / 2, 3.44, length, o.h + 4, 3.26, stone)
  box(0, (clearance + o.h) / 2, 0, length, o.h - clearance, depth, stone)
  for (const side of [-1, 1]) {
    const end = (side * length) / 2
    for (const level of [clearance + 0.19, o.h - 0.11])
      box(end, level, 0, 0.32, 0.26, depth + 0.18, trim)
    const n = ns ? 3 : 1,
      span = depth / n
    for (let j = 0; j < n; j++) {
      const v = span * (j + 0.5) - depth / 2
      for (let row = 0; row < 2; row++) {
        const rise = (o.h - clearance) / 2
        const h = clearance + rise * (row + 0.5)
        box(end, h, v, 0.11, rise * 0.59, span * 0.71, '#303938')
        for (const s of [-1, 1])
          box(
            end + side * 0.06,
            h,
            v + s * span * 0.17,
            0.04,
            rise * 0.54,
            span * 0.32,
            '#48616b',
          )
        box(
          end + side * 0.08,
          h - rise * 0.3,
          v,
          0.23,
          0.105,
          span * 0.76,
          trim,
        )
      }
    }
  }
  for (let i = 0; i < bays; i++) {
    const u = length * ((i + 0.5) / bays - 0.5)
    box(u, clearance - 0.02, 0, 0.14, 0.09, depth, trim)
    if (i % 2 === 0) box(u, clearance - 0.08, 0, 0.28, 0.04, 1.05, '#fff1c8')
  }
}
