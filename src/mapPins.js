// Shared by teammates and friends, so both kinds of pin sit on the maps
// by the same rules.

// Room coordinates are local to a single floor. Only the full campus map
// may translate another room to a building pin.
export function mapPoint(pose, view, pin) {
  const within = view.room || ''
  if (within && within !== pose.room) return
  const point = !within && pose.room ? pin(pose.room) : pose
  if (!point) return
  const x = (point.x - view.x) / (2 * view.r)
  const z = (point.z - view.z) / (2 * view.r)
  const r = Math.hypot(x, z)
  if (view.mini && r > 0.5)
    return { x: (0.5 * x) / r, z: (0.5 * z) / r, angle: Math.atan2(x, -z), label: point.label }
  if (Math.max(Math.abs(x), Math.abs(z)) <= 0.5) return { x, z, label: point.label }
}

export function clusters(list, width, height) {
  const result = []
  for (const item of list) {
    const group = result.find(
      (p) =>
        (p.angle == null) === (item.angle == null) &&
        Math.abs(p.x - item.x) < width &&
        Math.abs(p.z - item.z) < height,
    )
    if (group) {
      group.ids.push(item.id)
      group.names.push(item.name)
      group.colors.push(item.color)
      if (item.label && !group.labels.includes(item.label)) group.labels.push(item.label)
    } else
      result.push({
        ...item,
        ids: [item.id],
        names: [item.name],
        colors: [item.color],
        labels: item.label ? [item.label] : [],
      })
  }
  return result
}

// A crowded atlas may need two or more rows of captions. Move only
// the captions, never the geographic anchor or its hit position.
export function atlasLabels(root, span, others) {
  const labels = Array.from(root.children, (pin) => ({
    node: pin.lastChild,
    x: (parseFloat(pin.style.left) * span) / 100,
    y: (parseFloat(pin.style.top) * span) / 100,
    width: pin.lastChild.offsetWidth,
  }))
  const offsets = atlasOffsets(labels, span, others)
  labels.forEach(({ node }, i) => {
    const offset = offsets[i]
    node.style.visibility = offset == null ? 'hidden' : ''
    if (offset != null) node.style.top = 'calc(50% + ' + offset + 'px)'
  })
}

// `others` holds pins and captions an earlier layer has already placed.
export function atlasOffsets(labels, span, others = []) {
  const taken = others.concat(
    labels.map(({ x, y }) => ({ left: x - 9, right: x + 9, y, clearance: 25 })),
  )
  return labels.map(({ x, y, width }) => {
    const left = x > span / 2 ? x - width : x
    const right = left + width
    const avoid = taken.filter((r) => r.left < right + 3 && r.right > left - 3)
    const positions = avoid.flatMap((r) => [r.y - y - r.clearance, r.y - y + r.clearance])
    const offset = positions
      .sort((a, b) => Math.abs(a) - Math.abs(b))
      .find(
        (d) =>
          y + d >= 15 &&
          y + d <= span - 15 &&
          avoid.every((r) => Math.abs(y + d - r.y) >= r.clearance - 0.01),
      )
    if (offset != null) taken.push({ left, right, y: y + offset, clearance: 32 })
    return offset
  })
}

// The pins and visible captions of a painted layer, for a later layer
// to keep clear of.
export function placed(root) {
  if (!root) return []
  const frame = root.getBoundingClientRect()
  return Array.from(root.children).flatMap((pin) => {
    const dot = pin.getBoundingClientRect()
    const x = (dot.left + dot.right) / 2 - frame.left
    const y = (dot.top + dot.bottom) / 2 - frame.top
    const anchor = { left: x - 9, right: x + 9, y, clearance: 25 }
    if (pin.lastChild.style.visibility === 'hidden') return [anchor]
    const box = pin.lastChild.getBoundingClientRect()
    return [
      anchor,
      {
        left: box.left - frame.left,
        right: box.right - frame.left,
        y: (box.top + box.bottom) / 2 - frame.top,
        clearance: 32,
      },
    ]
  })
}
