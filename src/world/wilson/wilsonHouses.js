// Street faces on the west side of Wilson. The separate projections follow
// Facilities vertices. Shutters, porch depths and dormers are estimates from
// the individual Caltech photos. Link the upper faces to the same base as
// the side windows, but put the thresholds at the local grade.
const faces = {
  '039': [16, 17, 18, 19, 20],
  '042': [15, 16, 17, 18],
  '063': [8, 9, 10],
  '064': [0, 1, 17, 18, 19],
  '065': [11],
}
const white = '#f3eddd',
  green = '#30433c',
  dark = '#29292a',
  reveal = '#b59e7f'
export function wilsonFront(b, o, ground) {
  // Fitzhugh's outline stops at its low wing, which renumbers the face.
  const edges = o.fitzhugh ? [o.fitzhugh.front] : faces[o.code]
  if (!edges || o.bounds[2] < -300) return
  const top = o.base + o.h
  const box = (x, y, z, w, h, d, c) => b.box(x, y, z, d, h, w, c)
  function sash(x, y, z, w, h, shutters = true, frame = white) {
    box(x + 0.044, y, z, w + 0.21, h + 0.22, 0.114, frame)
    box(x + 0.114, y, z, w, h, 0.076, '#374955')
    for (let i = -1; i <= 1; i++) box(x + 0.156, y + (i * h) / 4, z, w, 0.033, 0.04, frame)
    for (const s of [-1, 1]) {
      box(x + 0.155, y, z + (s * w) / 6, 0.036, h, 0.046, frame)
      box(x + 0.106, y + s * (h / 2 + 0.096), z, w + 0.36, 0.106, 0.29, frame)
      if (shutters) {
        const Z = z + s * (w * 0.65 + 0.105),
          shade = o.code === '039' ? dark : green
        box(x + 0.113, y, Z, w * 0.3, h + 0.14, 0.125, shade)
        for (const v of [-0.45, 0, 0.45]) box(x + 0.193, y + v * h, Z, w * 0.3, 0.056, 0.048, '#48524a')
      }
    }
  }
  function entry(x, z, w, columns = true, frame = white) {
    const y = ground(x + 0.7, z)
    box(x + 0.09, y + 1.26, z, 1.95, 2.74, 0.25, frame)
    box(x + 0.24, y + 1.19, z, 1.55, 2.47, 0.11, '#47362f')
    for (const s of [-1, 1]) {
      box(x + 0.312, y + 1.46, z + s * 0.367, 0.58, 1.61, 0.055, '#374955')
      for (let i = -2; i <= 2; i++)
        box(x + 0.345, y + 1.46 + i * 0.286, z + s * 0.367, 0.62, 0.036, 0.035, frame)
      box(x + 0.352, y + 1.46, z + s * 0.367, 0.028, 1.62, 0.038, frame)
      box(x + 0.377, y + 0.98, z + s * 0.096, 0.052, 0.275, 0.074, '#ccaf7c')
      if (columns) {
        const Z = z + s * (w / 2 - 0.28)
        b.cyl(x + 1.06, y + 1.29, Z, 0.114, 2.66, frame)
        for (const h of [0.11, 2.47]) box(x + 1.06, y + h, Z, 0.36, 0.22, 0.36, frame)
        b.contacts.circle(x + 1.06, Z, 0.15, y - 0.11, y + 2.65)
      }
    }
    const d = columns ? 1.49 : 0.61
    box(x + d / 2 - 0.05, y + 2.66, z, w, 0.22, d, frame)
    box(x + d / 2 - 0.05, y + 2.805, z, w + 0.26, 0.09, d + 0.22, reveal)
    b.contacts.box(x + d / 2 - 0.05, z, d, w, 0, y + 2.55, y + 2.86)
  }
  function pediment(x, y, z, w, rise, roof) {
    const A = [x, y, z - w / 2],
      B = [x, y, z + w / 2],
      C = [x, y + rise, z]
    b.quad(A, B, C, A, white)
    for (const side of [-1, 1]) {
      const Z = z + (side * w) / 2
      const angle = -side * Math.atan2(rise, w / 2)
      b.box(
        x - 0.69,
        y + rise / 2,
        Z - (side * w) / 4,
        1.65,
        0.144,
        Math.hypot(w / 2, rise) + 0.31,
        roof,
        0,
        0,
        -angle,
      )
    }
  }
  if (o.code === '039') {
    // Yellow clapboard, black shutters and a recessed central portico.
    for (const side of [-1, 1]) {
      const z = 100.75 + side * 3.94
      sash(-270.65, top - 1.38, z, 1.88, 1.62)
      sash(-270.65, top - 4.16, z, 1.77, 2.02)
      box(-270.54, top - 3.0, z, 2.19, 0.25, 0.16, white)
    }
    sash(-271.72, top - 1.38, 100.75, 1.56, 1.53)
    entry(-271.72, 100.75, 2.59)
  }
  if (o.code === '042') {
    // The tiled brow is set below a balustrade. Only one occupied storey.
    for (const z of [148.32, 154.31]) sash(-269.7, top - 2.06, z, 1.81, 1.83)
    entry(-269.7, 151.32, 3.2, true, '#ecdfbc')
    b.box(-269.4, top - 0.36, 151.33, 1.1, 0.155, 10.76, '#af5737', 0, -0.29)
    for (const v of [0, 0.62]) box(-269.73, top + v, 151.33, 10.7, 0.144, 0.34, white)
    for (let i = -17; i <= 17; i++)
      box(-269.74, top + 0.31, 151.33 + i * 0.304, i % 6 === 0 ? 0.31 : 0.094, 0.56, 0.217, white)
    for (const z of [141.39, 144.5]) sash(-272.22, top - 2.06, z, 1.33, 1.65)
  }
  if (o.code === '063') {
    // Brown shingled upper storey with three dormers and a projecting
    // white gable at the north end.
    const x = -274.34
    b.box(x + 0.63, top - 1.56, 79.19, 3.4, 0.16, 9.59, '#775141', 0, -1.23)
    for (const z of [75.81, 79.14, 82.42]) {
      box(x + 0.49, top - 1.56, z, 1.05, 1.68, 1.32, white)
      sash(x + 1.17, top - 1.56, z, 0.76, 1.45, false)
    }
    entry(x, 76.69, 2.64)
    for (const z of [79.78, 82.18]) sash(x, top - 4.51, z, 1.25, 1.57)
    sash(-271.76, top - 4.51, 71.81, 2.19, 1.57)
    sash(-271.76, top - 1.61, 71.81, 1.43, 1.29)
    pediment(-271.53, top - 0.18, 71.81, 5.23, 1.06, '#64524b')
  }
  if (o.code === '064') {
    for (const z of [170.14, 180.1]) {
      for (const y of [top - 1.62, top - 4.77]) sash(-269.44, y, z, 2.31, 1.9, false, dark)
    }
    entry(-268.98, 175.08, 2.49, false, white)
    const floor = ground(-268.28, 175.08)
    // Shallow tiled canopy and the segmented arch visible from Wilson.
    b.box(-268.19, floor + 3.31, 175.08, 1.97, 0.16, 4.57, '#ab5a3d', 0, -0.211)
    for (const side of [-1, 1]) {
      const z = 175.08 + side * 1.09
      b.box(-267.61, floor + 0.96, z, 0.4, 2.13, 0.36, white)
      b.box(-267.36, floor + 0.96, z, 0.128, 2.13, 0.297, '#a67151')
      b.contacts.box(-267.61, z, 0.52, 0.39, 0, floor - 0.21, floor + 2)
    }
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * (i + 0.5)) / 18
      const y = floor + 2 + 1.09 * Math.sin(a),
        z = 175.08 + 1.09 * Math.cos(a)
      b.box(-267.62, y, z, 0.39, 0.386, 0.26, white, 0, 0, Math.PI / 2 - a)
      b.box(-267.36, y, z, 0.129, i % 2 ? 0.294 : 0.383, 0.206, '#9d6749', 0, 0, Math.PI / 2 - a)
      b.contacts.box(-267.61, z, 0.52, 0.204, 0, y - 0.16, floor + 3.56)
    }
    sash(-268.98, top - 1.62, 175.08, 1.62, 1.46, false, dark)
    pediment(-269.11, top - 0.13, 170.14, 5.79, 1.19, '#984731')
  }
  if (o.code === '065') {
    const x = -269.48
    for (let j = -2; j <= 2; j++) {
      sash(x, top - 1.86, 127.06 + j * 2.82, 1.16, 1.82, false)
      if (j) sash(x, top - 5.38, 127.06 + j * 2.82, 1.34, 2.05)
    }
    entry(x, 127.06, 3.13)
    pediment(x + 1.37, ground(x + 0.7, 127.06) + 2.85, 127.06, 3.13, 0.67, '#745945')
  }
  return edges
}
