import { Box3 } from 'three'

// Districts and fittings contain long runs of adjacent triangles. Trim both
// ends of the draw, keeping the original index on the GPU even on a turn.
// Never rewrite shared indices or change the order of coplanar surfaces.
const stride = 3 * 256

export function faceRuns(g) {
  return g.attributes.finish ? indexedRuns(g) : undefined
}

export function indexedRuns(g, nearStart = 0, farEnd = 0) {
  const index = g.index?.array
  if (!index || index.length < 4 * stride) return
  const p = g.attributes.position.array
  function bounds(start, stop) {
    const box = new Box3()
    const { min, max } = box
    for (let i = start; i < stop; i++) {
      const k = index[i] * 3
      min.x = Math.min(min.x, p[k])
      min.y = Math.min(min.y, p[k + 1])
      min.z = Math.min(min.z, p[k + 2])
      max.x = Math.max(max.x, p[k])
      max.y = Math.max(max.y, p[k + 1])
      max.z = Math.max(max.z, p[k + 2])
    }
    return box
  }
  const runs = []
  for (let start = 0; start < index.length; start += stride)
    runs.push(bounds(start, Math.min(start + stride, index.length)))

  // A coarse fan at the south edge can share a run with the first fine
  // patch at the north edge. Give each level its own partial end box.
  const head = nearStart % stride && bounds(nearStart,
    Math.min(Math.ceil(nearStart / stride) * stride, index.length))
  const tail = farEnd % stride && bounds(Math.floor(farEnd / stride) * stride, farEnd)
  return function clip(view, start, count) {
    if (!view) {
      g.setDrawRange(start, count)
      return true
    }
    const end = Math.min(index.length, start + count)
    let first = Math.floor(start / stride),
      last = Math.ceil(end / stride) - 1
    if (head && start === nearStart && !view.intersectsBox(head)) first++
    if (tail && end === farEnd && !view.intersectsBox(tail)) last--
    while (first <= last && !view.intersectsBox(runs[first])) first++
    if (first > last) return false
    while (last > first && !view.intersectsBox(runs[last])) last--
    const lo = Math.max(first * stride, start)
    g.setDrawRange(lo, Math.min((last + 1) * stride, end) - lo)
    return true
  }
}
