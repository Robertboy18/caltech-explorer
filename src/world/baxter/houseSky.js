import * as T from 'three'
import { roomObjects } from '../../interiors/roomObjects'
import { pasadenaTime, localDateTime, skyRotation, starVector, toHorizon } from '../../engine/astro'
import { figures, starNames } from '../../engine/skyGuide'
import { painted } from '../../interiors/roomKit'

// A simulator activity on Ramo's 25 by 11 foot screen. Horizontal axis is
// compass bearing, vertical axis is geometric altitude above the horizon.
export function southernChart([east, up, south]) {
  if (south < 0 || up < 0) return
  return [0.5 - Math.atan2(east, south) / Math.PI, (Math.asin(Math.min(up, 1)) * 2) / Math.PI]
}

export function eveningSky(stars, date) {
  const time = pasadenaTime(date + 'T21:00')
  const rotation = skyRotation(time)
  const points = new Map()
  for (const s of stars) {
    const [, , mag, id, bv] = s
    if (mag > 5.8) continue
    const p = southernChart(toHorizon(rotation, starVector(s, time)))
    if (p) points.set(id, { u: p[0], v: p[1], mag, bv, name: starNames[id] })
  }
  return { time, points }
}

function chart(c, { time, points }) {
  const gradient = c.createLinearGradient(0, 0, 0, 704)
  gradient.addColorStop(0, '#111c34')
  gradient.addColorStop(0.69, '#122b51')
  gradient.addColorStop(0.954, '#34577a')
  gradient.addColorStop(1, '#212f4a')
  c.fillStyle = gradient
  c.fillRect(0, 0, 1600, 704)
  const label = (s, x, y, size, color, align = 'left') => {
    c.fillStyle = color
    c.textAlign = align
    c.font = '650 ' + size + 'px "Manrope Variable", sans-serif'
    c.fillText(s, x, y)
  }
  const stamp = new Date(time).toLocaleDateString('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
  label('The southern sky', 50, 73, 53, '#fff9f0')
  label('Pasadena     /     ' + stamp + '     /     9 PM Pacific', 1550, 66, 30, '#d4e8f1', 'right')
  const x = (u) => 64 + u * 1472,
    y = (v) => 628 - v * 517
  for (let i = 0; i <= 8; i++) {
    c.fillStyle = '#96c6ed25'
    c.fillRect(x(i / 8), y(1), 1.7, y(0) - y(1))
    c.fillStyle = '#e6ebef'
    c.fillRect(x(i / 8) - 1, y(0), 2, i % 2 ? 7 : 14)
  }
  for (let i = 0; i <= 3; i++) {
    c.fillStyle = i ? '#96c6ed2e' : '#c7dfef'
    c.fillRect(x(0), y(i / 3), 1472, 2)
    if (i < 3) label(i * 30 + '°', 51, y(i / 3) + 7, 19, '#c4dbe9', 'right')
  }
  const bearings = ['E', 'SE', 'S', 'SW', 'W']
  bearings.forEach((s, i) => label(s, x(i / 4), 678, 26, '#fff1d1', 'center'))
  c.beginPath()
  for (const paths of Object.values(figures))
    for (const path of paths) {
      let prev
      for (const id of path) {
        const p = points.get(id)
        if (prev && p && Math.abs(p.u - prev.u) < 0.28) {
          c.moveTo(x(prev.u), y(prev.v))
          c.lineTo(x(p.u), y(p.v))
        }
        prev = p
      }
    }
  c.strokeStyle = '#76a6cb'
  c.lineWidth = 2.5
  c.stroke()
  function disc(p, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x(p.u), y(p.v), r, 0, 2 * Math.PI)
    c.fill()
  }
  const named = []
  for (const p of points.values()) {
    const r = Math.max(1.39, 6.91 - p.mag)
    if (p.mag < 2) disc(p, 1.96 * r, '#d7eaff20')
    disc(p, r, p.bv > 0.96 ? '#ffe1b6' : p.bv < 0.15 ? '#bedcff' : '#f9f3ed')
    if (p.mag < 1.85 && p.name) named.push(p)
  }
  // Keep type away from nearby bright stars, labels and the screen mask.
  const labels = []
  for (const p of named.sort((a, b) => a.mag - b.mag)) {
    c.font = '650 27px "Manrope Variable", sans-serif'
    const w = c.measureText(p.name).width
    const dx = x(p.u),
      dy = y(p.v)
    for (const [left, bottom] of [
      [dx + 18, dy + 8],
      [dx - w - 18, dy + 8],
      [dx - w * 0.5, dy - 18],
      [dx - w * 0.5, dy + 43],
    ]) {
      if (left < 63 || left + w > 1553 || bottom < 137 || bottom > 618) continue
      if (
        labels.some(
          ([a, b, l]) => Math.abs(b - bottom) < 34 && left < a + l + 14 && left + w + 14 > a,
        )
      )
        continue
      if (
        named.some(
          (q) =>
            x(q.u) > left - 13 &&
            x(q.u) < left + w + 13 &&
            y(q.v) > bottom - 36 &&
            y(q.v) < bottom + 12,
        )
      )
        continue
      labels.push([left, bottom, w])
      c.lineWidth = 5
      c.lineJoin = 'round'
      c.strokeStyle = '#13264deb'
      c.textAlign = 'left'
      c.strokeText(p.name, left, bottom)
      label(p.name, left, bottom, 27, '#ffffff')
      break
    }
  }
}

const distance = 9.168,
  width = 7.62,
  height = 3.353,
  centre = 2.34
// Fit all four corners for side seats. Using just the distance to the centre
// crops the near end of the screen from the outermost banks.
export function screenView({ x, y, z }, aspect) {
  const depth = z + distance
  const left = Math.atan2(-width / 2 - x, depth),
    right = Math.atan2(width / 2 - x, depth)
  const yaw = (left + right) / 2
  const pitch = Math.atan2(centre - y, Math.hypot(x, depth))
  let tangent = 0
  for (const side of [-1, 1]) {
    const dx = (side * width) / 2 - x
    const forward = dx * Math.sin(yaw) + depth * Math.cos(yaw)
    const across = dx * Math.cos(yaw) - depth * Math.sin(yaw)
    for (const t of [-1, 1]) {
      const dy = centre + (t * height) / 2 - y
      const d = forward * Math.cos(pitch) + dy * Math.sin(pitch)
      const vertical = dy * Math.cos(pitch) - forward * Math.sin(pitch)
      tangent = Math.max(
        tangent,
        Math.abs(across) / (0.896 * aspect * d),
        Math.abs(vertical) / (0.684 * d),
      )
    }
  }
  return { yaw, pitch, fov: (360 / Math.PI) * Math.atan(tangent) }
}
export function projection(kit, stars, workLight, surfaces, lip, cam) {
  let active = false,
    screen,
    lastMinute,
    lastDate,
    launch,
    framed
  const wide = cam.fov
  function show() {
    // Put the screen just upstage of the proscenium. The work light is
    // stored away while the projector is in use.
    const map = painted(1600, 704, () => {})
    screen = kit.panel(0, centre, -distance, width, height, map)
    screen.name = 'Southern sky'
    const frame = kit.fixture(0, -9.2, 0)
    frame.box(0, 2.34, -0.034, 7.83, 3.53, 0.049, 0x111115)
    const stand = kit.fixture(-4.924, -8.211, 0.085)
    stand.box(0, 0.638, 0, 1.035, 1.07, 0.536, 0x6c3422, 'wood')
    stand.box(0, 1.162, 0, 1.09, 0.111, 0.586, 0x96482e, 'wood')
    stand.box(0, 0.655, 0.269, 0.823, 0.305, 0.03, 0x321d1c)
    stand.box(0.293, 1.331, 0.013, 0.019, 0.281, 0.019, 0x151520, 'metal', 0, -0.51)
    stand.oval(0.293, 1.46, -0.065, 0.043, 0.058, 0.055, 0x17141e)
    const furniture = new T.Group()
    kit.finish(furniture)
    screen.attach(furniture)
  }
  function stop() {
    active = false
    launch = undefined
    if (framed) cam.fov = wide
    framed = false
    if (screen) screen.visible = false
    workLight.visible = true
    surfaces.color.setScalar(1)
  }
  function start(origin) {
    if (!screen) show()
    launch = origin
    active = true
    screen.visible = true
    workLight.visible = false
    surfaces.color.setScalar(0.45)
  }
  return {
    stop,
    action({ x, z }) {
      if (z > lip(x) + 0.48) return
      if (roomObjects) return roomObjects.projector
        ? ['End projection', () => roomObjects.project(false)]
        : ['Show tonight’s sky', () => roomObjects.project(true)]
      if (active) return ['End projection', stop]
      return [
        'Show tonight’s sky',
        () => start({ x, z, y: 1.66 }),
      ]
    },
    aim(eye) {
      if (active) return screenView(eye, 1)
    },
    update(minute, seat, aspect, standing) {
      if (roomObjects && roomObjects.projector !== active) {
        if (roomObjects.projector) start()
        else stop()
      }
      if (!active) return
      if (launch && (standing?.x !== launch.x || standing?.z !== launch.z)) launch = undefined
      const target = seat || launch
      if (target) cam.fov = screenView(target, aspect).fov
      else if (framed) cam.fov = wide
      framed = !!target
      if (minute !== lastMinute) {
        const date = localDateTime(minute * 60000).slice(0, 10)
        if (date !== lastDate) {
          const tex = screen.material.map
          chart(tex.image.getContext('2d'), eveningSky(stars, date))
          tex.needsUpdate = true
          lastDate = date
        }
        lastMinute = minute
      }
      return lastDate
    },
  }
}
