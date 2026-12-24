import * as T from 'three'
import { fur, paw } from './beaver'

// Distance along the leg (hip 0, knee 1, ankle 2) and radius relative
// to the thigh. The rounded ends tuck into the coat and the paw.
const profile = [
  [-0.20, 0], [-0.18, .51], [-0.12, .83], [-.04, .98],
  [.12, 1.04], [.3, 1.055], [.52, 1], [.7, .92],
  [.82, .87], [.91, .855], [1, .85], [1.09, .84], [1.18, .83],
  [1.32, .84], [1.48, .81], [1.64, .74], [1.8, .65],
  [1.94, .59], [2, .51], [2.05, .32], [2.08, 0],
]
const sides = 24
const circle = Array.from({ length: sides }, (_, i) => {
  const a = i * 2 * Math.PI / sides
  return [Math.cos(a), Math.sin(a)]
})
const material = new T.MeshLambertMaterial({ vertexColors: true })

// BufferGeometry.computeVertexNormals for an indexed mesh, without the boxed
// numbers that Three's shared routine allocates on every posed frame.
function vertexNormals(position, index, normal) {
  normal.fill(0)
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2]
    const ux = position[c] - position[b], uy = position[c + 1] - position[b + 1], uz = position[c + 2] - position[b + 2]
    const vx = position[a] - position[b], vy = position[a + 1] - position[b + 1], vz = position[a + 2] - position[b + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
    normal[a] += x; normal[a + 1] += y; normal[a + 2] += z
    normal[b] += x; normal[b + 1] += y; normal[b + 2] += z
    normal[c] += x; normal[c + 1] += y; normal[c + 2] += z
  }
  for (let i = 0; i < normal.length; i += 3) {
    const x = normal[i], y = normal[i + 1], z = normal[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    normal[i] = x * scale; normal[i + 1] = y * scale; normal[i + 2] = z * scale
  }
}

export function beaverLeg(hip) {
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(profile.length * sides * 3), 3)
  positions.setUsage(T.DynamicDrawUsage)
  const indices = [], colors = []
  const ankle = new T.Color(paw), coat = new T.Color(0x653622)
  for (const [i, [t]] of profile.entries()) {
    const shade = new T.Color(fur)
      .lerp(coat, 1 - T.MathUtils.smoothstep(t, 0, .72))
      .lerp(ankle, .87 * T.MathUtils.smoothstep(t, .8, 2))
    for (let j = 0; j < sides; j++) {
      colors.push(shade.r, shade.g, shade.b)
      if (!i) continue
      const a = i * sides + j, b = i * sides + (j + 1) % sides
      indices.push(a - sides, b - sides, a, b - sides, b, a)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  const normals = new T.BufferAttribute(new Float32Array(positions.array.length), 3)
  normals.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('normal', normals)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'beaver leg'
  const start = new T.Vector3(...hip), upper = new T.Vector3(), lower = new T.Vector3()
  const center = new T.Vector3(), tangent = new T.Vector3()
  const lastKnee = new T.Vector3(), lastFoot = new T.Vector3()
  let lastWidth
  function pose(knee, foot, width) {
    if (width === lastWidth && lastKnee.equals(center.fromArray(knee)) &&
        lastFoot.equals(tangent.fromArray(foot))) return
    lastWidth = width
    upper.subVectors(lastKnee.fromArray(knee), start)
    lower.subVectors(lastFoot.fromArray(foot), lastKnee)
    // Round the bend with a quadratic arc tangent to both limbs. Shared
    // vertices give the knee continuous lighting even while pedaling.
    const bend = .36
    const at = positions.array
    for (let i = 0; i < profile.length; i++) {
      const t = profile[i][0], radius = profile[i][1]
      const u = T.MathUtils.clamp((t - 1 + bend) / (2 * bend), 0, 1)
      const offset = t > 1 + bend ? t - 1 : bend * u * u
      center.copy(start).addScaledVector(upper, t - offset).addScaledVector(lower, offset)
      tangent.lerpVectors(upper, lower, u)
      const length = Math.hypot(tangent.y, tangent.z) || 1
      const r = radius * width
      for (let j = 0; j < sides; j++) {
        const x = circle[j][0], z = circle[j][1], k = 3 * (i * sides + j)
        at[k] = center.x + r * x
        at[k + 1] = center.y + r * z * tangent.z / length
        at[k + 2] = center.z - r * z * tangent.y / length
      }
    }
    positions.needsUpdate = true
    vertexNormals(at, geometry.index.array, normals.array)
    normals.needsUpdate = true
    geometry.computeBoundingSphere()
  }
  return { mesh, pose }
}
