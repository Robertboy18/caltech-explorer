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

// Measure both layers together after the directory has placed its buttons.
// Repeat when a live teammate moves, without repainting the map canvas.
export function atlasLabels(atlas) {
  const pins = [...atlas.querySelectorAll('.team-pin'), ...atlas.querySelectorAll('.friend-pin')]
  if (!pins.length) return
  const frame = atlas.getBoundingClientRect()
  const span = atlas.clientWidth
  if (!span) return
  const places = Array.from(atlas.querySelectorAll('#pins button, #scale, #north, #zoom'), (el) => {
    const box = el.getBoundingClientRect()
    return {
      left: box.left - frame.left,
      right: box.right - frame.left,
      y: (box.top + box.bottom) / 2 - frame.top,
      clearance: box.height / 2 + 16,
    }
  })
  const labels = pins.map((pin) => ({
    x: (parseFloat(pin.style.left) * span) / 100,
    y: (parseFloat(pin.style.top) * span) / 100,
    width: pin.lastChild.offsetWidth,
  }))
  const positions = atlasPositions(labels, span, places)
  pins.forEach((pin, i) => {
    const tag = pin.lastChild
    const point = positions[i]
    tag.style.visibility = point ? '' : 'hidden'
    if (!point) return
    tag.style.top = 'calc(50% + ' + point.dy + 'px)'
    tag.style.left = 'calc(50% + ' + point.dx + 'px)'
  })
}

// Try both sides and the centre before moving a caption further from its
// anchor. Prioritize teammates, whose tags double as teleport controls.
export function atlasPositions(labels, span, places = []) {
  const taken = places.concat(
    labels.map(({ x, y }) => ({ left: x - 9, right: x + 9, y, clearance: 25 })),
  )
  return labels.map(({ x, y, width }) => {
    let best
    for (const dx of [0, -width / 2, -width]) {
      const left = x + dx
      const right = left + width
      if (left < 2 || right > span - 2) continue
      const avoid = taken.filter((r) => r.left < right + 4 && r.right > left - 4)
      for (const r of avoid) {
        for (const cy of [r.y - r.clearance, r.y + r.clearance]) {
          const dy = cy - y
          if (cy < 15 || cy > span - 15 || (best && Math.abs(dy) >= Math.abs(best.dy))) continue
          if (avoid.every((box) => Math.abs(cy - box.y) >= box.clearance - 0.01))
            best = { dx, dy }
        }
      }
    }
    // A label far from its dot can look like another person's. Prefer
    // the gap beside the dot, or keep just the dot until the user zooms.
    if (!best || Math.abs(best.dy) > 40) {
      for (const dx of [15, -width - 15]) {
        const left = x + dx
        const right = left + width
        if (left < 2 || right > span - 2 || y < 15 || y > span - 15) continue
        if (taken.every((r) => r.left >= right + 4 || r.right <= left - 4 || Math.abs(y - r.y) >= r.clearance)) {
          best = { dx, dy: 0 }
          break
        }
      }
    }
    if (best && Math.abs(best.dy) > 56) return
    if (best) {
      const left = x + best.dx
      taken.push({ left, right: left + width, y: y + best.dy, clearance: 32 })
    }
    return best
  })
}
