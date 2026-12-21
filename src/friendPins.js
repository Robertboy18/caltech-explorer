import { atlasLabels, clusters, mapPoint, placed } from './mapPins'

// Friends are students met on this device. Their pins follow the same
// rules as teammates: in place when in view, on the minimap rim with a
// bearing when farther away. Anyone off campus for the night is left out.
export function friendPoints(ids, where, view, name, reach) {
  const points = []
  for (const id of ids) {
    const at = where(id)
    const point = at && mapPoint(at, view)
    if (point) points.push({ id, name: name(id), angle: point.angle, x: 0.5 + point.x, z: 0.5 + point.z })
  }
  return clusters(points, reach, reach)
}

function paint(root, pins, named) {
  while (root.childElementCount > pins.length) root.lastChild.remove()
  pins.forEach(({ x, z, angle, names }, i) => {
    let node = root.children[i]
    if (!node) {
      node = document.createElement('span')
      node.className = 'friend-pin'
      node.append(document.createElement('i'), document.createElement('span'))
      if (named) node.lastChild.className = 'person-chip'
      root.append(node)
    }
    const extra = names.length - 1
    const caption = named ? names[0] + (extra ? ' +' + extra : '') : extra ? String(names.length) : ''
    if (node.lastChild.textContent !== caption) node.lastChild.textContent = caption
    const label = 'Friend: ' + names.join(', ')
    if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label)
    node.style.left = x * 100 + '%'
    node.style.top = z * 100 + '%'
    node.classList.toggle('directional', angle != null)
    node.classList.toggle('to-left', named && x > 0.5)
    node.firstChild.style.transform = angle == null ? '' : 'rotate(' + angle + 'rad)'
  })
}

// Plain elements over the map canvases, like the teammate pins. A friend
// walking past never redraws the cached campus raster.
export function friendPins(ids, where, name) {
  const layers = {},
    names = new Map(),
    widths = {}
  function called(id) {
    if (!names.has(id)) names.set(id, name(id))
    return names.get(id)
  }
  // Measuring forces a layout. The minimap redraws many times a second,
  // so reuse its width for a moment, as the teammate pins do.
  function width(kind, canvas, now) {
    const cached = widths[kind]
    if (cached?.canvas === canvas && now < cached.until) return cached.width
    widths[kind] = { canvas, width: canvas.clientWidth, until: now + (kind === 'mini' ? 200 : 0) }
    return widths[kind].width
  }
  function draw(kind, canvas, view, visible, now = performance.now()) {
    const parent = canvas.parentElement
    let root = layers[kind]
    const list = visible ? ids() : []
    // A hidden map measures zero wide. Leave its pins until it returns.
    const span = list.size ? width(kind, canvas, now) : 0
    if (!list.size) {
      root?.remove()
      layers[kind] = undefined
      return
    }
    if (!span) return
    if (root?.parentElement !== parent) {
      root?.remove()
      root = layers[kind] = document.createElement('span')
      root.className = 'friend-layer friend-' + kind
      // Teammates stay on top where both share a spot.
      parent.insertBefore(root, parent.querySelector('.team-layer'))
    }
    paint(root, friendPoints(list, where, view, called, (kind === 'mini' ? 9 : 17) / span), kind === 'atlas')
    // Name tags go above or below their pins, around teammates already there.
    if (kind === 'atlas') atlasLabels(root, span, placed(parent.querySelector('.team-atlas')))
  }
  return {
    mini: (canvas, view, visible, now) => draw('mini', canvas, view, visible, now),
    map: (canvas, x, z, r, visible) => draw('atlas', canvas, { x, z, r }, visible),
  }
}
