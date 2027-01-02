// Instanced planting bed types: a flowering mat, strap-leaf tufts and river
// cobbles. Each is a few triangles and is culled at walking range, so the
// ground alone carries their colour in distant views. bedPieces.js has the
// types which are drawn into a builder's batch.
import * as T from 'three'
import { clipped } from '../../engine/distance'
import { haze } from '../../materials/detail'
import { strapLeaves } from './strapLeaves'
import { jitter } from './bedPieces'

const { sin, cos, PI } = Math
function geometry(position, color, uv, index) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  if (index) g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// Collect the calls of a Batch-style builder into one instanced shape.
function sculpt(draw) {
  const position = [], color = [], tone = new T.Color()
  const vertex = (x, y, z, c, m = 1) => {
    tone.set(c).multiplyScalar(m)
    position.push(x, y, z)
    color.push(tone.r, tone.g, tone.b)
  }
  const quad = (a, b, c, d, t, m = 1) => {
    for (const v of [a, b, c, a, c, d]) vertex(...v, t, v === a || v === b ? m : 1)
  }
  draw({ vertex, quad })
  return geometry(position, color)
}

const grass = ['#8da255', '#7b9447', '#a4b466', '#6b8542']
export const grassTuft = () => sculpt(b => {
  strapLeaves(b, 0, 0, 0, 1, .95, 1, grass)
  strapLeaves(b, .09, 0, -.07, 3, .7, .85, grass)
})

// Flat, rounded river stones in a loose disk, 13 triangles each. Their
// shared corners shade each one smooth.
const stones = ['#b3aea2', '#ccc5b4', '#9b958a', '#dad2c0', '#bbad9b', '#89847a']
export function cobblePatch(colors = stones) {
  const position = [], color = [], index = [], tone = new T.Color()
  for (let s = 0; s < 9; s++) {
    const a = s * 2.4, r = .175 * Math.sqrt(s)
    const x = r * sin(a), z = r * cos(a), turn = 6.28 * jitter(s, 3)
    const wide = .13 + .08 * jitter(s, 1), deep = wide * (.64 + .28 * jitter(s, 2))
    const high = .04 + .045 * jitter(s, 4), base = position.length / 3
    tone.set(colors[s % colors.length])
    for (const [ring, radius, height, shade] of [[0, 1, -.02, .72], [.5, .66, high, 1.08]])
      for (let i = 0; i < 5; i++) {
        const t = (i + ring) * 2 * PI / 5
        const u = cos(t) * wide * radius, v = sin(t) * deep * radius
        position.push(x + u * cos(turn) - v * sin(turn), height, z + u * sin(turn) + v * cos(turn))
        color.push(tone.r * shade, tone.g * shade, tone.b * shade)
      }
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5
      index.push(base + i, base + 5 + i, base + j, base + j, base + 5 + i, base + 5 + j)
    }
    for (const [p, q] of [[1, 2], [2, 3], [3, 4]]) index.push(base + 5, base + 5 + q, base + 5 + p)
  }
  return geometry(position, color, undefined, index)
}

// A low mound: five cards of one round leaf cluster, four leaning on a flat
// fifth. Its radius and height are at most one, so instances are scaled in
// metres and may face any way. The cut-out leaves give it a ragged edge.
export function groundMat() {
  const position = [], color = [], uv = []
  function card(points, shade) {
    for (const i of [0, 2, 1, 0, 3, 2]) {
      position.push(...points[i])
      color.push(shade[i], shade[i], shade[i])
      uv.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][i])
    }
  }
  const t = .705
  card([[-t, .74, -t], [t, .8, -t], [t, .7, t], [-t, .9, t]], [1.1, 1.1, 1.1, 1.1])
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + PI / 4, c = cos(a), s = sin(a)
    const at = (out, across, y) => [c * out - s * across, y, s * out + c * across]
    card([at(.8, -.6, -.06), at(.8, .6, -.06), at(.12, .6, 1), at(.12, -.6, 1)], [.7, .7, 1.05, 1.05])
  }
  return geometry(position, color, uv)
}

// Star jasmine: small bright leaves, and five-petalled white flowers.
export function matMaterial(flowers) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const g = canvas.getContext('2d')
  let seed = 9127
  const rand = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  const leaf = (x, y, long, short, angle, color) => {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, y, long, short, angle, 0, 2 * PI)
    g.fill()
  }
  const greens = ['#46702c', '#598630', '#6f9e3c', '#8ab550', '#a3c866']
  // A round cluster which thins toward its rim, clear of the corners.
  const spot = reach => {
    const r = reach * rand() ** .6, a = 2 * PI * rand()
    return [128 + r * cos(a), 128 + r * sin(a)]
  }
  for (let i = 0; i < 380; i++)
    leaf(...spot(113), 9 + 6 * rand(), 4 + 3 * rand(), PI * rand(),
      greens[Math.floor(greens.length * rand())])
  for (let i = 0; i < flowers; i++) {
    const [x, y] = spot(104), turn = rand()
    for (let k = 0; k < 5; k++) {
      const a = turn + k * 2 * PI / 5
      leaf(x + 4.4 * cos(a), y + 4.4 * sin(a), 4.6, 2.3, a + .35, '#f7f7ec')
    }
    leaf(x, y, 1.8, 1.8, 0, '#d5d67f')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const material = new T.MeshLambertMaterial({
    map, vertexColors: true, side: T.DoubleSide, alphaTest: .4,
  })
  material.onBeforeCompile = s => {
    haze(s)
    // Light the sloping sides like the bed's surface, not like walls.
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.4*normal);')
  }
  return material
}

function plain() {
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = haze
  return material
}

// Samples are [x, y, z, width, height, turn] in metres and scale factors.
// Each 12 m cell is its own mesh, so the far end of a long bed can drop out.
export function bedMesh(scene, shape, material = plain(), samples, reach, lowReach) {
  const cells = new Map()
  for (const sample of samples) {
    const key = Math.floor(sample[0] / 12) + ',' + Math.floor(sample[2] / 12)
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(sample)
  }
  const object = new T.Object3D(), tint = new T.Color()
  for (const list of cells.values()) {
    const mesh = new T.InstancedMesh(shape, material, list.length)
    list.forEach(([x, y, z, wide, tall, turn], i) => {
      object.position.set(x, y, z)
      object.rotation.y = turn
      object.scale.set(wide, tall, wide)
      object.updateMatrix()
      mesh.setMatrixAt(i, object.matrix)
      const k = .86 + .26 * jitter(x, z)
      mesh.setColorAt(i, tint.setRGB(k, k, k * .96))
    })
    mesh.receiveShadow = true
    scene.add(clipped(mesh, reach, lowReach))
  }
}
