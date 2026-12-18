import * as T from 'three'
import { entryZ as z, underside } from './mallDecks'

const landing = 2.47,
  bronze = '#3a2c22',
  limestone = '#d9cdb9'

// The southward walk passes a small flight just before the recessed lobby.
// B23 returns change from ~2.0 to ~2.4 m between x=-3.5 and x=-2.
// The pale slabs on each side cap the low cheeks and double as seats.
function steps(b) {
  const foot = -3.382,
    tread = 0.371,
    width = 5.24
  b.steps.flight(-8.49, z, 1, 0, 6.68, width, false)
  for (let j = 0; j < 3; j++) {
    const v = landing - 0.149 * (2 - j),
      x = foot + tread * j
    b.tread(x + tread / 2, v - 0.31, z, tread, 0.62, width, '#c6b9a4')
    b.box(x - 0.007, v - 0.066, z, 0.017, 0.041, width, '#998b78')
    b.box(x - 0.011, v - 0.009, z, 0.024, 0.023, width, '#e0d9ca')
    b.box(x + 0.037, v + 0.002, z, 0.035, 0.005, width - 0.08, '#8e887b')
  }
  const top = foot + tread * 3
  for (const [l, r, d] of [
    [top, -0.87, width + 0.79],
    [-0.87, 5.96, 7.11],
  ]) {
    const args = [(l + r) / 2, landing - 0.325, z, r - l, 0.65, d, '#d3c6b1']
    if (l === top) b.tread(...args)
    else {
      b.steps.add(...args)
      for (const s of [-1, 1]) {
        const v = z + (s * d) / 2
        b.quad(
          [l, landing - 0.65, v],
          [r, landing - 0.65, v],
          [r, landing, v],
          [l, landing, v],
          '#b4a792',
        )
      }
    }
    for (const side of [-1, 1])
      b.box((l + r) / 2, landing + 0.001, z + side * 1.49, r - l, 0.003, 0.016, '#9c917e')
  }
  // Subdivide just the horizontal surface to catch light from the
  // threshold and planter. No extra light, texture or shadow pass.
  const first = b.count
  const point = (x, u) => [x, landing, z + u]
  const xs = [-0.87, 0.34, 1.36, 2.21, 2.9, 3.42, 3.88, 4.46, 5.04, 5.42, 5.96],
    zs = [-3.555, -2.51, -1.98, -1.43, -0.8, 0, 0.56, 1.11, 1.66, 2.44, 3.555]
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const x = xs[i - 1],
        u = zs[j - 1],
        X = xs[i],
        U = zs[j]
      b.quad(point(x, u), point(x, U), point(X, U), point(X, u), '#d3c6b1')
    }
  b.uplight?.(
    first,
    (x, _, u) =>
      0.031 +
      0.338 / (1 + 0.45 * (x - 4.97) ** 2 + 1.67 * (u - z + 1.62) ** 2) +
      0.13 / (1 + 1.48 * (x - 3.36) ** 2 + 1.4 * (u - z - 1.14) ** 2),
  )
  for (let j = 0; j < 4; j++)
    b.box(top + j * 1.82, landing + 0.002, z, 0.015, 0.004, j ? 7 : width, '#978876')
  for (const s of [-1, 1]) {
    const v = z + s * (width / 2 + 0.215),
      x = foot + 0.849
    b.box(x, landing - 0.384, v, 1.808, 0.695, 0.39, '#a69e8e')
    b.box(x, landing - 0.103, v, 1.812, 0.063, 0.398, '#726650')
    b.box(x, landing - 0.009, v, 1.894, 0.128, 0.449, limestone)
    b.bench(x, v, landing + 0.055, 1.894, 0.449, s < 0 ? Math.PI : 0)
  }
}

// The tall glass slot sits on the northern face of a shallow V. Follow
// both GIS facets instead of placing the door across the whole recess.
function rearWall(b, [x, u], [X, U], door) {
  const length = Math.hypot(X - x, U - u),
    dx = (X - x) / length,
    dz = (U - u) / length,
    yaw = Math.atan2(-dz, dx)
  const pos = (a, y, d) => [x + a * dx - d * dz, landing + y, u + a * dz + d * dx]
  const mid = 1.992,
    head = 10.47
  function rect(a, y, w, h, d, c, glow) {
    b.quad(pos(a, y, d), pos(a + w, y, d), pos(a + w, y + h, d), pos(a, y + h, d), c, 1, glow)
  }
  function trim(a, y, w, h, d, D, c = bronze) {
    b.box(...pos(mid + a, y, d), w, h, D, c, yaw)
  }
  const start = b.count
  rect(0, -0.45, length, underside - landing + 0.46, 0, '#754b32')
  // The photos resolve narrow vertical modules with staggered joints.
  // Colour and spacing are estimated. Keep the layout deterministic.
  const skins = [
    '#995d34',
    '#a86c43',
    '#ae724b',
    '#9d6440',
    '#bd8455',
    '#865236',
    '#a2704f',
    '#955b3b',
  ]
  const runs = door
    ? [
        [0, mid - 0.861],
        [mid + 0.861, length],
      ]
    : [[0, length]]
  for (const [l, r] of runs) {
    const n = Math.round((r - l) / 0.091),
      pitch = (r - l) / n
    for (let i = 0; i < n; i++) {
      let y = 0
      for (let j = 0; y < head - 0.003; j++) {
        const code = i * 132.51 + j * 74.14 + l * 173.1
        const h = Math.min(head - y, (j ? 0.411 : 0.265) + 0.129 * Math.sin(code))
        const c = skins[Math.floor(4 + 3.99 * Math.sin(code * 9.67))]
        rect(l + i * pitch, y, pitch, h, 0.016, c)
        y += h
      }
    }
  }
  b.uplight?.(
    start,
    // Preserve the light and dark courses under the warm wall wash.
    (_, Y, Z, red) =>
      red * (0.124 + 1.12 / (1 + 0.122 * (Y - 10.03) ** 2 + 0.143 * (Z - z - 0.42) ** 2)),
  )
  if (!door) return
  const w = 1.722
  trim(0, head / 2, w, head, 0.043, 0.062, '#251f1a')
  for (const s of [-1, 1]) {
    const a = mid + s * 0.423
    for (const [v, h] of [
      [0.19, 0.603],
      [0.96, 1.218],
    ]) {
      rect(a - 0.355, v, 0.71, h, 0.086, '#494b4e', 1.37)
    }
    for (const [j, h] of [
      [2.356, 2.26],
      [4.666, 2.02],
      [6.733, 1.62],
      [8.405, 1.98],
    ]) {
      rect(a - 0.393, j, 0.786, h, 0.083, '#333842', j > 7 ? 0.754 : 0.038)
    }
    trim(s * 0.837, head / 2, 0.063, head, 0.101, 0.113)
    trim(s * 0.048, 1.122, 0.073, 2.25, 0.119, 0.096)
    trim(s * 0.142, 1.058, 0.026, 0.471, 0.226, 0.029, '#989894')
    for (const y of [0.86, 1.246]) trim(s * 0.142, y, 0.032, 0.029, 0.181, 0.111, '#989894')
    trim(s * 0.423, 0.876, 0.73, 0.108, 0.103, 0.045)
    trim(s * 0.423, 0.102, 0.745, 0.16, 0.098, 0.052)
  }
  trim(0, 6.381, 0.045, 8.168, 0.099, 0.062)
  for (const h of [2.26, 4.64, 6.71, 8.38, 10.415])
    trim(0, h, w, h < 3 ? 0.113 : 0.048, 0.103, 0.094)
  trim(0, 0.015, w, 0.03, 0.171, 0.281, '#989894')
  const [cx, , cz] = pos(mid, 0, 0.085)
  b.steps.solids.box(cx, cz, w, 0.25, yaw, landing, landing + head)
}

function greenery(b) {
  const x = 3.72,
    v = z + 1.13
  const start = b.count
  b.cyl(x, landing + 0.057, v, 0.659, 0.114, '#524b3e')
  b.cyl(x, landing + 0.297, v, 0.722, 0.491, '#f2e8d8')
  b.cyl(x, landing + 0.54, v, 0.656, 0.024, '#483c2f')
  b.uplight?.(start, (_, y) => (y > landing + 0.12 ? 0.431 : 0.039))
  b.contacts.circle(x, v, 0.724, landing - 0.11, landing + 0.55)
  b.cyl(x, landing + 1.31, v, 0.034, 1.72, '#6d5337')
  b.contacts.circle(x, v, 0.108, landing + 0.54, landing + 2.31)
  for (let j = 0; j < 14; j++) {
    const t = 2.43 * j,
      r = 0.48 * Math.sin(j * 0.73) * (1.4 - 0.067 * j)
    b.box(
      x + 0.5 * r * Math.sin(t),
      landing + 1.008 + 0.095 * j,
      v + 0.5 * r * Math.cos(t),
      0.023,
      Math.hypot(0.45, r),
      0.024,
      '#645138',
      t,
      0,
      Math.atan2(r, 0.45),
    )
    b.steps.shrubs.push([
      x + r * Math.sin(t),
      landing + 1.16 + 0.095 * j,
      v + r * Math.cos(t),
      0.282,
      0.384 + 0.087 * Math.sin(t),
      0.42,
    ])
  }
  // Aggregate pot visible at the outer end of the covered walk.
  const a = -0.49,
    q = z + 2.996
  b.cyl(a, landing + 0.431, q, 0.369, 0.862, '#b5a589')
  b.cyl(a, landing + 0.86, q, 0.32, 0.02, '#433526')
  b.contacts.circle(a, q, 0.369, landing - 0.111, landing + 1.12)
  b.steps.shrubs.push([a, landing + 0.804, q, 0.47, 0.98])
}

export function hallEntry(b, o) {
  steps(b)
  rearWall(b, o.p[16], o.p[17], true)
  rearWall(b, o.p[17], o.p[18], false)
  greenery(b)
  const start = b.count
  b.box(2.44, 13.358, z, 6.522, 0.856, 7.162, '#624831')
  for (let i = -1; i <= 1; i++) {
    const q = z + i * 1.819,
      w = i ? 1.317 : 1.646
    b.box(1.779, 12.892, q, 3.75, 0.094, w + 0.169, '#322920')
    b.box(1.779, 12.818, q, 3.58, 0.061, w, '#e1dcd6')
  }
  b.uplight?.(start, (_, y) => (y < 12.838 ? 0.579 : 0.011))
  b.steps.solids.box(2.44, z, 6.522, 7.162, 0, 12.78, 13.82)
}

// A single face for the three lines on the low stone marker. The outer
// rim, face recess and slab cast shadows across the lettering.
export function baxterSign(scene, b, ground) {
  const x = -6.196,
    v = -89.23,
    y = ground(x, v)
  const start = b.count
  b.box(x, y + 0.242, v, 0.181, 0.614, 1.754, '#bcae99')
  b.box(x - 0.094, y + 0.277, v, 0.044, 0.495, 1.687, '#e6d9c3')
  for (const s of [-1, 1]) {
    b.box(x - 0.102, y + 0.262, v + s * 0.864, 0.098, 0.583, 0.049, '#f1e1c7')
    b.box(x - 0.102, y + 0.277 + s * 0.268, v, 0.098, 0.053, 1.686, '#eedfc5')
  }
  b.uplight?.(start, () => 0.073)
  b.contacts.box(x, v, 0.31, 1.78, 0, y - 0.085, y + 0.56)
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 280
  const c = canvas.getContext('2d')
  c.textAlign = 'center'
  c.font = 'bold 59px Arial'
  c.letterSpacing = '6px'
  for (const [i, text] of [
    'DONALD E BAXTER M D',
    'HALL OF THE HUMANITIES',
    'AND SOCIAL SCIENCES',
  ].entries()) {
    c.fillStyle = '#38332e'
    c.fillText(text, 512, 91 + 73 * i, 922)
  }
  const map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const label = new T.Mesh(
    new T.PlaneGeometry(1.656, 0.454),
    new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }),
  )
  label.rotation.y = -Math.PI / 2
  label.position.set(x - 0.121, y + 0.264, v)
  label.receiveShadow = true
  scene.add(label)
}
