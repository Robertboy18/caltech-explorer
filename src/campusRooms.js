import * as T from 'three'
import { roomKit, painted, polishedFloor } from './roomKit'
import { seating } from './seating'
import { lounge, treehouse, studyNook, gatesThomas } from './studySpaces'
import { fairchild, gates, dabney, gutenberg } from './historicRooms'
import { lecture, weddingCake } from './lectureRooms'

// Local metres. Width and depth are half extents. These are visual estimates,
// never survey dimensions. Keep the entrance at +z and the center aisle open.
const plans = {
  '016': ['Annenberg Treehouse', 4.6, 4.7, 3.6, treehouse, '#757c7b'],
  '019': ['Resnick timber lounge', 4.2, 6.5, 4.1, lounge, '#928e86'],
  '021': ['Gutenberg Library', 3.7, 5.4, 3.25, gutenberg, '#535453'],
  '026': ['Gates Annex Library', 4.1, 5.2, 5, gates, '#744732'],
  '037': ['Linde Hall study nook', 4.6, 5.3, 3.45, studyNook, '#b5ada0'],
  '040': ['Dabney Hall east wing', 5.15, 9.4, 8.2, dabney, '#ae8661'],
  '043': ['Fairchild reading room', 7.5, 11, 6.1, fairchild, '#4c524d'],
  '044': ['Gates–Thomas lounge', 5.5, 6.8, 3.8, gatesThomas, '#9a9387'],
  '072': ['Noyes lecture hall', 7, 8, 7.5, lecture, '#757471'],
  '074': ['Beckman Institute Auditorium', 8.3, 7.7, 6.25, lecture, '#827973'],
  '091': ['Beckman Auditorium', 15, 14, 14, weddingCake, '#794237'],
}

export const namedRoom = (code) => plans[code]?.[0]

function threshold({ box, panel, d }, base) {
  for (const side of [-1, 1]) {
    const x = side * 0.58
    box(x, base + 1.23, d - 0.06, 1.16, 2.46, 0.14, '#382e26')
    box(x, base + 1.21, d - 0.14, 1.065, 2.38, 0.05, '#875b43', 'wood')
    box(x, base + 1.65, d - 0.18, 0.77, 1, 0.04, '#27383b')
    box(x, base + 1, d - 0.24, 0.93, 0.065, 0.095, '#cec2a8', 'metal')
  }
  panel(
    0,
    base + 2.68,
    d - 0.15,
    0.78,
    0.27,
    painted(256, 88, (c) => {
      c.fillStyle = '#144a37'
      c.fillRect(0, 0, 256, 88)
      c.fillStyle = '#f0ffec'
      c.font = 'bold 68px sans-serif'
      c.textAlign = 'center'
      c.fillText('EXIT', 128, 69)
    }),
    Math.PI,
  )
}

export function campusRoom(code) {
  const [title, w, d, h, build, color] = plans[code]
  const kit = roomKit(31415 + Number(code))
  const { box, scene, blocked, seats, random } = kit
  const open = code === '016' || code === '019'
  const props = { ...kit, code, w, d, h }
  const wall = code === '074' ? '#99979a' : '#e3dbce'
  // Front glazing in both lounges, plus a second bank on the long side of Resnick.
  box(0, h / 2, d + 0.1, w * 2 + 0.4, h, 0.2, wall)
  if (!open) box(0, h / 2, -d - 0.1, w * 2 + 0.4, h, 0.2, wall)
  for (const s of [-1, 1]) {
    if (s === -1 && code === '019') continue
    box(s * (w + 0.1), h / 2, 0, 0.2, h, d * 2, wall)
    box(s * (w - 0.02), 0.075, 0, 0.05, 0.15, d * 2, '#4b4038')
  }
  box(0, h + 0.08, 0, w * 2, 0.16, d * 2, open ? '#796348' : wall)
  const features = build(props) ?? {}
  threshold(props, features.rise?.(d) ?? 0)
  kit.finish()
  const carpet = ['016', '021', '043', '072', '074', '091'].includes(code)
  const floor = polishedFloor(kit, -w, -d, 2 * w, 2 * d, {
    resolution: [768, 1024],
    reflectionSize: [320, 192],
    roughness: 2,
    color: carpet ? undefined : color,
    paint(c) {
      if (carpet) {
        c.fillStyle = color
        c.fillRect(-w, -d, 2 * w, 2 * d)
        for (let i = 0; i < 24000; i++) {
          c.fillStyle = i % 2 ? '#ffffff0e' : '#110f0f12'
          c.fillRect(random() * 2 * w - w, random() * 2 * d - d, 0.022, 0.038)
        }
      }
      features.paint?.(c)
      for (let i = 0; i < 30; i++) {
        c.fillStyle = '#21141605'
        for (const s of [-1, 1]) {
          c.fillRect(s * w, -d, -s * (i + 1) * 0.023, 2 * d)
          c.fillRect(-w, s * d, 2 * w, -s * (i + 1) * 0.023)
        }
      }
    },
    light: `
      float side = exp(-coord.x*4.) + exp(-(1.-coord.y)*5.);
      vec3 lit = base * (vec3(.67,.595,.52) + daylight*(.24+side*.75));
      float reflection = .105 + .24*fresnel*fresnel;
    `,
  })
  const warm = ['026', '040', '043', '091'].includes(code)
  const sky = new T.HemisphereLight(warm ? 0xffe9ca : 0xfff8f0, 0xd0ad91)
  const sun = new T.DirectionalLight(open ? 0xfff5e0 : 0xffebd0)
  sun.position.set(-6, 6, -4)
  scene.add(sky, sun)
  scene.background = new T.Color('#bfccd4')
  return {
    title,
    scene,
    cam: new T.PerspectiveCamera(68, 1, 0.035, 75),
    windows: open ? { w, d, h } : undefined,
    seating: seating(seats),
    start: d - 1.2,
    exit: d - 0.53,
    spawn: { x: 0, z: d - 1.2, ...features.spawn },
    eyeHeight: features.rise && ((x, z) => features.rise(z) + 1.66),
    blocked: (x, z) => Math.abs(x) > w - 0.35 || Math.abs(z) > d - 0.32 || blocked(x, z),
    light(day, low, dir = [0, 1, 0]) {
      sky.intensity = 1.14 + day * (open ? 0.83 : 0.52)
      sun.intensity = 0.64 + day * (open ? 1.56 : 0.91)
      floor.update(day, low || carpet, dir)
      features.light?.(day)
    },
    dispose: kit.dispose,
  }
}
