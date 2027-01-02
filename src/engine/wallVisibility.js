import { Box3, DoubleSide, Plane, Vector3 } from 'three'

// Use the actual triangles present at BOTH detail levels. A footprint can
// span an arcade, an open door or a courtyard. None of those blocks sight.
export function solidWalls(g) {
  const p = g.attributes.position.array,
    index = g.index?.array
  const walls = []
  const same = (a, b) => p[a] === p[b] && p[a + 1] === p[b + 1] && p[a + 2] === p[b + 2]
  const vertical = (a, b) => p[a] === p[b] && p[a + 2] === p[b + 2]
  // Batch.quad emits ABC ACD. A box side emits ABD BCD. In both
  // cases we require the full diagonal and the opposite fourth corner.
  for (let i = 0; i + 5 < (index?.length ?? p.length / 3); i += 3) {
    const a = 3 * (index ? index[i] : i)
    const b = 3 * (index ? index[i + 1] : i + 1)
    const c = 3 * (index ? index[i + 2] : i + 2)
    const otherY = p[a + 1] === p[b + 1] ? p[c + 1] : p[b + 1]
    const height = Math.abs(p[a + 1] - otherY)
    if (height < 2.5) continue
    const dx = p[c] - p[a],
      dz = p[c + 2] - p[a + 2]
    if (dx * dx + dz * dz < 16) continue
    const d = 3 * (index ? index[i + 3] : i + 3)
    const e = 3 * (index ? index[i + 4] : i + 4)
    const f = 3 * (index ? index[i + 5] : i + 5)
    const quad =
      p[a + 1] === p[b + 1] &&
      vertical(b, c) &&
      same(a, d) &&
      same(c, e) &&
      vertical(a, f) &&
      p[f + 1] === p[c + 1]
    const box =
      vertical(a, b) &&
      p[a + 1] === p[c + 1] &&
      same(b, d) &&
      same(c, f) &&
      vertical(c, e) &&
      p[e + 1] === p[b + 1]
    if (!quad && !box) continue
    const low = Math.min(p[a + 1], otherY)
    const left = new Vector3(p[a], low, p[a + 2])
    const right = new Vector3(p[c], low + height, p[c + 2])
    const bounds = new Box3().expandByPoint(left).expandByPoint(right)
    walls.push({ left, right, bounds, area: height * Math.sqrt(dx * dx + dz * dz) })
    i += 3
  }
  return walls
}

// Five inward-facing planes bound the volume hidden by a wall. Test the
// least favourable corner of a box against each, with room for rounding
// and rasterization at the silhouette. Rebuild the planes whenever the eye moves.
function cone() {
  const planes = Array.from({ length: 5 }, () => new Plane())
  const b = new Vector3(),
    d = new Vector3(),
    center = new Vector3()
  function set(eye, { left: a, right: c }) {
    b.copy(c).setY(a.y)
    d.copy(a).setY(c.y)
    center.lerpVectors(a, c, 0.5)
    planes[0].setFromCoplanarPoints(a, b, c)
    if (planes[0].distanceToPoint(eye) > 0) planes[0].negate()
    if (planes[0].distanceToPoint(eye) > -0.5) return false
    planes[1].setFromCoplanarPoints(eye, a, b)
    planes[2].setFromCoplanarPoints(eye, b, c)
    planes[3].setFromCoplanarPoints(eye, c, d)
    planes[4].setFromCoplanarPoints(eye, d, a)
    for (let i = 1; i < 5; i++) {
      if (planes[i].distanceToPoint(center) < 0) planes[i].negate()
    }
    return true
  }
  function contains({ min, max }, margin) {
    for (let i = 0; i < 5; i++) {
      const { normal: n, constant } = planes[i]
      const x = n.x < 0 ? max.x : min.x
      const y = n.y < 0 ? max.y : min.y
      const z = n.z < 0 ? max.z : min.z
      if (n.x * x + n.y * y + n.z * z + constant <= margin) return false
    }
    return true
  }
  return { set, contains }
}

export function wallVisibility(districts) {
  // Named shells can be hidden while looking through an interior window.
  const sources = districts.filter((m) => m.userData.walls?.length && !m.name)
  const cones = Array.from({ length: 5 }, cone)
  const candidates = []
  let count = 0
  function hidden(box, margin = 0.12) {
    for (let i = 0; i < count; i++) if (cones[i].contains(box, margin)) return true
    return false
  }
  function update(cam, frustum) {
    count = 0
    if (!cam.isPerspectiveCamera) return
    const eye = cam.position
    candidates.length = 0
    for (const mesh of sources) {
      if (
        !mesh.userData.districtInRange ||
        !mesh.layers.test(cam.layers) ||
        mesh.material?.side !== DoubleSide ||
        mesh.material.transparent ||
        mesh.material.alphaTest > 0 ||
        !mesh.material.visible ||
        !mesh.material.depthWrite ||
        !frustum.intersectsBox(mesh.geometry.boundingBox)
      )
        continue
      const block = mesh.geometry.boundingBox
      if (block.distanceToPoint(eye) > 115 || eye.y > block.max.y + 12) continue
      for (const wall of mesh.userData.walls) {
        const dist = wall.bounds.distanceToPoint(eye)
        if (dist > 115 || wall.area < 0.018 * dist * dist || !frustum.intersectsBox(wall.bounds))
          continue
        // Never rely on a wall which the near plane cuts away.
        if (
          frustum.planes[5].distanceToPoint(wall.left) <= 0.05 ||
          frustum.planes[5].distanceToPoint(wall.right) <= 0.05 ||
          wall.bounds.intersectsPlane(frustum.planes[5])
        )
          continue
        wall.score = wall.area / (1 + dist * dist)
        candidates.push(wall)
      }
    }
    candidates.sort((a, b) => b.score - a.score)
    for (const wall of candidates) {
      if (hidden(wall.bounds) || !cones[count].set(eye, wall)) continue
      if (++count === cones.length) break
    }
  }
  return { update, hidden }
}
