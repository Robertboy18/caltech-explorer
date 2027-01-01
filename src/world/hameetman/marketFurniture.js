import { grain } from '../../materials/grain.js'
import {
  BufferGeometry,
  Float32BufferAttribute,
  LatheGeometry,
  Vector2,
  DataTexture,
  SRGBColorSpace,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
} from 'three'

// Solid sheets with a smooth face and a separate normal at each cut edge.
// The profile follows the grain. Width and bow vary along its length.
function panels() {
  const points = [],
    uv = [],
    index = []
  function surface(width, length, sample, flip, repeat = 1, slots) {
    const start = points.length / 3
    for (let j = 0; j <= length; j++)
      for (let i = 0; i <= width; i++) {
        points.push(...sample(i, j))
        uv.push(i / width, (j / length) * repeat)
        if (i && j && !(i === 2 && slots?.includes(j))) {
          const d = start + j * (width + 1) + i,
            c = d - 1,
            b = d - width - 1,
            a = b - 1
          if (flip) index.push(a, c, b, b, c, d)
          else index.push(a, b, c, b, d, c)
        }
      }
  }
  function board(segments, steps, point, repeat, slots) {
    const sample = (i, j, k) => point((i / segments) * 2 - 1, j, k)
    for (const side of [-1, 1]) {
      surface(segments, steps, (i, j) => sample(i, j, side), side < 0, repeat, slots)
      surface(1, steps, (i, j) => point(side, j, i * 2 - 1), side > 0, repeat)
      surface(segments, 1, (i, j) => sample(i, side < 0 ? 0 : steps, j * 2 - 1), side > 0)
    }
    // On a three-column sheet a slot omits the middle cell. Close all
    // four exposed cut faces with their own normals.
    for (const row of slots ?? [])
      for (const s of [-1, 1]) {
        surface(1, 1, (i, j) => sample(s < 0 ? 1 : 2, row - 1 + j, i * 2 - 1), s < 0)
        surface(1, 1, (i, j) => sample(i + 1, s < 0 ? row - 1 : row, j * 2 - 1), s < 0)
      }
  }
  function ply(profile, thickness, segments, z = 0, slots) {
    const last = profile.length - 1
    const axes = profile.map((_, i) => {
      const a = profile[Math.max(i - 1, 0)],
        b = profile[Math.min(i + 1, last)]
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        d = Math.hypot(dx, dy)
      return [-dy / d, dx / d]
    })
    board(
      segments,
      last,
      (u, j, side) => {
        const [x, y, width, bow = 0, opening] = profile[j]
        if (opening && Math.abs(u) < 1) u = (Math.sign(u) * opening) / width
        const delta = side * thickness * 0.5 + bow * u * u
        return [x + axes[j][0] * delta, y + axes[j][1] * delta, z + width * u]
      },
      1,
      slots,
    )
  }
  function geometry() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(points, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(index)
    g.computeVertexNormals()
    return g
  }
  return { board, ply, geometry }
}

// The long table has curved plywood shells and flared legs. Model a single
// chair facing -X and instance it on both sides, with the seat at 46 cm.
export function bentChair() {
  const { ply, geometry } = panels()
  ply(
    [
      [-0.222, 0.413, 0.174],
      [-0.212, 0.443, 0.202],
      [-0.175, 0.455, 0.217],
      [0.087, 0.444, 0.216, 0.012],
      [0.154, 0.452, 0.2, 0.012],
      [0.18, 0.46, 0.157],
    ],
    0.014,
    2,
  )
  ply(
    [
      [0.156, 0.576, 0.144, 0.025],
      [0.161, 0.595, 0.184, 0.029],
      [0.182, 0.67, 0.216, 0.045],
      [0.216, 0.809, 0.214, 0.043],
      [0.222, 0.852, 0.199, 0.039],
      [0.225, 0.864, 0.17, 0.036],
    ],
    0.015,
    3,
  )
  ply(
    [
      [-0.136, 0.435, 0.061],
      [0.133, 0.428, 0.061],
      [0.213, 0.458, 0.059],
      [0.18, 0.549, 0.059],
      [0.178, 0.595, 0.059],
      [0.195, 0.696, 0.064],
    ],
    0.022,
    1,
  )
  // Each leg pair bends around into the rail below the seat.
  for (const s of [-1, 1]) {
    ply(
      [
        [-0.184, 0.0016, 0.043],
        [-0.135, 0.378, 0.043],
        [-0.09, 0.441, 0.043],
        [0.089, 0.435, 0.043],
        [0.13, 0.378, 0.043],
        [0.187, 0.0018, 0.043],
      ],
      0.024,
      1,
      0.124 * s,
    )
  }
  return geometry()
}

// The shell has an open lower back and a handhold under the rim.
export function stoolShell() {
  const { ply, geometry } = panels()
  ply(
    [
      [-0.221, 0.701, 0.184],
      [-0.213, 0.74, 0.207],
      [-0.175, 0.758, 0.218],
      [0.143, 0.748, 0.213, 0.016],
      [0.197, 0.764, 0.206, 0.012, 0.14],
      [0.181, 0.84, 0.184, 0.029, 0.122],
      [0.184, 0.964, 0.19, 0.039],
      [0.219, 1.089, 0.223, 0.037, 0.052],
      [0.229, 1.115, 0.224, 0.035, 0.061],
      [0.233, 1.139, 0.227, 0.037],
    ],
    0.014,
    3,
    0,
    [5, 8],
  )
  return geometry()
}

export function pedestal() {
  const points = [
    [0.303, 0],
    [0.294, 0.021],
    [0.13, 0.051],
    [0.079, 0.097],
    [0.056, 0.191],
    [0.041, 0.562],
    [0.053, 0.673],
    [0.133, 0.741],
  ]
  return new LatheGeometry(
    points.map(([x, y]) => new Vector2(x, y)),
    12,
  )
}

// Caltech's February 2019 opening announcement specifies a 24 ft
// Engelmann oak slab. Center, width and seat spacing are estimates.
export const oakTable = { x: -1.94, z: .12, length: 24 * .3048 }

export function liveEdge(random) {
  const { board, geometry } = panels()
  const steps = 63
  const edges = Array.from({ length: steps + 1 }, (_, j) =>
    [-1, 1].map(
      (s) => 0.441 + 0.009 * Math.sin(j * 0.31 + s) + 0.007 * Math.cos(j * 0.71) + random() * 0.016,
    ),
  )
  board(
    2,
    steps,
    (u, j, side) => {
      const edge = edges[j][u > 0 ? 1 : 0]
      return [-u * (edge + (side < 0 ? 0.004 : 0)), side * 0.0435, (j / steps - 0.5) * oakTable.length]
    },
    oakTable.length / 2.11,
  )
  const g = geometry()
  const { uv, normal } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = normal.getX(i),
      u = uv.getX(i)
    uv.setX(i, Math.abs(x) > 0.75 ? (x < 0 ? 0.918 : 0) + 0.082 * u : 0.082 + 0.836 * u)
  }
  return g
}

// Long fibres on the sawn surface, broken grain in a narrow strip at
// either edge. Repeat along the slab at a period of 2.11 metres.
export function burl() {
  const { data: src, width: size } = grain().image
  const w = size / 2,
    h = size
  const bytes = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = 4 * (x + y * size),
        off = 4 * (x + y * w)
      const big = src[i + 3] - 128,
        grain = src[i + 2] - 128
      const axis = (x * 2 + big * 0.17 + (src[i] - 128) * 0.053 + size) & (size - 1)
      // Fold only the long fibres. The original full-resolution grain tiles.
      const row = Math.min(y, h - 1 - y)
      const ripple = src[4 * (axis + size * (row >> 2)) + 3] - 128
      const fibres = src[4 * (axis + size * (row >> 4))] - 128
      const edge = Math.min(x, w - 1 - x) < 21
      const value = edge
        ? 16 + big * 0.72 + grain * 0.29
        : 0.24 * big + 0.48 * ripple + 0.45 * fibres + 0.12 * grain
      bytes[off] = 146 + value
      bytes[off + 1] = 118 + value * 0.92
      bytes[off + 2] = 92 + value * 0.85
      bytes[off + 3] = 255
    }
  const map = new DataTexture(new Uint8Array(bytes.buffer), w, h)
  map.colorSpace = SRGBColorSpace
  map.generateMipmaps = true
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.wrapT = RepeatWrapping
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// The Browne chair has a separate thin shell. It bows around the sitter
// and meets the two steel uprights about 19 cm either side of center.
export function diningBack() {
  const { board, geometry } = panels()
  const rows = [
    [0.542, 0.201],
    [0.557, 0.222],
    [0.892, 0.225],
    [0.91, 0.203],
  ]
  board(
    6,
    3,
    (u, j, side) => {
      const [y, width] = rows[j]
      const x = u * width
      const post = 0.223 + (y - 0.397) * Math.tan(0.069)
      const bow = (0.188 * 0.188 - x * x) * 0.86
      return [x, y + 0.006 * u * u, post - 0.019 + 0.006 * side + bow]
    },
    1,
  )
  return geometry()
}
