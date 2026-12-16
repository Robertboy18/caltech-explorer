// The Facilities driveway crosses the north end of South Mudd.
// Both collision and rendering use the same estimated soffit height.
const mudd = {
  x: -205.41,
  z: 129.28,
  length: 10.48,
  depth: 3.62,
  clearance: 5.15,
  bays: 4,
}
export function belowLink(o, x, z, y) {
  if (o.code === '021')
    return z < mudd.z + mudd.depth / 2 && y < o.base + mudd.clearance
  if (o.code === '096' && x > -166.82) {
    if(x>=-156.25) return (z<=-219.6 && y<o.stairBase+3) || y>o.stairBase+2*o.h/3+1.1
    const level=(y-o.stairBase)/(o.h/3)
    return level<.94 || (level>1.23 && level<1.94) || level>2.23
  }
  return false
}

export function linkFace(o, i) {
  return o.code === '021' && (i === 0 || i === 10 || i === 11)
}

export function connector(b, o) {
  const { x, z, length, depth, clearance, bays } = mudd
  const stone = '#cbb595', trim = '#e3c89f'
  const box = (u, h, v, l, H, w, c) => b.box(x+u,o.base+h,z+v,l,H,w,c)
  // The footprint mesh already caps the link. Stop both infill solids below it.
  const cap=o.h-.12
  box(0, (cap - 4) / 2, 3.44, length, cap + 4, 3.26, stone)
  box(0, (clearance + cap) / 2, 0, length, cap - clearance, depth, stone)
  for (const side of [-1, 1]) {
    const end = (side * length) / 2
    for (const level of [clearance + 0.19, o.h - 0.11])
      box(end, level, 0, 0.32, 0.26, depth + 0.18, trim)
    const n = 1,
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
