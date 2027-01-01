import * as T from 'three'
import { fallenAt } from './movement'
import { roomObjects } from '../interiors/roomObjects'
import { cannonPose } from '../world/fleming/fleming'
import { driverZ } from '../gameplay/cartStops'
import { avatars } from '../gameplay/avatar'
import { batchParts } from '../gameplay/bike'
import { colors, displayName } from './protocol'
import { hide } from '../gameplay/hide/index.js'
import { sightRange } from '../rules/hide.js'

// The neck and loose tail of the scarf use different materials. Some pieces
// were merged before we joined, so remember the corresponding instance slots.
export function scarf(avatar) {
  const dye = []
  const shades = new Set([0xff5409, 0xff5709, 0xff570e, 0xff5710])
  const sample = new T.Color()
  for (const model of avatar.models)
    model.traverse((o) => {
      if (!o.isMesh) return
      if (o.userData.tintScarf) dye.push(o.userData.tintScarf)
      else if (o.instanceColor) {
        for (let i = 0; i < o.count; i++) {
          o.getColorAt(i, sample)
          if (shades.has(sample.getHex())) {
            const original = sample.clone()
            dye.push((c) => {
              o.setColorAt(i, c ?? original)
              o.instanceColor.needsUpdate = true
            })
          }
        }
      } else if (shades.has(o.material.color.getHex())) {
        const original = o.material.color.clone()
        dye.push((c) => o.material.color.copy(c ?? original))
      }
    })
  let previous
  return (look) => {
    if (look === previous) return
    previous = look
    const color = colors[look] && new T.Color(colors[look])
    for (const paint of dye) paint(color)
  }
}

// Keep the original exit bounds. A name returning from an arrow needs
// a little more space, so tiny camera corrections cannot alternate them.
export function inTagView(screen, r, retained) {
  const margin = retained ? 0 : .02
  return r >= .6 && r <= (retained ? 36 : 35) &&
    Math.abs(screen.x) <= .94-margin && Math.abs(screen.y) <= .91-margin &&
    Math.abs(screen.z) <= 1
}

/** A visitor's figure and name tag. Practice draws its computer players too. */
export function peer() {
  const root = new T.Group()
  const pivot = new T.Object3D()
  const animate = avatars(pivot, root, new T.Group())
  batchParts(animate.models[0], new Set())
  const paint = scarf(animate)
  const tag = document.createElement('span')
  tag.className = 'visitor-name'
  tag.hidden = true
  document.querySelector('#hud').append(tag)
  const point = new T.Vector3()
  function draw(player, v, now, cart, travel, dt, scene) {
    paint(player.look)
    if (root.parent !== scene) scene.add(root)
    root.visible = true
    v.frameTime = dt
    v.seat = v.sitting ? { ...v, yaw: Math.PI - v.yaw } : null
    pivot.position.set(v.x, v.y, v.z)
    pivot.rotation.set(v.pitch, -v.yaw, 0, 'YXZ')
    animate(v.mode, now, 0, 1, v, () => v.y, travel, null, false, cart, {
      floor: v.y,
      heading: v.yaw,
    })
    if (cart)
      point.set(cart.seatX, 2.38, driverZ).applyQuaternion(cart.quaternion).add(cart.position)
    else
      point.set(
        v.x,
        v.y + (v.mode === 1 ? 0.85 : v.sitting ? 1.4 : (v.crouch ? 1.72 : 2.18) - (v.knockdown?.tilt ?? 0)),
        v.z,
      )
  }
  function label(player, cam, blocked, reaction, blocksRay) {
    if (!root.visible) return
    const r = cam.position.distanceTo(point)
    const retained = !tag.hidden
    if (r > 36 || r < 0.6) return unlabel()
    const screen = point.clone().project(cam)
    if (!inTagView(screen, r, retained)) return unlabel()
    // Reject labels behind walls. Do the ray checks only in view and in range.
    if (blocksRay?.(cam.position, point)) return unlabel()
    if (blocked)
      for (let i = 1; i < r - 0.6; i += 0.85) {
        const v = cam.position.clone().lerp(point, i / r)
        if (blocked(v.x, v.z, v.y)) return unlabel()
      }
    const caption = (reaction ? reaction + ' ' : '') + displayName(player)
    if (caption !== tag.textContent) tag.textContent = caption
    tag.style.setProperty('--visitor', colors[player.look])
    tag.style.left = 50 + screen.x * 50 + '%'
    tag.style.top = 50 - screen.y * 50 + '%'
    tag.hidden = false
  }
  function conceal() {
    root.visible = false
    unlabel()
  }
  function unlabel() {
    tag.hidden = true
  }
  function dispose() {
    tag.remove()
    root.removeFromParent()
    const resources = new Set()
    root.traverse((o) => {
      if (!o.isMesh) return
      resources.add(o.geometry)
      resources.add(o.material)
      if (o.isInstancedMesh) resources.add(o)
    })
    for (const item of resources) item.dispose()
  }
  return {
    root,
    draw,
    label,
    unlabel,
    hide: conceal,
    dispose,
    get labeled() {
      return !tag.hidden
    },
  }
}

// Play each update over roughly one packet interval. Never slide between
// rooms or across a map jump. A cart and both riders sample the same pose.
export function interpolate(old, next, dt) {
  if (
    !old ||
    old.room !== next.room ||
    old.mode !== next.mode ||
    old.sitting !== next.sitting ||
    Math.hypot(old.x - next.x, old.z - next.z, old.y - next.y) > 8
  )
    return { ...next }
  const v = { ...next }
  const weight = Math.min(1, dt * 19)
  for (const k of ['x', 'y', 'z', 'yaw', 'pitch']) {
    const d = next[k] - old[k]
    const diff = k === 'yaw' ? Math.atan2(Math.sin(d), Math.cos(d)) : d
    if (Math.abs(diff) > 0.002) v[k] = old[k] + diff * weight
  }
  return v
}

export function visitors({ scene, cam, rooms, sight, fleet, ground }) {
  const peers = new Map()
  const reactions = new Map()
  let previousRoom,
    windowChanged = false
  // Where someone was, and how they were moving.
  function forget(entry) {
    entry.pose = entry.rendered = entry.latest = entry.velocity = undefined
    entry.history = []
    entry.travel = 0
  }
  function sync(state, id) {
    for (const [key, p] of peers) {
      const player = state?.players.find((a) => a.id === key)
      // A hider out of sight may be back within a moment. Building a figure
      // again stalls a frame, so keep theirs, out of view.
      if (player?.hidden) {
        p.actor?.hide()
        forget(p)
      } else if (!player || player.away) {
        p.actor?.dispose()
        peers.delete(key)
        reactions.delete(key)
      }
    }
    if (!state) {
      previousRoom = undefined
      windowChanged = false
      reactions.clear()
      return
    }
    for (const a of state.players)
      if (!a.away && a.id !== id && !peers.has(a.id)) peers.set(a.id, {})
  }
  // Velocity over the last few samples. Packets can arrive bunched, so compare
  // with one at least a tenth of a second old.
  function track(entry, pose) {
    if (entry.latest === pose) return
    const now = performance.now()
    const history = (entry.history ??= []).filter((s) => s.room === pose.room && now - s.t < 400)
    const from = history.findLast((s) => now - s.t > 90) ?? history[0]
    entry.velocity = null
    if (from && now - from.t > 40) {
      const seconds = (now - from.t) / 1000
      const vx = (pose.x - from.x) / seconds, vz = (pose.z - from.z) / seconds
      if (Math.hypot(vx, vz) < 16) entry.velocity = { vx, vz }
    }
    history.push({ x: pose.x, z: pose.z, room: pose.room, t: now })
    entry.history = history
    entry.latest = pose
    entry.heard = now
  }
  function advance(state, id, dt) {
    let changed = false
    for (const player of state.players) {
      const entry = peers.get(player.id)
      if (!entry || !player.pose) continue
      track(entry, player.pose)
      const before = entry.pose
      const v = (entry.pose = interpolate(before, player.pose, dt))
      const lastTravel = entry.travel
      entry.travel =
        before && before.room === v.room ? Math.hypot(v.x - before.x, v.z - before.z) : 0
      if (entry.travel > 5) entry.travel = 0
      // Keep jumps separate from the stride. A teleport needs repainting,
      // and the last stationary sample plants the feet and centers the wheels.
      entry.moving =
        before?.x !== v.x ||
        before?.z !== v.z ||
        before?.room !== v.room ||
        (lastTravel > 0 && !entry.travel) ||
        before?.yaw !== v.yaw ||
        before?.pitch !== v.pitch ||
        before?.y !== v.y ||
        before?.mode !== v.mode ||
        before?.sitting !== v.sitting ||
        // Crouching or rising on the spot changes nothing else.
        before?.crouch !== v.crouch
      if (entry.moving && entry.actor?.root.visible && !entry.outside) changed = true
    }
    for (const [i, cart] of state.carts.entries()) {
      if (!cart.driver || cart.driver === id) continue
      const v = peers.get(cart.driver)?.pose
      if (v) fleet.place(i, v)
    }
    return changed
  }
  function draw(state, me, now, dt, serverNow) {
    const room = rooms.location()?.current
    let changed = previousRoom !== room
    previousRoom = room
    // In a round, a hider in sight is drawn however far off.
    const range = hide.active() ? sightRange : 105
    for (const player of state.players) {
      const entry = peers.get(player.id)
      if (!entry) continue
      const index = state.carts.findIndex(
        (c) => c.driver === player.id || c.passenger === player.id,
      )
      const car = fleet.models[index]
      const seat = state.carts[index]
      const seatX = seat?.passenger ? (seat.passenger === player.id ? 0.3025 : -0.3025) : 0
      const cart = car && { seatX, position: car.position, quaternion: car.quaternion }
      const hit = fallenAt(state.world?.motion?.falls[player.id], serverNow)
      const lift = roomObjects?.lifting(player.id) ? cannonPose() : null
      const v = cart
        ? {
            ...entry.pose,
            x: car.position.x,
            y: car.position.y,
            z: car.position.z,
            yaw: car.yaw,
            room: '',
            mode: 2,
          }
        : hit && entry.pose
          ? // Lie on the ground where they are now, not at the height they rode.
            { ...entry.pose, x: hit.x, z: hit.z, y: hit.y ?? ground(hit.x, hit.z), mode: 0, knockdown: hit }
          : lift && entry.pose
            ? { ...entry.pose, lift }
            : entry.pose
      entry.rendered = v
      if (hit || lift || entry.animating) entry.moving = true
      entry.animating = !!(hit || lift)
      // Glass shows outdoor visitors in world coordinates. Never attach
      // them to the room or expose their labels through a wall.
      const outside = !!(room && v?.room === '' && rooms.windowPosition)
      const eye = outside ? rooms.windowPosition : me
      const distance = v ? Math.hypot(v.x - eye.x, v.z - eye.z, v.y - eye.y) : Infinity
      if (!v || (!outside && v.room !== me.room) || distance > range || (room && distance < 0.58)) {
        if (entry.actor?.root.visible) changed = true
        entry.actor?.hide()
        continue
      }
      const actor = (entry.actor ??= peer())
      if (entry.outside !== outside) actor.hide()
      entry.outside = outside
      if (!actor.root.visible) changed = true
      else if (entry.moving) {
        // Preserve even a final short move until the next 10 Hz window
        // refresh. A moving driver must not force a full room redraw at 60 Hz.
        if (outside) windowChanged = true
        else changed = true
      }
      actor.draw(player, v, now, cart, entry.travel, dt, outside ? scene : (room?.scene ?? scene))
    }
    return changed
  }
  function labels(state) {
    const room = rooms.location()?.current
    const eye = room?.cam ?? cam
    eye.updateMatrixWorld()
    const secret = hide.restricted()
    for (const player of state.players) {
      const entry = peers.get(player.id)
      const actor = entry?.actor
      if (!actor || entry.outside) continue
      const reaction = reactions.get(player.id)
      // No name tags while a round is on: they would show through the planting.
      if (secret) actor.unlabel()
      else
        actor.label(
          player,
          eye,
          room ? room.blocksLabel ?? ((x, z) => room.blocked(x, z)) : sight,
          reaction?.until > performance.now() ? reaction.text : null,
          room?.blocksLabelRay,
        )
      // Interiors dispose all geometry on eviction. Their visitor models
      // belong to this session and can move between several different rooms.
      if (room) actor.root.removeFromParent()
    }
  }
  return {
    sync,
    advance,
    // A short map jump can be two landings straight up. Forget the last
    // stride and velocity even when its distance fits a single car packet.
    jump(id) {
      const entry = peers.get(id)
      if (entry) forget(entry)
    },
    // Someone who has stopped sends nothing further.
    velocity(id) {
      const entry = peers.get(id)
      return (entry?.velocity && performance.now() - entry.heard < 250) ? entry.velocity : undefined
    },
    position(id) {
      const entry = peers.get(id)
      return entry?.rendered ?? entry?.pose
    },
    labeled(id) {
      const entry = peers.get(id)
      return !hide.restricted() && !entry?.outside && entry?.actor?.labeled
    },
    draw,
    labels,
    get windowChanged() {
      return windowChanged
    },
    painted() {
      windowChanged = false
    },
    emote(id, text) {
      reactions.set(id, { text, until: performance.now() + 3500 })
    },
  }
}
