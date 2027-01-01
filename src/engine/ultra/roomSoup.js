import { Color, Matrix3, Matrix4, SRGBColorSpace, Vector3 } from 'three'
import { stains } from './finishes'

// Lamps and skylight openings are drawn unlit: what they show is what they
// give off. Nothing in a room reflects more than fresh white paint.
const glowing = new Map([['light', 1], ['skylight', 2]])
// Slats washed by hidden strips: painted wood that also gives a little light.
const washed = 3
const brightest = 0.85
const white = [1, 1, 1]

// The mean colour of a painted finish, in linear light. One pixel would take
// whatever spot lands in the middle, so the map is read on a grid.
const sample = 64
function averageColor(texture) {
  const image = texture.image
  if (!image?.width || image.data || typeof document === 'undefined') return white
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = sample
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0, sample, sample)
  const { data } = context.getImageData(0, 0, sample, sample)
  const pixel = new Color(), sum = [0, 0, 0]
  for (let i = 0; i < data.length; i += 4) {
    pixel.setRGB(data[i] / 255, data[i + 1] / 255, data[i + 2] / 255, SRGBColorSpace)
    sum[0] += pixel.r
    sum[1] += pixel.g
    sum[2] += pixel.b
  }
  return sum.map((total) => total / (data.length / 4))
}

const solid = (mesh) =>
  mesh.isMesh && !mesh.isReflector && !Array.isArray(mesh.material) &&
  !(mesh.material.transparent && mesh.material.opacity < 0.5)

// A glowing surface tinted toward blue shows the sky; a warm one is a lamp.
export const showsSky = (name, color) => name === 'skylight' || (name === 'light' && color.b > color.r)

const vertexCount = (geometry) => geometry.index?.count ?? geometry.attributes.position.count

// Every opaque surface of a room as plain world-space triangles, with the
// colour it reflects and the light it gives off. The light bake reads this.
export function roomSoup(roots, { mapColor = averageColor } = {}) {
  const meshes = []
  for (const root of [roots].flat()) {
    root.updateMatrixWorld(true)
    root.traverseVisible((object) => { if (solid(object)) meshes.push(object) })
  }
  const count = meshes.reduce((sum, m) => sum + vertexCount(m.geometry) * (m.isInstancedMesh ? m.count : 1), 0)
  const positions = new Float32Array(count * 3), normals = new Float32Array(count * 3)
  const albedo = new Float32Array(count * 3), emissive = new Float32Array(count * 3)
  const kind = new Float32Array(count)
  const maps = new Map()
  const world = new Matrix4(), turn = new Matrix3()
  const point = new Vector3(), base = new Color(), tint = new Color()
  let at = 0
  for (const mesh of meshes) {
    const { geometry, material } = mesh
    const { position, normal, color } = geometry.attributes
    const painted = material.vertexColors && color
    const map = material.map
    if (map && !maps.has(map)) maps.set(map, mapColor(map))
    const finish = map ? maps.get(map) : white
    const glow = glowing.get(material.name) ?? 0
    const stain = stains[material.name]?.toArray() ?? white
    for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
      world.copy(mesh.matrixWorld)
      base.copy(material.color)
      if (mesh.isInstancedMesh) {
        const local = new Matrix4()
        mesh.getMatrixAt(i, local)
        world.multiply(local)
        if (mesh.instanceColor) {
          mesh.getColorAt(i, tint)
          base.multiply(tint)
        }
      }
      turn.getNormalMatrix(world)
      for (let v = 0; v < vertexCount(geometry); v++, at += 3) {
        const index = geometry.index ? geometry.index.getX(v) : v
        point.fromBufferAttribute(position, index).applyMatrix4(world).toArray(positions, at)
        if (normal) point.fromBufferAttribute(normal, index).applyMatrix3(turn).normalize().toArray(normals, at)
        kind[at / 3] = material.name === 'cove' ? washed : showsSky(material.name, base) ? 2 : glow
        const shade = [base.r, base.g, base.b]
        for (let c = 0; c < 3; c++) {
          shade[c] *= finish[c] * stain[c] * (painted ? color.getComponent(index, c) : 1)
          if (glow) emissive[at + c] = shade[c]
          else albedo[at + c] = Math.min(brightest, shade[c])
        }
      }
    }
  }
  return { count, positions, normals, albedo, emissive, kind }
}
