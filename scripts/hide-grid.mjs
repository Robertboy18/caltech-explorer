// Turns the campus's opaque geometry into the sight survey that
// src/rules/hideSight.js traces. Plain arithmetic, so tests can feed it boxes.
import { band, cell } from '../src/rules/hideSight.js'
import { packViews, reachable } from './hide-reach.mjs'

const bands = 64
// A wall counts in a cell only where three parallel lines through it all meet
// something: posts, pickets and bike hoops are seen past. It also has to fill
// two bands in a row, which leaves out rails.
const offsets = [0.1, 0.25, 0.4]
const fine = 0.1 // how finely the meeting points are kept
const agree = 3 // how many of those apart the three lines may meet it
const reach = 68 // metres surveyed each way from the middle of an area

/** The square of cells an area is surveyed on. */
export function frameFor(area, low) {
  return { x0: area.x - reach, z0: area.z - reach, n: Math.round((2 * reach) / cell), y0: Math.round((low - 0.2) * 100) / 100 }
}

// Lines run along `a`, stacked across `b` and up `y`. Note where each meets a
// triangle, then keep the cells where neighbouring lines agree.
function pass(triangles, { n, y0 }, a0, b0, a, b) {
  const rows = n * offsets.length,
    bins = Math.ceil((n * cell) / fine),
    words = Math.ceil(bins / 32),
    hits = new Uint32Array(rows * bands * words)
  const eps = 1e-7
  for (let t = 0; t < triangles.length; t += 9) {
    const p0a = triangles[t + a], p0b = triangles[t + b], p0y = triangles[t + 1],
      ua = triangles[t + 3 + a] - p0a, ub = triangles[t + 3 + b] - p0b, uy = triangles[t + 4] - p0y,
      va = triangles[t + 6 + a] - p0a, vb = triangles[t + 6 + b] - p0b, vy = triangles[t + 7] - p0y
    const det = ub * vy - vb * uy
    if (Math.abs(det) < 1e-9) continue
    const low = Math.min(0, uy, vy) + p0y,
      high = Math.max(0, uy, vy) + p0y
    const first = Math.max(0, Math.ceil((low - y0) / band - 0.5 - eps)),
      last = Math.min(bands - 1, Math.floor((high - y0) / band - 0.5 + eps))
    if (first > last) continue
    const left = Math.min(0, ub, vb) + p0b,
      right = Math.max(0, ub, vb) + p0b
    const from = Math.max(0, Math.floor((left - b0) / cell)),
      to = Math.min(n - 1, Math.floor((right - b0) / cell))
    for (let j = from; j <= to; j++)
      for (let o = 0; o < offsets.length; o++) {
        const at = b0 + j * cell + offsets[o]
        if (at < left - eps || at > right + eps) continue
        const row = (j * offsets.length + o) * bands
        for (let k = first; k <= last; k++) {
          const y = y0 + (k + 0.5) * band
          const u = ((at - p0b) * vy - vb * (y - p0y)) / det,
            v = (ub * (y - p0y) - (at - p0b) * uy) / det
          if (u < -eps || v < -eps || u + v > 1 + eps) continue
          const bin = Math.floor((p0a + u * ua + v * va - a0) / fine)
          if (bin >= 0 && bin < bins) hits[(row + k) * words + (bin >>> 5)] |= 1 << (bin & 31)
        }
      }
  }
  const near = (row, k, bin) => {
    const start = (row * bands + k) * words
    for (let i = Math.max(0, bin - agree); i <= Math.min(bins - 1, bin + agree); i++)
      if (hits[start + (i >>> 5)] & (1 << (i & 31))) return true
    return false
  }
  // Cells by [row across b][cell along a], 64 bands in two words each.
  const solid = new Uint32Array(n * n * 2)
  const middle = Math.floor(offsets.length / 2)
  for (let j = 0; j < n; j++) {
    const own = j * offsets.length + middle
    for (let k = 0; k < bands; k++) {
      // The two faces of a thin wall are one wall. Marked twice, it can land in
      // two cells and leave a gap between them where it runs off square.
      let marked = -Infinity
      for (let w = 0; w < words; w++) {
        let word = hits[(own * bands + k) * words + w]
        while (word) {
          const bit = 31 - Math.clz32(word & -word)
          word &= word - 1
          const bin = w * 32 + bit
          if (bin - marked <= agree) continue
          let all = true
          for (let o = 0; all && o < offsets.length; o++)
            if (o !== middle) all = near(j * offsets.length + o, k, bin)
          if (!all) continue
          marked = bin
          const i = Math.floor(((bin + 0.5) * fine) / cell)
          if (i < n) solid[(j * n + i) * 2 + (k >>> 5)] |= 1 << (k & 31)
        }
      }
    }
  }
  // Keep only what stands at least two bands tall.
  for (let c = 0; c < n * n; c++) {
    const lo = solid[c * 2],
      hi = solid[c * 2 + 1]
    if (!lo && !hi) continue
    solid[c * 2] = lo & ((lo << 1) | (lo >>> 1) | (hi << 31))
    solid[c * 2 + 1] = hi & ((hi << 1) | (hi >>> 1) | (lo >>> 31))
  }
  return solid
}

/**
 * @param {Float32Array|number[][]} triangles  nine coordinates each
 * @returns {{ x: Uint32Array, z: Uint32Array }} walls per cell: `x` are those a
 *   line along x meets, `z` those a line along z meets
 */
export function surveyTriangles(triangles, frame) {
  const flat = Array.isArray(triangles) ? Float64Array.from(triangles.flat()) : triangles
  const x = pass(flat, frame, frame.x0, frame.z0, 0, 2),
    swapped = pass(flat, frame, frame.z0, frame.x0, 2, 0),
    z = new Uint32Array(swapped.length)
  const { n } = frame
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      z[(j * n + i) * 2] = swapped[(i * n + j) * 2]
      z[(j * n + i) * 2 + 1] = swapped[(i * n + j) * 2 + 1]
    }
  return { x, z }
}

const base64 = (bytes) => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64')

/** Pack a survey: each distinct cell once, then runs of which one comes next. */
export function encodeArea({ x, z }, { x0, z0, n, y0 }) {
  const palette = [[0, 0, 0, 0]],
    known = new Map([['0,0,0,0', 0]]),
    runs = []
  const number = (value) => {
    while (value > 127) {
      runs.push((value & 127) | 128)
      value = Math.floor(value / 128)
    }
    runs.push(value)
  }
  let run = 0,
    previous
  for (let c = 0; c < n * n; c++) {
    const entry = [x[c * 2], x[c * 2 + 1], z[c * 2], z[c * 2 + 1]],
      key = entry.join()
    let id = known.get(key)
    if (id === undefined) {
      id = palette.push(entry) - 1
      known.set(key, id)
    }
    if (run && id !== previous) {
      number(run)
      number(previous)
      run = 0
    }
    previous = id
    run++
  }
  number(run)
  number(previous)
  if (palette.length > 65536) throw Error('Too many kinds of cell')
  return { x0, z0, n, y0, palette: base64(Uint32Array.from(palette.flat())), cells: base64(Uint8Array.from(runs)) }
}

const skip = /lily|lilies/i

/**
 * Every opaque triangle in a built scene, sorted into the frames it reaches.
 * The ground, glass, water and leaf cards are left out.
 */
export function sceneTriangles({ scene, groundMaterial }, frames) {
  const lists = frames.map(() => [])
  const size = frames.map((f) => f.n * cell)
  const point = new Float64Array(9)
  scene.traverse((mesh) => {
    if (!mesh.isMesh || mesh.visible === false || skip.test(mesh.name)) return
    const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
    if (material === groundMaterial || material.transparent || material.alphaTest > 0 ||
        material.isShaderMaterial || mesh.isReflector) return
    const g = mesh.geometry,
      position = g.attributes.position,
      index = g.index?.array
    const total = index?.length ?? position.count,
      start = g.drawRange.start,
      end = Math.min(total, start + g.drawRange.count)
    const local = new Float64Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      local[i * 3] = position.getX(i)
      local[i * 3 + 1] = position.getY(i)
      local[i * 3 + 2] = position.getZ(i)
    }
    const copies = mesh.isInstancedMesh ? mesh.count : 1
    const matrix = mesh.matrixWorld.clone(),
      instance = mesh.matrixWorld.clone()
    for (let copy = 0; copy < copies; copy++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(copy, instance)
        matrix.multiplyMatrices(mesh.matrixWorld, instance)
      }
      const e = matrix.elements
      for (let t = start; t + 2 < end; t += 3) {
        for (let v = 0; v < 3; v++) {
          const k = 3 * (index ? index[t + v] : t + v),
            x = local[k], y = local[k + 1], z = local[k + 2]
          point[v * 3] = e[0] * x + e[4] * y + e[8] * z + e[12]
          point[v * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]
          point[v * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]
        }
        const left = Math.min(point[0], point[3], point[6]),
          right = Math.max(point[0], point[3], point[6]),
          back = Math.min(point[2], point[5], point[8]),
          front = Math.max(point[2], point[5], point[8])
        for (let f = 0; f < frames.length; f++) {
          const { x0, z0 } = frames[f]
          if (right < x0 || left > x0 + size[f] || front < z0 || back > z0 + size[f]) continue
          for (let i = 0; i < 9; i++) lists[f].push(point[i])
        }
      }
    }
  })
  return lists.map((list) => Float32Array.from(list))
}

/** The frame of every area, set just under the lowest ground anyone can stand on. */
export function areaFrames(world, areas) {
  return areas.map((area) => {
    let low = Infinity
    for (let x = area.x - area.r; x <= area.x + area.r; x += 1)
      for (let z = area.z - area.r; z <= area.z + area.r; z += 1)
        if (Math.hypot(x - area.x, z - area.z) <= area.r && !world.blocked(x, z)) low = Math.min(low, world.ground(x, z))
    return frameFor(area, low)
  })
}

/** The contents of rooms/hideSight.json for a built world. */
// How far inside a piece's footprint it is certainly opaque:
// leaves at the edges let some sight through. Screens are solid board.
const inset = { hedge: 0.17, shrubs: 0.3, planter: 0.21, screen: 0 }
/** The solid boxes of the cover near an area, for hideSight.js. */
export function coverBoxes({ ground }, area, pieces, solidsOf) {
  const round = (v, k = 100) => Math.round(v * k) / k
  return pieces
    .filter((p) => Math.hypot(p.x - area.x, p.z - area.z) <= area.r + 6)
    .flatMap((p) => {
      const c = Math.cos(p.yaw),
        s = Math.sin(p.yaw),
        at = (a, b) => [p.x + a * c + b * s, p.z - a * s + b * c]
      const y = ground(p.x, p.z),
        corners = [-1, 1].flatMap((i) => [-1, 1].map((k) => ground(...at((i * p.length) / 2, (k * p.depth) / 2))))
      const low = Math.min(y, ...corners) - 0.1,
        cut = inset[p.kind]
      return (
        solidsOf(p)
          // A screen's bins stand below a crouching head.
          .filter(([, , w]) => p.kind !== 'screen' || w !== 0.8)
          .map(([a, b, w, d]) => [
            ...at(a, b).map((v) => round(v)),
            round(c, 1000),
            round(s, 1000),
            round(Math.max(0.04, w / 2 - cut)),
            round(Math.max(0.04, d / 2 - cut)),
            round(low),
            // Leaves close over the core almost to the piece's full height.
            round(y + p.height - 0.03),
          ])
      )
    })
}

export function surveyWorld(world, areas, cover) {
  const frames = areaFrames(world, areas),
    triangles = sceneTriangles(world, frames)
  return {
    areas: Object.fromEntries(
      areas.map((area, i) => [area.id, {
        ...encodeArea(surveyTriangles(triangles[i], frames[i]), frames[i]),
        views: packViews(area, reachable(world, area), frames[i].y0),
        ...(cover && { boxes: coverBoxes(world, area, cover.pieces, cover.solidsOf) }),
      }]),
    ),
  }
}
