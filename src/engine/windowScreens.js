import { Box3, Vector3 } from 'three'

// A conservative subset of the room's actual opaque geometry. Thin trim,
// glass, rounded furniture, moving objects and rotated faces cannot hide a
// pane. Library shelving and solid partitions are axis-aligned instances.
export function libraryScreens(assembly) {
  const screens = []
  for (const part of assembly.children) {
    if (
      !part.isInstancedMesh ||
      part.geometry.type !== 'BoxGeometry' ||
      part.material.transparent ||
      part.material.alphaTest ||
      !part.visible
    )
      continue
    const m = part.instanceMatrix.array
    for (let i = 0; i < part.count * 16; i += 16) {
      const y = m[i + 13],
        h = m[i + 5] / 2
      if (
        h < 0.68 ||
        y - h > 1.42 ||
        y + h < 1.55 ||
        Math.abs(m[i + 1]) + Math.abs(m[i + 4]) + Math.abs(m[i + 6]) + Math.abs(m[i + 9]) > 1e-5 ||
        Math.min(Math.abs(m[i]), Math.abs(m[i + 2])) > 1e-5
      )
        continue
      const x = m[i + 12],
        z = m[i + 14],
        w = Math.abs(m[i] + m[i + 8]) / 2,
        d = Math.abs(m[i + 2] + m[i + 10]) / 2
      if (Math.max(w, d) < 0.423 || Math.min(w, d) < 0.042) continue
      screens.push(
        new Box3(new Vector3(x - w, y - h, z - d), new Vector3(x + w, y + h, z + d)).expandByScalar(
          -0.012,
        ),
      )
    }
  }
  return screens
}

// Intersect the cone from the eye to ALL eight pane corners with the
// near face of one divider. Both extremes along the depth axis must
// fit, including at the ends of a shelf or just above it.
function covered(eye, near, a, b, axis, across, screen) {
  const min = screen.min,
    max = screen.max
  const origin = eye[axis]
  let t
  if (origin < min[axis] - near && min[axis] < a[axis]) t = min[axis] - origin
  else if (origin > max[axis] + near && max[axis] > b[axis]) t = max[axis] - origin
  else return false
  const r = t / (a[axis] - origin),
    s = t / (b[axis] - origin)
  const x = eye[across],
    l = a[across] - x,
    u = b[across] - x
  if (x + Math.min(l * r, l * s) <= min[across] || x + Math.max(u * r, u * s) >= max[across])
    return false
  const y = eye.y,
    low = a.y - y,
    high = b.y - y
  return y + Math.min(low * r, low * s) > min.y && y + Math.max(high * r, high * s) < max.y
}

// Reuse the answer on head turns and in a seated view. Re-test after
// any movement or change of the near-plane extent.
export function paneVisibility(spans, screens) {
  const eye = new Vector3(Infinity, 0, 0),
    visible = new Uint8Array(spans.length)
  let lastNear
  return (cam) => {
    const p = cam.projectionMatrix.elements
    const near = cam.near * Math.hypot(1, 1 / p[0], 1 / p[5]) + 0.036
    if (near === lastNear && eye.equals(cam.position)) return visible
    eye.copy(cam.position)
    lastNear = near
    visible.fill(1)
    for (let i = 0; i < spans.length; i++) {
      const { min, max } = spans[i]
      for (const screen of screens) {
        if (
          covered(eye, near, min, max, 'x', 'z', screen) ||
          covered(eye, near, min, max, 'z', 'x', screen)
        ) {
          visible[i] = 0
          break
        }
      }
    }
    return visible
  }
}
