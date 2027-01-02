// The temporary court: tinted turf, yellow lines and goals on the real ground,
// boards round an arena, and nets that shake when a goal goes in. Built once
// per court.
import * as T from 'three'
import { pitches } from '../world/athletics/pitches.js'
import { post, toWorld } from '../gameplay/soccer.js'

const yellow = 0xffd21f
const lineWidth = 0.1, lineLift = 0.03
// The turf tint lies under the lines; boards are this high.
const turfLift = 0.02, turfShade = 0.3, boardHeight = 0.5
// Longest piece of a line or net strand, so both follow the ground and bend.
const piece = 1, mesh = 0.4
const cornerRadius = 0.8, spotRadius = 0.08, rearPost = 0.03
// A shaken net: how far, how fast it dies and swings, how wide, how long.
const shake = 0.55, decay = 3, swing = 16, spread = 2, still = 1.4

const lerp = (a, b, k) => a + (b - a) * k

/** Triangles of a flat strip along court points, facing up, on the ground. */
export function strip(out, court, ground, path, width, lift) {
  const world = path.map(([u, v]) => toWorld(court.pitch, u, v))
  for (let i = 1; i < world.length; i++) {
    const [ax, az] = world[i - 1], [bx, bz] = world[i]
    const length = Math.hypot(bx - ax, bz - az)
    if (!length) continue
    const nx = ((bz - az) / length) * (width / 2), nz = (-(bx - ax) / length) * (width / 2)
    const parts = Math.ceil(length / piece - 1e-6)
    for (let k = 0; k < parts; k++) {
      const [x, z] = [lerp(ax, bx, k / parts), lerp(az, bz, k / parts)]
      const [X, Z] = [lerp(ax, bx, (k + 1) / parts), lerp(az, bz, (k + 1) / parts)]
      const corner = (cx, cz) => [cx, ground(cx, cz) + lift, cz]
      const a = corner(x - nx, z - nz), b = corner(x + nx, z + nz)
      const c = corner(X - nx, Z - nz), d = corner(X + nx, Z + nz)
      out.push(...a, ...c, ...b, ...b, ...c, ...d)
    }
  }
  return out
}

export const arc = (u, v, radius, from, to, steps = 48) =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = lerp(from, to, i / steps)
    return [u + Math.cos(a) * radius, v + Math.sin(a) * radius]
  })

function linePaths(court) {
  const { halfLength: L, halfWidth: W, boxDepth, boxHalf, circle, spot } = court
  const full = Math.PI * 2
  const paths = [
    [[-L, -W], [L, -W], [L, W], [-L, W], [-L, -W]],
    [[0, -W], [0, W]],
    arc(0, 0, circle, 0, full),
    arc(0, 0, spotRadius, 0, full, 8),
  ]
  for (const end of [-1, 1]) {
    const edge = end * (L - boxDepth)
    paths.push([[end * L, -boxHalf], [edge, -boxHalf], [edge, boxHalf], [end * L, boxHalf]])
    paths.push(arc(end * (L - spot), 0, spotRadius, 0, full, 8))
    for (const side of [-1, 1]) {
      // A quarter turn from along the goal line to along the touchline.
      const from = Math.atan2(-side, 0), to = Math.atan2(0, -end)
      const turn = Math.atan2(Math.sin(to - from), Math.cos(to - from))
      paths.push(arc(end * L, side * W, cornerRadius, from, from + turn, 8))
    }
  }
  return paths
}

/** A mesh of flat strips. */
export function flat(name, positions, material) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(
    positions.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  const made = new T.Mesh(geometry, material)
  made.name = name
  return made
}

function courtLines(court, ground) {
  const positions = []
  for (const path of linePaths(court)) strip(positions, court, ground, path, lineWidth, lineLift)
  return flat('match lines', positions, new T.MeshLambertMaterial({
    color: yellow, emissive: 0x4a3a00, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  }))
}

/** A darker sheet over the whole court, to set it apart from the painted pitch. */
function turf(court, ground) {
  const { halfLength: L, halfWidth: W } = court
  const positions = [], rows = Math.ceil(2 * W)
  for (let i = 0; i < rows; i++) {
    const v = -W + ((i + 0.5) * 2 * W) / rows
    strip(positions, court, ground, [[-L, v], [L, v]], (2 * W) / rows, turfLift)
  }
  const made = flat('match turf', positions, new T.MeshBasicMaterial({
    color: 0x08320f, transparent: true, opacity: turfShade, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  }))
  made.renderOrder = -1
  return made
}

/** Low boards along the lines, open at the goal mouths. */
function boards(court, ground) {
  const { halfLength: L, halfWidth: W, goalHalf: g } = court
  const runs = [[[-L, -W], [L, -W]], [[-L, W], [L, W]]]
  for (const u of [-L, L]) runs.push([[u, -W], [u, -g]], [[u, g], [u, W]])
  const positions = []
  for (const [[au, av], [bu, bv]] of runs) {
    const parts = Math.max(1, Math.ceil(Math.hypot(bu - au, bv - av) / piece))
    const corners = Array.from({ length: parts + 1 }, (_, i) => {
      const [x, z] = toWorld(court.pitch, lerp(au, bu, i / parts), lerp(av, bv, i / parts))
      const y = ground(x, z)
      return [[x, y, z], [x, y + boardHeight, z]]
    })
    for (let i = 0; i < parts; i++) {
      const [a, b] = corners[i], [c, d] = corners[i + 1]
      positions.push(...a, ...c, ...b, ...b, ...c, ...d)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  const made = new T.Mesh(geometry, new T.MeshBasicMaterial({
    color: 0xf4f1e4, transparent: true, opacity: 0.6, side: T.DoubleSide,
  }))
  made.name = 'match walls'
  return made
}

/** A point of the court, h metres above the ground there. */
const place = (court, ground, u, v, h) => {
  const [x, z] = toWorld(court.pitch, u, v)
  return new T.Vector3(x, ground(x, z) + h, z)
}

/** Posts, bars and stays of both goals: one instanced cylinder. */
function goalFrames(court, ground) {
  const { halfLength, goalHalf: g, goalHeight: top, netDepth } = court
  const beams = []
  for (const end of [-1, 1]) {
    const line = end * halfLength, rear = end * (halfLength + netDepth)
    const at = (u, v, h) => place(court, ground, u, v, h)
    for (const v of [-g, g]) {
      beams.push([at(line, v, 0), at(line, v, top), post])
      beams.push([at(rear, v, 0), at(rear, v, top), rearPost])
      beams.push([at(line, v, top), at(rear, v, top), rearPost])
      beams.push([at(line, v, rearPost), at(rear, v, rearPost), rearPost])
    }
    beams.push([at(line, -g, top), at(line, g, top), post])
    beams.push([at(rear, -g, top), at(rear, g, top), rearPost])
    beams.push([at(rear, -g, rearPost), at(rear, g, rearPost), rearPost])
  }
  const frames = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 8),
    new T.MeshLambertMaterial({ color: yellow, emissive: 0x3a2e00 }), beams.length)
  frames.name = 'match posts'
  const part = new T.Object3D(), up = new T.Vector3(0, 1, 0), run = new T.Vector3()
  beams.forEach(([from, to, radius], i) => {
    run.subVectors(to, from)
    const length = run.length()
    part.position.addVectors(from, to).multiplyScalar(0.5)
    part.quaternion.setFromUnitVectors(up, run.normalize())
    part.scale.set(radius, length + radius, radius)
    part.updateMatrix()
    frames.setMatrixAt(i, part.matrix)
  })
  frames.computeBoundingSphere()
  return frames
}

const steps = (from, to) => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / mesh - 1e-6))
  return Array.from({ length: n + 1 }, (_, i) => lerp(from, to, i / n))
}

/** The strands of one panel of net, as pairs of [u, v, h]. */
function panel(first, second, at) {
  const pairs = []
  first.forEach((a, i) => second.forEach((b, j) => {
    if (i) pairs.push(at(first[i - 1], b), at(a, b))
    if (j) pairs.push(at(a, second[j - 1]), at(a, b))
  }))
  return pairs
}

function nets(court, ground) {
  const { halfLength, goalHalf: g, goalHeight: top, netDepth, pitch } = court
  const vertices = []
  for (const end of [-1, 1]) {
    const depths = steps(0, netDepth).map((d) => end * (halfLength + d))
    const widths = steps(-g, g), heights = steps(0, top)
    const rear = depths.at(-1)
    const strands = [
      ...panel(widths, heights, (v, h) => [rear, v, h]),
      ...panel(depths, widths, (u, v) => [u, v, top]),
      ...[-g, g].flatMap((v) => panel(depths, heights, (u, h) => [u, v, h])),
    ]
    for (const [u, v, h] of strands)
      vertices.push({ end, v, h, depth: (end * u - halfLength) / netDepth, at: place(court, ground, u, v, h) })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position',
    new T.Float32BufferAttribute(vertices.flatMap((q) => q.at.toArray()), 3))
  const lines = new T.LineSegments(geometry, new T.LineBasicMaterial({
    color: 0xf4f1e4, transparent: true, opacity: 0.55, depthWrite: false,
  }))
  lines.name = 'match nets'
  const heading = pitches[pitch][2], ax = Math.cos(heading), az = Math.sin(heading)
  const move = (amount) => {
    const position = geometry.attributes.position
    vertices.forEach((q, i) => {
      const by = amount(q)
      position.setXYZ(i, q.at.x + ax * by, q.at.y, q.at.z + az * by)
    })
    position.needsUpdate = true
  }
  let shaken = false
  /** Shake the net at one end, `age` seconds after the ball struck it at v, h. */
  function ripple({ end, v, h }, age) {
    const live = age < still
    if (!live && !shaken) return
    shaken = live
    const swung = live ? shake * Math.exp(-decay * age) * Math.sin(swing * age) : 0
    move((q) => (q.end === end
      ? end * swung * q.depth * Math.exp(-((q.v - v) ** 2 + (q.h - h) ** 2) / spread)
      : 0))
  }
  return { lines, ripple }
}

/**
 * The lines and goals of a court. The painted pitch of format 'full' has its
 * own, so it gets no more than any boards.
 * @param {import('../match/court.js').Court} court
 * @param {(x:number, z:number)=>number} ground
 * @param {boolean} [walls]  an arena
 */
export function courtMarks(court, ground, walls = false) {
  const full = court.format === 'full'
  const net = full ? { ripple() {} } : nets(court, ground)
  const parts = full ? [] : [turf(court, ground), courtLines(court, ground), goalFrames(court, ground), net.lines]
  if (walls) parts.push(boards(court, ground))
  return {
    parts,
    ripple: net.ripple,
    dispose() {
      for (const part of parts) {
        part.geometry.dispose()
        part.material.dispose()
      }
    },
  }
}
