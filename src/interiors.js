import { libraryEntry } from './fairchildPlan'
import { porchHouse, porchDoor } from './northPorch'
import { byHouseEntrance } from './housePortals'
import { diningEntry } from './brownePlan'
import { atPatio } from './cafe'
import { atRamoDoor } from './ramoPlan'
import { redDoor } from './redDoor'
import { finishRoom } from './roomCache'
import { cahillLobby } from './cahillLobby'
import { atCahillDoor } from './cahillPlan'
import { ramoRoom } from './ramoRoom'
import { readingRoom } from './readingRoom'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { bounds, inside } from './geo'
import { diningRoom } from './diningRooms'
import { roomKey } from './roomKey'
import { campusRoom, namedRoom } from './campusRooms'

// One representative shared space per footprint. Never infer private room layouts.
export function roomType({ name = '', code, cat }) {
  if (code === '003') return 'Braun Gym'
  if (code === '017') return 'Astronomy lobby'
  if (code === '032') return 'Reading room'
  if (code === '043') return 'Library · Three floors'
  const title = namedRoom(roomKey({ code, name }))
  if (title) return title
  if (/library|libraries/i.test(name)) return 'Reading room'
  if (/auditorium|theater|theatre|concert|music/i.test(name))
    return 'Auditorium'
  if (/café|cafe|dining|athenaeum|hameetman|red door/i.test(name)) return 'Café'
  if (/garage|parking/i.test(name)) return 'Parking deck'
  if (/gym|athletic|fitness/i.test(name)) return 'Fitness room'
  if (
    cat ||
    /student activities/i.test(name) ||
    /house|residence|catalina|apartment|dorm/i.test(name)
  )
    return 'Common room'
  if (/shop|plant|substn|maintenance|facilities|storage/i.test(name))
    return 'Workshop'
  if (
    /lab|research|engineering|chem|physics|quantum|institute|resnick|jorgensen|cahill|annenberg|comput/i.test(
      name,
    )
  )
    return 'Teaching lab'
  if (/hall|building|center|centre/i.test(name)) return 'Seminar room'
  return name ? 'Reception' : 'Lounge'
}

export function roomList(buildings) {
  return buildings.map((o, i) => {
    const name = o.cat
      ? 'Catalina ' + o.cat
      : o.name?.trim() || 'Building #' + (i + 1)
    return {
      name: o.code === '051' ? 'Red Door Café · Hameetman Center' : name,
      code: o.cat ? String(o.cat) : o.code,
      id: i + 1,
      type: roomType(o),
      rings: [o.p, ...o.holes],
      bounds: bounds(o.p),
    }
  })
}

// Distance to the façade, including courtyards. Only scan nearby edges.
export function nearby(list, p) {
  // The red portal opens onto the north terrace. The silver pair faces east.
  const atDoor = Math.hypot(p.x-130.2,p.z-23.95) < 2.9 &&
    (p.z < 24.1 || (Math.abs(p.x-130.2) < 1.1 && p.z < 25.11))
  if (atDoor || atPatio(p)) return list.find(room => room.code === '051')
  if (libraryEntry(p)) return list.find(room => room.code === '043')
  if (atCahillDoor(p)) return list.find(room => room.code === '017')
  if (diningEntry(p)) return list.find(room => room.code === '052')
  if (porchHouse(p)) {
    const code = porchDoor(p)
    return code && list.find(room => room.code === code)
  }
  if (atRamoDoor(p)) {
    const auditorium = list.find(room => room.code === '077' && room.visit)
    if (auditorium) return auditorium
  }
  let best = 36,
    result
  for (const room of list) {
    if (room.code === '051' || room.code === '052' || room.code === '017' || room.code === '043') continue
    if (!room.bounds) continue
    if (room.code === '077' && p.z > -39) continue
    const [l, t, r, d] = room.bounds
    if (p.x < l - 6 || p.x > r + 6 || p.z < t - 6 || p.z > d + 6) continue
    if ((room.code === '057' || room.code === '059') && !byHouseEntrance(room.code, p)) continue
    for (const ring of room.rings) {
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [u, v] = ring[(i + 1) % ring.length],
          dx = u - x,
          dz = v - z
        const f = Math.max(
          0,
          Math.min(
            1,
            ((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1),
          ),
        )
        const dist = (x + dx * f - p.x) ** 2 + (z + dz * f - p.z) ** 2
        if (dist < best) {
          best = dist
          result = room
        }
      }
    }
    if (
      !result &&
      inside(room.rings[0], p.x, p.z) &&
      !room.rings.slice(1).some((a) => inside(a, p.x, p.z))
    )
      result = room
  }
  return result
}

export function interior(room, staged = false) {
  const key = roomKey(room)
  if (namedRoom(key)) return campusRoom(key,room.level,staged)
  if (room.code === '051' || room.code === '052') {
    const draft = room.code === '051' ? redDoor(room.base) : diningRoom()
    return staged ? draft : finishRoom(draft)
  }
  if (room.code === '017') return cahillLobby(room.stars)
  if (room.code === '032') return readingRoom()
  if (room.code === '077' && room.visit) return ramoRoom(room.stars)
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(68, 1, 0.035, 55)
  const kind = room.type,
    library = kind === 'Reading room',
    stage = kind === 'Auditorium',
    garage = kind === 'Parking deck',
    lab = kind === 'Teaching lab',
    cafe = kind === 'Café'
  const W = stage || garage ? 10 : 6 + (room.id % 3),
    D = stage ? 13 : garage ? 12 : 8 + (room.id % 3),
    H = stage ? 6 : 4
  const oak = library ? '#9d5232' : '#b47246',
    ink = '#243641',
    cream = '#fff1d8',
    accent = ['#226566', '#a14b33', '#30557a', '#806038', '#4e7058'][
      room.id % 5
    ]
  const blocks = [],
    parts = new Map()
  let seed = room.id
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function box(x, y, z, w, h, d, color, angle = 0, style = 'box') {
    if (!parts.has(style)) parts.set(style, [])
    parts.get(style).push([x, y, z, w, h, d, color, angle])
  }
  function solid(x, z, w, d) {
    blocks.push([x, z, w / 2, d / 2])
  }
  function sign(x, y, z, w, h, text, bg = ink, fg = cream, reverse = false) {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = Math.round((1024 * h) / w)
    const ctx = c.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, c.width, c.height)
    ctx.fillStyle = fg
    ctx.font = 'bold ' + Math.floor(c.height * 0.48) + 'px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 512, c.height * 0.51, 944)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    const panel = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    )
    panel.position.set(x, y, z)
    if (reverse) panel.rotation.y = Math.PI
    scene.add(panel)
  }
  const ambient = new T.HemisphereLight(0xfff6e8, 0xd8c8b5, 1.92)
  scene.add(ambient)
  const sun = new T.DirectionalLight(0xffedcc, 1.58)
  sun.position.set(-6, 9, 4)
  scene.add(sun)
  scene.background = new T.Color('#c7e2ee')
  // Paint one continuous, illustrative foothill view behind each window bank.
  const view = document.createElement('canvas')
  view.width = 2048
  view.height = 320
  const sky = view.getContext('2d')
  const blue = sky.createLinearGradient(0, 0, 0, 230)
  blue.addColorStop(0, '#86b6da')
  blue.addColorStop(1, '#fff7df')
  sky.fillStyle = blue
  sky.fillRect(0, 0, 2048, 320)
  for (const [base, color] of [
    [115, '#a2b8ca'],
    [158, '#779298'],
    [210, '#657c59'],
  ]) {
    sky.fillStyle = color
    sky.beginPath()
    sky.moveTo(0, 320)
    for (let x = 0; x <= 2080; x += 16)
      sky.lineTo(
        x,
        base +
          24 * Math.sin(x / 126 + base) +
          11 * Math.cos(x / 35) +
          14 * random(),
      )
    sky.lineTo(2080, 320)
    sky.fill()
  }
  sky.fillStyle = '#a0af67'
  sky.fillRect(0, 234, 2048, 86)
  for (let x = 30; x < 2048; x += 134) {
    sky.fillStyle = '#6f5942'
    sky.fillRect(x, 150, 8, 116)
    for (let j = 0; j < 14; j++) {
      sky.fillStyle = ['#436448', '#54774d', '#759552'][j % 3]
      sky.beginPath()
      sky.arc(
        x + random() * 86 - 43,
        180 - random() * 69,
        12 + random() * 23,
        0,
        Math.PI * 2,
      )
      sky.fill()
    }
  }
  const vista = new T.CanvasTexture(view)
  vista.colorSpace = T.SRGBColorSpace
  const windows = []
  const concrete = garage ? '#9d9d96' : cream
  for (const s of [-1, 1]) {
    box(0, H / 2, s * (D + 0.1), 2 * W + 0.4, H, 0.2, concrete)
    box(s * (W + 0.1), H / 2, 0, 0.2, H, D * 2, concrete)
    box(0, 0.12, s * (D - 0.02), 2 * W, 0.24, 0.06, oak)
    box(s * (W - 0.02), 0.12, 0, 0.06, 0.24, D * 2, oak)
    const windowHeight = 2.53, windowWidth = 2.76
    for (let z = -D + 2; z < D - 1; z += 3.4) {
      box(s * (W - 0.04), 2.06, z, 0.1, windowHeight+.17, windowWidth+.17, ink)
      const pane = new T.PlaneGeometry(windowWidth, windowHeight)
      pane.rotateY((-s * Math.PI) / 2)
      pane.translate(s * (W - 0.11), 2.06, z)
      const uv = pane.attributes.uv
      for (let i = 0; i < uv.count; i++)
        uv.setX(i, 0.5 + (s * z + (uv.getX(i) - 0.5) * windowWidth) / (2 * D + 2))
      windows.push(pane)
      box(s * (W - 0.14), 2.06, z, 0.07, windowHeight+.02, 0.07, ink)
      box(s * (W - 0.14), .72, z, 0.32, 0.1, windowWidth+.2, oak)
      box(s * (W - 0.13), 2.74, z, 0.06, 0.065, windowWidth+.14, ink)
    }
    for (let z = -D + 1.5; z < D; z += 3) {
      box(s * W * 0.52, H - 0.13, z, 2.5, 0.13, 0.32, ink)
      box(s * W * 0.52, H - 0.21, z, 2.38, 0.045, 0.24, '#fff6cb', 0, 'lit')
    }
  }
  const glass = new T.MeshBasicMaterial({ map: vista })
  scene.add(new T.Mesh(mergeGeometries(windows), glass))
  for (const pane of windows) pane.dispose()
  box(0, H + 0.12, 0, W * 2, 0.24, D * 2, concrete)
  for (let z = -D + 0.3; z < D; z += library ? 0.24 : 2)
    box(
      0,
      H - 0.05,
      z,
      2 * W,
      0.1,
      library ? 0.15 : 0.18,
      garage ? '#8e918f' : oak,
    )
  if (library) {
    for (let i = -20; i <= 20; i++) {
      const a = i * 0.055
      box(
        3.7 * Math.sin(a),
        1.9 + 2.05 * Math.cos(a),
        0,
        0.155,
        0.1,
        2 * D,
        '#d49b60',
        -a,
        'arch',
      )
    }
    for (const s of [-1, 1])
      box(s * 3.4, 2.88, 0, 0.18, 0.15, 2 * D, '#fff1c1', 0, 'lit')
  }
  // An entrance gallery with a clear route through the middle.
  if (!garage && !stage)
    for (const s of [-1, 1]) {
      const width = W - 1.7
      box(s * (W - width / 2), H / 2, D - 3, width, H, 0.18, cream)
      solid(s * (W - width / 2), D - 3, width, 0.18)
      for (let i = 0; i < 9; i++)
        box(s * (1.78 + i * 0.15), H / 2, D - 2.86, 0.08, H, 0.09, oak)
      box((s * (W + 2.9)) / 2, 1.65, D - 2.88, width - 2, 1.34, 0.08, ink)
      for (let i = 0; i < 8; i++)
        box(
          s * (3.4 + ((width - 2) * (i + 0.5)) / 8),
          1.65,
          D - 2.81,
          (width - 2) / 8,
          1.2,
          0.09,
          [accent, '#d99049', '#dfceac', '#638b87'][Math.floor(random() * 4)],
        )
    }
  for (const s of [-1, 1]) {
    box(s * 0.65, 1.25, D - 0.08, 1.29, 2.5, 0.16, ink)
    box(s * 0.65, 1.4, D - 0.18, 1.1, 1.95, 0.06, '#649096')
    box(s * 0.16, 1.1, D - 0.24, 0.06, 0.55, 0.08, '#ffe0a0')
  }
  sign(0, 2.85, D - 0.12, 1.45, 0.43, 'EXIT  →', '#19604d', '#ffffff', true)
  sign(0, H - 0.65, -D + 0.08, Math.min(10, W * 1.45), 0.82, room.name, accent)
  if (!garage && !stage) {
    box(0, 3.47, D - 3, 3.5, 1.06, 0.2, ink)
    sign(0, 3.42, D - 2.88, 3.3, 0.55, kind.toUpperCase())
  }
  function chair(x, z, color = accent, side = 1) {
    solid(x, z, 0.49, 0.5)
    box(x, 0.46, z, 0.49, 0.1, 0.48, color)
    box(x, 0.76, z + side * 0.22, 0.48, 0.55, 0.07, color)
    for (const a of [-0.19, 0.19])
      for (const b of [-0.18, 0.18])
        box(x + a, 0.22, z + b, 0.045, 0.44, 0.045, ink)
  }
  function table(x, z, w = 2.4, top = oak) {
    solid(x, z, w, 1.1)
    box(x, 0.77, z, w, 0.09, 1.1, top)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(x + a * (w / 2 - 0.12), 0.36, z + b * 0.43, 0.08, 0.73, 0.08, ink)
  }
  function shelf(x, z) {
    solid(x, z, 2.32, 0.5)
    box(x, 1.14, z, 2.32, 2.28, 0.4, oak)
    for (let y = 0.14; y < 2.1; y += 0.42) {
      box(x, y, z, 2.37, 0.05, 0.58, '#633d2c')
      for (let j = 0; j < 22; j++) {
        const h = 0.22 + random() * 0.14
        box(
          x - 1.04 + j * 0.098,
          y + h / 2 + 0.03,
          z + 0.19,
          0.089,
          h,
          0.15,
          ['#a84431', ink, '#c89947', '#e1d4af', accent][
            Math.floor(random() * 5)
          ],
        )
      }
    }
  }
  function plant(x, z) {
    solid(x, z, 0.55, 0.55)
    box(x, 0.27, z, 0.5, 0.54, 0.5, '#be663b', 0, 'pot')
    for (let j = 0; j < 12; j++)
      box(
        x + random() * 0.47 - 0.24,
        0.79 + random() * 0.43,
        z + random() * 0.47 - 0.24,
        0.3,
        0.75,
        0.32,
        j % 2 ? '#416947' : '#779954',
        random() - 0.5,
        'leaf',
      )
  }
  for (const s of [-1, 1]) {
    if (!garage) plant(s * (W - 0.82), D - 1.5)
    if (cafe || lab || library) plant(s * (W - 1.15), -D + 2)
    if (stage) {
      for (let k = 0; k < 15; k++)
        box(
          s * (5.6 + k * 0.26),
          2.52,
          -D + 1.92,
          0.22,
          4.94,
          k % 2 ? 0.42 : 0.24,
          k % 2 ? '#8e3030' : '#642332',
        )
      for (let j = 0; j < 9; j++)
        for (let k = 0; k < 10; k++)
          chair(s * (1.25 + k * 0.72), -6 + j * 1.48, '#913c32')
      box(s * 7.5, 2.5, -D + 1.2, 4, 5, 1.3, '#722638')
    } else if (garage) {
      for (let j = -8; j < 10; j += 3.2) {
        box(s * 6, 0.015, j, 6, 0.02, 0.09, '#fff2cb')
        if (random() > 0.4) {
          solid(s * 6, j + 1.45, 4, 1.85)
          box(
            s * 6,
            0.61,
            j + 1.45,
            4,
            0.8,
            1.85,
            random() > 0.5 ? accent : cream,
          )
          box(s * 6, 1.2, j + 1.45, 2.35, 0.65, 1.72, ink)
          for (const u of [-1, 1])
            for (const v of [-1, 1])
              box(
                s * 6 + u * 1.28,
                0.32,
                j + 1.45 + v * 0.86,
                0.64,
                0.64,
                0.2,
                '#242424',
              )
        }
      }
    } else {
      const x = s * (W * 0.48)
      if (library || kind === 'Common room')
        for (let i = 0; i < 2; i++) shelf(s * (1.55 + i * 2.45), -D + 0.41)
      if (library)
        for (let z = -D + 3; z < D - 4; z += 3) shelf(s * (W - 1.35), z)
      if (kind === 'Common room' || kind === 'Lounge' || kind === 'Reception') {
        for (const z of [-3, 2]) {
          box(x, 0.34, z, 2.85, 0.62, 1, accent)
          box(x, 0.78, z + 0.42, 2.85, 0.78, 0.22, accent)
          solid(x, z, 2.85, 1)
          for (const a of [-1, 1])
            box(x + a, 0.71, z, 0.47, 0.49, 0.3, '#ebc789')
          table(x, z - 1.62, 1.65)
        }
        plant(s * (W - 1.2), -D + 2)
      } else if (kind === 'Fitness room') {
        for (let z = -D + 3; z < D - 4; z += 3) {
          solid(x, z, 1.4, 2.4)
          box(x, 0.2, z, 1.3, 0.36, 2.3, ink)
          box(x, 1, z - 1, 0.12, 1.6, 0.1, ink)
          box(x, 1.5, z - 1, 1, 0.56, 0.12, accent)
          for (const a of [-1, 1]) box(x + a * 0.6, 1, z, 0.06, 0.06, 2, ink)
        }
      } else
        for (let z = -D + 4; z < D - 4; z += library ? 3.6 : 3.15) {
          table(x, z, cafe ? 1.6 : 2.65, lab ? '#dce5e1' : oak)
          for (const f of [-1, 1]) {
            if (!lab && !cafe)
              chair(x + f * 0.67, z + 0.9, library ? oak : accent)
            else chair(x, z + f * 0.94, accent, f)
            if (library) chair(x + f * 0.67, z - 0.9, oak, -1)
          }
          if (lab || kind === 'Workshop') {
            box(x, 0.98, z, 0.08, 0.38, 0.08, ink)
            box(x, 1.3, z, 1, 0.6, 0.1, ink)
            box(x, 1.3, z + 0.06, 0.91, 0.51, 0.02, '#154051')
            for (let i = 0; i < 18; i++)
              box(
                x - 0.41 + i * 0.048,
                1.28 + 0.15 * Math.sin(i * 0.7),
                z + 0.08,
                0.04,
                0.045,
                0.01,
                '#78ffd3',
                0,
                'lit',
              )
            for (let i = 0; i < 3; i++)
              box(
                x + 0.69 + i * 0.15,
                0.95,
                z,
                0.1,
                0.27,
                0.1,
                accent,
                0,
                'pot',
              )
          } else if (library) {
            box(x, 1.07, z, 0.045, 0.52, 0.045, ink)
            box(x, 1.32, z, 0.64, 0.15, 0.2, '#ffedb0', 0, 'lit')
            box(x - 0.65, 0.838, z, 0.4, 0.04, 0.29, accent)
          } else if (cafe) {
            box(x, 0.93, z, 0.17, 0.24, 0.17, cream, 0, 'pot')
            box(x, 2.95, z, 0.026, 2.1, 0.026, ink)
            box(x, 1.98, z, 0.68, 0.23, 0.68, oak, 0, 'pot')
            box(x, 1.86, z, 0.5, 0.045, 0.5, '#ffeab9', 0, 'lit')
          }
        }
    }
  }
  if (stage) {
    solid(0, -D + 2.1, 2 * W, 4.2)
    box(0, 0.32, -D + 2.1, 2 * W, 0.64, 4.2, oak)
    sign(0, 2.96, -D + 0.22, 8, 2.94, 'Caltech', '#f4ecdc', '#de6328')
    box(-2, 1.25, -D + 3, 0.96, 1.23, 0.7, oak)
  } else if (cafe || kind === 'Reception') {
    table(0, -D + 1.7, 7)
    box(0, 0.42, -D + 1.7, 6.9, 0.77, 1, accent)
    for (let i = -8; i <= 8; i++)
      box(i * 0.39, 0.41, -D + 2.22, 0.055, 0.8, 0.04, oak)
    if (cafe)
      for (const x of [-2, 2]) {
        box(x, 1.11, -D + 1.7, 1, 0.58, 0.58, ink)
        for (let i = -1; i <= 1; i++)
          box(x + i * 0.22, 1.5, -D + 1.7, 0.17, 0.22, 0.17, cream, 0, 'pot')
      }
    sign(
      0,
      2,
      -D + 0.1,
      4,
      0.8,
      cafe ? 'COFFEE    /    TEA    /    PASTRIES' : 'WELCOME',
    )
  } else if (lab || kind === 'Seminar room' || kind === 'Workshop') {
    sign(
      0,
      1.82,
      -D + 0.1,
      5,
      1.65,
      '∫ f(x) dx      ·      ∇ × E = −∂B/∂t',
      '#23483f',
    )
  } else if (!library && !garage && kind !== 'Common room')
    sign(0, 1.75, -D + 0.12, 4, 1.6, 'CALTECH   /   PASADENA', ink)
  // Bake contact shadows into a single floor texture.
  const floor = document.createElement('canvas')
  floor.width = floor.height = 1024
  const ctx = floor.getContext('2d')
  ctx.fillStyle = garage
    ? '#999993'
    : library
      ? '#596a66'
      : stage
        ? '#754d40'
        : '#d8c6ae'
  ctx.fillRect(0, 0, 1024, 1024)
  ctx.scale(512 / W, 512 / D)
  ctx.translate(W, D)
  ctx.fillStyle = '#432b1919'
  for (let z = -D; z < D; z += .5) ctx.fillRect(-W, z, 2 * W, 0.014)
  if (!garage) {
    ctx.fillStyle = stage ? '#a85145' : library ? '#365055' : accent
    ctx.fillRect(-1, -D + 4, 2, 2 * D - 7)
    ctx.fillStyle = '#e7bc80'
    for (const side of [-1, 1])
      ctx.fillRect(side * 0.9, -D + 4, 0.028, 2 * D - 7)
    for (let z = -D + 4; z < D - 3; z += 0.12) {
      ctx.fillStyle = '#ffffff0a'
      ctx.fillRect(-1, z, 2, 0.04)
    }
  }
  for (let i = 0; i < 30; i++) {
    ctx.fillStyle = '#44230008'
    ctx.fillRect(-W + i * 0.025, -D, 0.025, 2 * D)
    ctx.fillRect(W - i * 0.025, -D, 0.025, 2 * D)
  }
  ctx.shadowColor = '#26190399'
  ctx.shadowBlur = 14
  ctx.fillStyle = '#38241230'
  for (const [x, z, w, d] of blocks) ctx.fillRect(x - w, z - d, w * 2, d * 2)
  const map = new T.CanvasTexture(floor)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({ map })
  const ground = new T.Mesh(new T.PlaneGeometry(W * 2, D * 2), mat)
  ground.rotation.x = -Math.PI / 2
  scene.add(ground)
  for (const [style, items] of parts) {
    const geo =
      style === 'leaf'
        ? new T.SphereGeometry(0.5, 7, 5)
        : style === 'pot'
          ? new T.CylinderGeometry(0.5, 0.39, 1, 12)
          : new T.BoxGeometry()
    const mesh = new T.InstancedMesh(
      geo,
      style === 'lit' ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      items.length,
    )
    const obj = new T.Object3D()
    items.forEach(([x, y, z, w, h, d, color, angle], i) => {
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.z = angle
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)
      mesh.setColorAt(i, new T.Color(color))
    })
    scene.add(mesh)
  }
  return {
    scene,
    cam,
    // Keep the fixtures warm at night while the illustrated foothills fade.
    light(day) {
      ambient.intensity = 1.24 + 0.68 * day
      sun.intensity = 0.37 + 1.21 * day
      glass.color.setRGB(0.022 + 0.978 * day, 0.044 + 0.956 * day, 0.095 + 0.905 * day)
      mat.color.setRGB(0.6 + 0.4 * day, 0.5 + 0.5 * day, 0.41 + 0.59 * day)
    },
    start: D - 1.1,
    exit: D - 0.52,
    blocked: (x, z) =>
      Math.abs(x) > W - 0.35 ||
      Math.abs(z) > D - 0.32 ||
      blocks.some(
        ([a, b, w, d]) =>
          Math.abs(x - a) < w + 0.23 && Math.abs(z - b) < d + 0.23,
      ),
    dispose() {
      for (const m of scene.children)
        if (m.isMesh) {
          m.dispose?.()
          m.geometry.dispose()
          m.material.map?.dispose()
          m.material.dispose()
        }
    },
  }
}

// A few directory destinations share a footprint or sit beneath the field.
// Some buildings share a number (Baxter and Ramo, Keck and Tolman-Bacher).
// Preserve the exact directory object so a card button can follow the
// current doorway even when several wings have the same name and number.
export function entryVisit(visits, room) {
  if (!room?.code) return
  return room.visit ?? visits.find((v) => v.code === room.code && v.name === room.name)
    ?? visits.find((v) => v.code === room.code)
}

export function catalog(buildings, visits) {
  const list = roomList(buildings)
  for (const v of visits) {
    if (!v.code) continue
    if (list.some((r) => r.code === v.code) && !/^Ramo/i.test(v.name)) continue
    list.push({
      name: v.name,
      code: v.code,
      id: list.length + 1,
      type: roomType(v),
      visit: v,
    })
  }
  if (list.some(r => r.code === '061')) {
    list.push({
      code: '061',
      variant: 'einstein',
      name: 'Einstein Suite · Athenaeum',
      type: namedRoom('einstein'),
      id: list.length + 1,
    })
  }
  return list
}
