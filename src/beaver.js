import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const fur = 0x81462b,
  paw = 0x432822
const sides = [-1, 1]
const material = new T.MeshLambertMaterial({ vertexColors: true })

// Each rigid piece is one mesh. Bake the tonal changes into the surface
// so the fur and paddle also work in the low graphics preset.
function sculpt(build) {
  const parts = []
  function surface(g, color, x, y, z, pitch = 0, yaw = 0, roll = 0) {
    const p = g.attributes.position
    const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    const c = new T.Color()
    for (let i = 0; i < p.count; i++) {
      if (typeof color === 'function') color(c, p.getX(i), p.getY(i), p.getZ(i))
      else c.set(color)
      colors.setXYZ(i, c.r, c.g, c.b)
    }
    g.setAttribute('color', colors)
    g.deleteAttribute('uv')
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')))
    g.translate(x, y, z)
    parts.push(g)
  }
  function oval(color, x, y, z, w, h, d, pitch = 0, yaw = 0, roll = 0) {
    const n = w > 0.13 ? 28 : 12
    surface(new T.SphereGeometry(1, n, n * 0.75).scale(w, h, d), color, x, y, z, pitch, yaw, roll)
  }
  build(oval, surface)
  const geometry = mergeGeometries(parts)
  for (const g of parts) g.dispose()
  return geometry
}

function coat(dark, light, height) {
  const a = new T.Color(dark),
    b = new T.Color(light)
  return (c, x, y, z) => c.copy(a).lerp(b, T.MathUtils.smoothstep(y, -height, height))
}

function head(oval) {
  // Broad skull tapering into a short blunt snout, with the eyes set
  // to either side of the bridge and small ears behind the brow.
  oval(coat(0x63321f, 0xa7653c, 0.23), 0, 0, 0, 0.275, 0.241, 0.268)
  oval(coat(0x744025, 0xa76439, 0.17), 0, -0.039, -0.149, 0.242, 0.174, 0.184)
  oval(0x744129, 0, -0.153, -0.234, 0.149, 0.076, 0.104)
  for (const s of sides) {
    oval(0x70391f, s * 0.216, 0.15, 0.034, 0.063, 0.076, 0.042, 0, -s * 0.55, -s * 0.4)
    oval(0x46291f, s * 0.224, 0.155, 0.01, 0.043, 0.052, 0.024, 0, -s * 0.55, -s * 0.4)
    oval(0x3c261c, s * 0.174, 0.047, -0.239, 0.041, 0.035, 0.025, 0, -s * 0.75, s * 0.09)
    oval(0x1c1816, s * 0.178, 0.047, -0.246, 0.031, 0.029, 0.021, 0, -s * 0.75)
    oval(0xffeed6, s * 0.181, 0.058, -0.265, 0.007, 0.007, 0.006)
    oval(coat(0x9c5f38, 0xc88e57, 0.077), s * 0.077, -0.097, -0.288, 0.107, 0.08, 0.078, -0.15, s * 0.22)
    for (const [x, y] of [
      [0.107, -0.08],
      [0.135, -0.097],
      [0.099, -0.114],
    ])
      oval(0x73462b, s * x, y, -0.36 + (x - 0.099) * 0.33, 0.005, 0.005, 0.005)
    oval(0xe7c387, s * 0.022, -0.165, -0.327, 0.021, 0.029, 0.011, -0.15)
  }
  oval(coat(0x211a19, 0x43302a, 0.04), 0, -0.034, -0.348, 0.078, 0.046, 0.042)
  for (const s of sides) oval(0x171414, s * 0.034, -0.034, -0.384, 0.015, 0.008, 0.005, 0, -s * 0.25)
}

function body(oval, surface) {
  oval(coat(0x5d301f, 0x995830, 0.4), 0, 0, 0, 0.295, 0.403, 0.302)
  oval(coat(0x8c5230, 0xc08b57, 0.3), 0, -0.015, -0.185, 0.228, 0.316, 0.144)
  for (const s of sides) oval(fur, s * 0.174, -0.174, 0.029, 0.153, 0.217, 0.224)
  // Slim folded Caltech-orange neckerchief with a woven edge.
  for (const [y, r, c] of [
    [0.247, 0.061, 0xbd440f],
    [0.281, 0.047, 0xe36420],
    [0.315, 0.015, 0xf3cf93],
  ]) {
    const ring = new T.TorusGeometry(0.218, r, 10, 36).scale(1, 1.077, 0.83)
    surface(ring, c, 0, y, -0.029, Math.PI / 2)
  }
}

function paddle(oval, surface) {
  // A flat, tapered paddle. Engrave the scale pattern directly on both
  // faces so it stays flush when the tail folds sideways on a bench.
  const g = new T.SphereGeometry(1, 80, 66)
  const p = g.attributes.position
  const groove = (x, z) => Math.pow(Math.abs(Math.cos((x + z) * 54) * Math.cos((x - z) * 54)), 3)
  for (let i = 0; i < p.count; i++) {
    const u = p.getY(i),
      z = u * 0.395
    const x = p.getX(i) * (0.166 + 0.04 * u - 0.034 * Math.cos(3.3 * u + 2))
    p.setXYZ(i, x, -p.getZ(i) * (0.052 - 0.013 * u + 0.004 * groove(x, z)), z)
  }
  g.computeVertexNormals()
  const leather = new T.Color(0x4e332b)
  surface(
    g,
    (c, x, y, z) => c.copy(leather).multiplyScalar(0.68 + 0.37 * groove(x, z) + 0.24 * (1 - z)),
    0,
    0,
    0,
  )
}

export function beaverParts() {
  const skull = sculpt(head),
    torso = sculpt(body),
    tail = sculpt(paddle)
  function piece(parent, name, geometry, x, y, z, pitch, scale = 1) {
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.position.set(x, y, z)
    mesh.rotation.x = pitch
    mesh.scale.setScalar(scale)
    parent.add(mesh)
    return mesh
  }
  return {
    standing(parent, fold) {
      piece(parent, 'beaver coat', torso, 0, 1.256, 0.087, -0.29)
      piece(parent, 'beaver head', skull, 0, 1.665, -0.061, -0.035)
      return piece(fold, 'beaver paddle', tail, 0, 1.035, 0.619, 0.26)
    },
    gliding(parent) {
      piece(parent, 'beaver coat', torso, 0, 0, 0, -1.14, 1.41)
      piece(parent, 'beaver head', skull, 0, 0.31, -0.436, 0.03, 1.41)
      return piece(parent, 'beaver paddle', tail, 0, -0.146, 0.839, 0.168, 1.41)
    },
  }
}
