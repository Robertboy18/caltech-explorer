// Limit the outdoor visibility search to the portion seen through the glass.
// Keep the full lens for rendering, shadow maps and the depth composite.
import { Box3, Frustum, Matrix4 } from 'three'
import { paneVisibility } from './windowScreens'

export function windowClip(panes, screens) {
  const matrix = new Matrix4(),
    view = new Frustum(),
    projected = new Box3(),
    bounds = new Box3()
  // Split broad walls once. A corner behind the eye can otherwise make
  // even a small, distant sliver of a window demand the full frustum.
  const spans = []
  for (const box of panes) {
    const axis = box.max.x - box.min.x > box.max.z - box.min.z ? 'x' : 'z'
    const size = box.max[axis] - box.min[axis]
    const count = Math.max(1, Math.ceil(size / (screens ? 0.79 : 2)))
    for (let i = 0; i < count; i++) {
      const piece = box.clone()
      piece.min[axis] = box.min[axis] + (size * i) / count
      piece.max[axis] = box.min[axis] + (size * (i + 1)) / count
      if (screens) {
        const low = piece.min.y,
          step = (piece.max.y - low) / 3
        for (let k = 0; k < 3; k++) {
          const tile = piece.clone()
          tile.min.y = low + k * step
          tile.max.y = low + (k + 1) * step
          spans.push(tile)
        }
      } else spans.push(piece)
    }
  }
  const visibility = screens && paneVisibility(spans, screens)
  let crop
  function measure(cam) {
    cam.updateMatrixWorld()
    matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    view.setFromProjectionMatrix(matrix)
    bounds.makeEmpty()
    crop = false
    const mask = visibility && !cam.view?.enabled && visibility(cam)
    for (let i = 0; i < spans.length; i++) {
      if (mask && !mask[i]) continue
      const box = spans[i]
      if (!view.intersectsBox(box)) continue
      // A projected box straddling the near plane is unbounded.
      if (box.intersectsPlane(view.planes[5])) return true
      bounds.union(projected.copy(box).applyMatrix4(matrix))
    }
    // At a grazing angle the original broad wall can still intersect
    // the frustum even when all spans miss. Keep that backdrop so glass
    // reflections and the edges of the room don't change on a turn.
    if (bounds.isEmpty()) return !mask && panes.some((box) => view.intersectsBox(box))
    // Pad the glazing for trim, silhouettes and pixel rounding.
    bounds.expandByScalar(0.055)
    const { min, max } = bounds
    min.x = Math.max(-1, min.x)
    min.y = Math.max(-1, min.y)
    max.x = Math.min(1, max.x)
    max.y = Math.min(1, max.y)
    const w = max.x - min.x,
      h = max.y - min.y
    crop = w > 0 && h > 0 && w * h < 3.8
    return true
  }
  function restrict(cam, cull) {
    if (!crop || cam.view?.enabled) return cull()
    const { min, max } = bounds
    // setViewOffset uses a top-left origin and sets aspect from the
    // first two arguments. Use the same aspect as the uncropped pass.
    const a = cam.aspect
    cam.setViewOffset(2 * a, 2, (1 + min.x) * a, 1 - max.y, (max.x - min.x) * a, max.y - min.y)
    try {
      return cull()
    } finally {
      cam.clearViewOffset()
    }
  }
  return { measure, restrict }
}
