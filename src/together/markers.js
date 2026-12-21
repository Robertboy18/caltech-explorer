import { colors, nicknames } from './protocol'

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
  if (view.mini && r > 0.42)
    return { x: (0.42 * x) / r, z: (0.42 * z) / r, angle: Math.atan2(x, -z), label: point.label }
  if (Math.max(Math.abs(x), Math.abs(z)) <= 0.5) return { x, z, label: point.label }
}

export function participants(state, id) {
  const list = []
  if (!state) return list
  for (const player of state.players) {
    if (player.id === id || player.away || !player.pose) continue
    const cart = state.carts.find((c) => c.driver === player.id || c.passenger === player.id)
    const pose = cart ? { ...player.pose, room: '', x: cart.x, z: cart.z } : player.pose
    list.push({
      id: player.id,
      name: nicknames[player.slot],
      color: colors[player.look],
      pose,
      // Only the driver's own moves are excluded from the room's broadcast.
      // Passengers keep receiving the driver position in an open map.
      localDriver: cart?.driver === id,
      coRider: cart?.driver === id || cart?.passenger === id,
    })
  }
  return list
}

export function bearing(dx, dz, yaw) {
  const angle = Math.atan2(dx, -dz) - yaw
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

export function clusters(list, width, height) {
  const result = []
  for (const item of list) {
    const group = result.find(
      (p) => Math.abs(p.x - item.x) < width && Math.abs(p.z - item.z) < height,
    )
    if (group) {
      group.names.push(item.name)
      if (item.label && !group.labels.includes(item.label)) group.labels.push(item.label)
    } else result.push({ ...item, names: [item.name], labels: item.label ? [item.label] : [] })
  }
  return result
}

// All overlays are outside the WebGL scene. A moving marker never has to
// repaint the atlas, re-run route planning or instantiate a distant avatar.
function layer(parent, kind) {
  const root = document.createElement('span')
  root.className = 'team-layer team-' + kind
  parent.append(root)
  return root
}
function paint(root, points, kind) {
  while (root.childElementCount > points.length) root.lastChild.remove()
  points.forEach(({ x, z, angle, color, names, labels, metres }, i) => {
    let node = root.children[i]
    if (!node) {
      node = document.createElement('span')
      node.className = 'team-pin'
      node.append(document.createElement('i'), document.createElement('span'))
      root.append(node)
    }
    const extra = names.length - 1
    const text =
      names[0] + (extra ? ' +' + extra : '') + (metres != null ? ' · ' + metres + ' m' : '')
    const where = labels.join(' / ')
    const caption =
      kind === 'mini'
        ? extra
          ? String(names.length)
          : ''
        : text + (where ? (kind === 'edge' ? '\n' : ' · ') + where : '')
    if (node.lastChild.textContent !== caption) node.lastChild.textContent = caption
    const label = [names.join(', '), where, metres != null ? metres + ' m' : '']
      .filter(Boolean)
      .join(' · ')
    if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label)
    node.style.setProperty('--visitor', color)
    node.style.left = x * 100 + '%'
    node.style.top = z * 100 + '%'
    node.classList.toggle('directional', angle != null)
    node.firstChild.style.transform = angle == null ? '' : 'rotate(' + angle + 'rad)'
    if (kind === 'atlas') {
      node.classList.toggle('to-left', x > 0.5)
      node.classList.toggle('below', z < 0.14)
    }
  })
}

// Slide a bearing vertically past controls without changing its arrow.
// Test the free intervals on either side of each control, closest first.
export function clearControls(x, z, height, controls) {
  const avoid = controls.filter((r) => x > r.left - 67 && x < r.right + 67)
  const candidates = [z, ...avoid.flatMap((r) => [r.top - 26, r.bottom + 26])]
  return (
    candidates
      .sort((a, b) => Math.abs(a - z) - Math.abs(b - z))
      .find(
        (y) =>
          y >= 24 && y <= height - 24 && avoid.every((r) => y <= r.top - 26 || y >= r.bottom + 26),
      ) ?? z
  )
}

export function markers({ rooms, cam, p }, labeled) {
  let atlas,
    mini,
    hud,
    view,
    players = [],
    queued,
    next = 0,
    nextLayout = 0,
    layout = '',
    controls = []
  function drawMap(root, viewport, kind) {
    const points = []
    for (const person of players) {
      const position = person.localDriver ? { room: '', x: p.x, z: p.z } : person.pose
      const point = mapPoint(position, viewport, rooms.mapPin)
      if (point) points.push({ ...person, ...point, x: 0.5 + point.x, z: 0.5 + point.z })
    }
    const span = Math.max(1, root.clientWidth)
    paint(
      root,
      clusters(points, (kind === 'mini' ? 12 : 86) / span, (kind === 'mini' ? 12 : 29) / span),
      kind,
    )
  }
  function closeMap() {
    atlas?.remove()
    atlas = view = undefined
  }
  function refresh() {
    // A queued movement frame can run after dialog.close() but before its
    // close event. Remove the pins before dropping the layer reference.
    if (!view?.canvas.isConnected || !view.canvas.closest('dialog[open]')) return closeMap()
    if (!players.length) return
    if (atlas?.parentElement !== view.canvas.parentElement) {
      atlas?.remove()
      atlas = layer(view.canvas.parentElement, 'atlas')
    }
    drawMap(atlas, view, 'atlas')
  }
  function clear() {
    cancelAnimationFrame(queued)
    queued = undefined
    atlas?.remove()
    mini?.remove()
    hud?.remove()
    atlas = mini = hud = undefined
    // Preserve the viewport during a temporary connection drop.
    if (!view?.canvas.isConnected) view = undefined
    players = []
    next = 0
  }
  return {
    clear,
    sync(state, id) {
      players = participants(state, id)
      if (!players.length) return clear()
      // The simulation clock is paused behind a modal. Movement packets
      // still update the open map independently of the normal render loop.
      if (view && !queued)
        queued = requestAnimationFrame(() => {
          queued = undefined
          refresh()
        })
    },
    map(canvas, x, z, r, indoor) {
      if (view?.canvas !== canvas) {
        canvas.closest('dialog')?.addEventListener(
          'close',
          () => {
            if (view?.canvas === canvas && !canvas.closest('dialog[open]')) closeMap()
          },
          { once: true },
        )
      }
      view = { canvas, x, z, r, room: indoor ? rooms.reportPose()?.room : undefined }
      refresh()
    },
    tick(now, me) {
      if (!me || !players.length || now < next) return
      next = now + 50
      const width = innerWidth,
        height = innerHeight
      const dimensions = width + '/' + height + '/' + me.room
      if (dimensions !== layout || now >= nextLayout) {
        layout = dimensions
        nextLayout = now + 200
        controls = Array.from(
          document.querySelectorAll(
            '#mini, #stick, #interact, #talk, #lift, #directions, #actions, #tools, #compass, #modes, #roomInfo, #exitGym',
          ),
          (el) => el.getBoundingClientRect(),
        ).filter((r) => r.width && r.height)
      }
      hud ??= layer(document.querySelector('#hud'), 'edge')
      mini ??= layer(document.querySelector('#mini'), 'mini')
      if (!me.room) drawMap(mini, { x: p.x, z: p.z, r: 128, mini: true }, 'mini')
      const camera = rooms.location()?.current.cam ?? cam
      camera.updateMatrixWorld()
      const m = camera.matrixWorld.elements
      const yaw = Math.atan2(-m[8], m[10])
      const rx = Math.max(0.12, 0.5 - 71 / width)
      const portrait = width < 700 && height > width
      const rz = Math.max(0.09, 0.5 - (portrait ? 188 : 109) / height)
      const points = []
      for (const person of players) {
        if (person.coRider) continue
        const pose = person.pose
        if (me.room && me.room !== pose.room) continue
        const other = me.room !== pose.room
        const point = other ? rooms.mapPin(pose.room) : pose
        if (!point) continue
        const dx = point.x - me.x,
          dz = point.z - me.z
        const distance = Math.hypot(dx, dz, other ? 0 : pose.y - me.y)
        if (distance < 1) continue
        if (!other && labeled(person.id)) continue
        const angle = bearing(dx, dz, yaw)
        const x = 0.5 + rx * Math.sin(angle)
        const z = 0.5 - rz * Math.cos(angle)
        points.push({
          ...person,
          angle,
          x,
          z: clearControls(x * width, z * height, height, controls) / height,
          metres: Math.round(distance),
          label: other ? point.label : '',
        })
      }
      points.sort((a, b) => a.metres - b.metres)
      paint(hud, clusters(points, (portrait ? 121 : 136) / width, 48 / height), 'edge')
    },
  }
}
