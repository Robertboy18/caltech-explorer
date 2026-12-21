import { Vector3 } from 'three'
import { colors, displayName } from './protocol'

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

export function participants(state, id) {
  const list = []
  if (!state) return list
  for (const player of state.players) {
    if (player.id === id || player.away || !player.pose) continue
    const cart = state.carts.find((c) => c.driver === player.id || c.passenger === player.id)
    const pose = cart ? { ...player.pose, room: '', x: cart.x, z: cart.z } : player.pose
    list.push({
      id: player.id,
      name: displayName(player),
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

// All overlays are outside the WebGL scene. A moving marker never has to
// repaint the atlas, re-run route planning or instantiate a distant avatar.
function layer(parent, kind) {
  const root = document.createElement('span')
  root.className = 'team-layer team-' + kind
  parent.append(root)
  return root
}
function paint(root, points, kind, select) {
  while (root.childElementCount > points.length) root.lastChild.remove()
  points.forEach(({ x, z, angle, color, names, labels, metres, pose, ids }, i) => {
    let node = root.children[i]
    if (!node) {
      node = document.createElement(select ? 'button' : 'span')
      node.className = 'team-pin'
      node.append(document.createElement('i'), document.createElement('span'))
      root.append(node)
    }
    if (select) node.onclick = () => select(ids, node)
    const extra = names.length - 1
    const name = names[0] + (extra ? ' +' + extra : '')
    const text = name + (metres != null ? ' · ' + metres + ' m' : '')
    const where = labels.join(' / ')
    const caption =
      kind === 'mini'
        ? extra
          ? String(names.length)
          : ''
        : text + (where ? (kind === 'edge' ? '\n' : ' · ') + where : '')
    if (node.lastChild.textContent !== caption) {
      if (kind === 'edge') {
        const title = document.createElement('strong')
        title.textContent = name
        node.lastChild.replaceChildren(title, caption.slice(name.length))
      } else node.lastChild.textContent = caption
    }
    const label = [names.join(', '), where, metres != null ? metres + ' m' : '']
      .filter(Boolean)
      .join(' · ')
    if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label)
    node.style.setProperty('--visitor', color)
    node.style.left = x * 100 + '%'
    node.style.top = z * 100 + '%'
    node.classList.toggle('airborne', pose?.mode === 1)
    node.classList.toggle('directional', angle != null)
    node.firstChild.style.transform = angle == null ? '' : 'rotate(' + angle + 'rad)'
    if (kind === 'atlas') {
      node.classList.toggle('to-left', x > 0.5)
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

// Project a real 3D anchor. A bearing alone cannot distinguish a flyer
// overhead from someone on the path directly below them.
export function screenPoint(point, camera, rx, rz) {
  const local = new Vector3(point.x, point.y, point.z).applyMatrix4(camera.matrixWorldInverse)
  // Scale before dividing by depth. A point crossing the camera plane
  // keeps its direction instead of mirroring through the screen centre.
  const lens = camera.projectionMatrix.elements
  const x = (local.x * lens[0]) / 2
  let z = (-local.y * lens[5]) / 2
  // Targets directly behind the viewer use the lower rim. Keep overhead
  // and underfoot markers at their own edge even when looking away.
  if (local.z > 0) {
    const m = camera.matrixWorld.elements
    const rear = (point.z - m[14]) * m[0] - (point.x - m[12]) * m[2]
    if (rear > Math.abs(point.y - m[13])) z = Math.max(z, rear * rz)
  }
  const scale = Math.max(0.00001, -local.z, Math.abs(x) / rx, Math.abs(z) / rz)
  return {
    x: 0.5 + x / scale,
    z: 0.5 + z / scale,
    angle: scale > -local.z ? Math.atan2(x, -z) : undefined,
  }
}

export function compassOffset(angle) {
  return ((angle * 4) / Math.PI) * 57
}

function drawCompass(root, points, limit) {
  const pins = clusters(
    points.map((point) => ({
      ...point,
      x: Math.max(-limit, Math.min(limit, point.x)),
      side: Math.abs(point.x) > limit ? Math.sign(point.x) : 0,
    })),
    12,
    1,
  )
  while (root.childElementCount > pins.length) root.lastChild.remove()
  pins.forEach(({ names, x, colors, pose, side }, i) => {
    let dot = root.children[i]
    if (!dot) {
      dot = document.createElement('i')
      root.append(dot)
    }
    dot.style.left = x - 5 + 'px'
    // Split a shared tick into scarf colours when bearings coincide.
    dot.style.background =
      colors.length === 1
        ? colors[0]
        : 'linear-gradient(90deg,' +
          colors
            .map(
              (color, j) =>
                color +
                ' ' +
                (100 * j) / colors.length +
                '% ' +
                (100 * (j + 1)) / colors.length +
                '%',
            )
            .join(',') +
          ')'
    dot.classList.toggle('airborne', pose.mode === 1)
    dot.classList.toggle('west', side === -1)
    dot.classList.toggle('east', side === 1)
    const label = names.join(', ')
    if (dot.getAttribute('aria-label') !== label) dot.setAttribute('aria-label', label)
  })
}

// A crowded atlas may need two or more rows of captions. Move only
// the captions, never the geographic anchor or its hit position.
function atlasLabels(root, span) {
  const labels = Array.from(root.children, (pin) => ({
    node: pin.lastChild,
    x: (parseFloat(pin.style.left) * span) / 100,
    y: (parseFloat(pin.style.top) * span) / 100,
    width: pin.lastChild.offsetWidth,
  }))
  const offsets = atlasOffsets(labels, span)
  labels.forEach(({ node }, i) => {
    const offset = offsets[i]
    node.style.visibility = offset == null ? 'hidden' : ''
    if (offset != null) node.style.top = 'calc(50% + ' + offset + 'px)'
  })
}

export function atlasOffsets(labels, span) {
  const taken = labels.map(({ x, y }) => ({ left: x - 9, right: x + 9, y, clearance: 25 }))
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

export function markers({ rooms, cam, p, miniView, ground, guide }, peers, teleport) {
  let atlas,
    mini,
    hud,
    view,
    players = [],
    queued,
    compass,
    limit = 0,
    miniWidth = 0,
    nextLayout = 0,
    layout = '',
    controls = []
  let menu, selected, cancelTravel
  function dismiss() {
    cancelTravel?.()
    cancelTravel = undefined
    menu?.remove()
    menu = selected = undefined
  }
  function select(ids, pin) {
    dismiss()
    selected = ids
    menu = document.createElement('div')
    menu.className = 'team-travel'
    const cancel = document.createElement('button')
    cancel.type = 'button'
    cancel.textContent = 'Cancel'
    cancel.onclick = () => {
      dismiss()
      pin.focus({ preventScroll: true })
    }
    menu.append(cancel)
    const status = document.createElement('small')
    status.setAttribute('role', 'status')
    for (const id of ids) {
      const player = players.find((other) => other.id === id)
      if (!player) continue
      const action = document.createElement('button')
      action.type = 'button'
      action.textContent = 'Teleport to ' + player.name
      action.onclick = () => {
        status.textContent = 'Checking landing…'
        const cancel = teleport(id, (text) => {
          status.textContent = text
        })
        if (cancel) cancelTravel = cancel
      }
      menu.append(action)
    }
    menu.append(status)
    atlas.parentElement.append(menu)
    cancel.focus({ preventScroll: true })
  }
  function drawMap(root, viewport, kind) {
    const points = []
    for (const person of players) {
      const position = person.localDriver
        ? { room: '', x: p.x, z: p.z }
        : kind === 'mini'
          ? (peers.position(person.id) ?? person.pose)
          : person.pose
      const point = mapPoint(position, viewport, rooms.mapPin)
      if (point) points.push({ ...person, ...point, x: 0.5 + point.x, z: 0.5 + point.z })
    }
    const span = Math.max(1, kind === 'mini' ? miniWidth : root.clientWidth)
    paint(
      root,
      clusters(points, (kind === 'mini' ? 10 : 19) / span, (kind === 'mini' ? 10 : 19) / span),
      kind,
      kind === 'atlas' ? select : undefined,
    )
    if (kind === 'atlas') atlasLabels(root, span)
  }
  function closeMap() {
    dismiss()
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
    dismiss()
    cancelAnimationFrame(queued)
    queued = undefined
    atlas?.remove()
    mini?.remove()
    hud?.remove()
    atlas = mini = hud = undefined
    // Preserve the viewport during a temporary connection drop.
    if (!view?.canvas.isConnected) view = undefined
    players = []
    guide.clearForPlayers([])
    compass?.remove()
    compass = undefined
    layout = ''
  }
  return {
    clear,
    sync(state, id) {
      const next = participants(state, id)
      if (
        selected?.some(
          (key) =>
            !next.some((q) => q.id === key && q.name === players.find((a) => a.id === key)?.name),
        )
      )
        dismiss()
      players = next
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
      if (view?.canvas !== canvas || view.x !== x || view.z !== z || view.r !== r) dismiss()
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
      if (!me || !players.length) return

      const width = innerWidth,
        height = innerHeight
      const dimensions = width + '/' + height + '/' + me.room
      hud ??= layer(document.querySelector('#hud'), 'edge')
      mini ??= layer(document.querySelector('#mini'), 'mini')
      if (!me.room && !compass) {
        compass = document.createElement('aside')
        compass.className = 'team-compass'
        document.querySelector('#compass').append(compass)
      }
      if (dimensions !== layout || now >= nextLayout) {
        limit = (compass?.parentElement.clientWidth ?? 0) * 0.35
        miniWidth = mini.clientWidth
        layout = dimensions
        nextLayout = now + 200
        controls = Array.from(
          document.querySelectorAll(
            '#brand, #mini, #stick, #interact, #talk, #lift, #directions, #actions, #tools, #compass, #modes, #roomInfo, #exitGym',
          ),
          (el) => el.getBoundingClientRect(),
        ).filter((r) => r.width && r.height)
      }
      if (!me.room) drawMap(mini, miniView, 'mini')
      const bearings = []
      const camera = rooms.location()?.current.cam ?? cam
      camera.updateMatrixWorld()
      const m = camera.matrixWorld.elements
      const yaw = Math.atan2(m[2], m[0])
      const rx = Math.max(0.12, 0.5 - 71 / width)
      const portrait = width < 700 && height > width
      const rz = Math.max(0.09, 0.5 - (portrait ? 188 : 109) / height)
      const points = []
      for (const person of players) {
        if (person.coRider) continue
        const pose = peers.position(person.id) ?? person.pose
        if (me.room && me.room !== pose.room) continue
        const other = me.room !== pose.room
        const point = other ? rooms.mapPin(pose.room) : pose
        if (!point) continue
        const dx = point.x - me.x,
          dz = point.z - me.z
        const distance = Math.hypot(dx, dz, other ? 0 : pose.y - me.y)
        if (distance < 1) continue
        const angle = bearing(dx, dz, yaw)
        if (!me.room && Math.hypot(dx, dz) > 0.1)
          bearings.push({ ...person, x: compassOffset(angle), z: 0 })
        if (!other && peers.labeled(person.id)) continue
        const head =
          pose.mode === 1 ? 0.85 : pose.sitting ? 1.4 : 2.18 - (pose.knockdown?.tilt ?? 0)
        const target = {
          x: point.x,
          z: point.z,
          y: other ? ground(point.x, point.z) + 2 : pose.y + head,
        }
        const projected = screenPoint(target, camera, rx, rz)
        const { x, z } = projected
        points.push({
          ...person,
          angle: projected.angle,
          x,
          z,
          metres: Math.round(distance),
          label: other ? point.label : '',
        })
      }
      if (!me.room) drawCompass(compass, bearings, limit)
      // Keep slot order so equal-distance players never swap pins each tick.
      const groups = clusters(points, 15 / width, 16 / height)
      const taken = controls.slice()
      for (const group of groups) {
        const x = group.x * width
        const y = clearControls(x, group.z * height, height, taken)
        group.z = y / height
        taken.push({ left: x - 64, right: x + 64, top: y - 17, bottom: y + 17 })
      }
      paint(hud, groups, 'edge')
      guide.clearForPlayers(groups)
    },
  }
}
