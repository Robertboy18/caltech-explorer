import { pavilion as diningPlan } from '../world/bechtel/pavilionPlan'
import { bechtelSpaces } from '../world/bechtel/bechtelRooms'
import { hameetmanSpaces } from '../world/hameetman/hameetmanRooms'
import { fairchildRoom } from '../world/fairchild/fairchildRoom'
import { einstein, feynman } from '../world/other/historyRooms'
import { mooreLab } from '../world/moore/mooreLab'
import * as T from 'three'
import { roomKit, painted, polishedFloor } from './roomKit'
import { galleryFinishes } from '../world/galcit/galcitGallery'
import { flemingLounge } from '../world/fleming/flemingLounge'
import { hallWidth, hallDepth } from '../world/fleming/flemingPlan'
import { dabneySpaces } from '../world/dabney/dabneyLibrary'
import { averySpaces } from '../world/avery/averyLibrary'
import { techSpaces } from '../world/hall/techHub'
import { lloydSpaces } from '../world/houses/lloydDining'
import { castSpaces } from '../world/galcit/castLobby'
import { libraryScreens } from '../engine/windowScreens'
import { libraryFinishes } from '../world/dabney/dabneyFittings'
import { seating } from '../gameplay/seating'
import { lounge, treehouse, studyNook, gatesThomas } from './studySpaces'
import { gates, dabney, gutenberg } from './historicRooms'
import { lecture, auditorium } from '../world/lectures/lectureRooms'
import { feynmanHall } from '../world/lectures/feynmanHall'
import { lectureTiers } from '../world/lectures/lectureTiers'
import { weddingCake } from '../world/beckman/beckmanStage'
import { halfWidth, halfDepth } from '../world/beckman/beckmanPlan'
import { brown, studio, workshop } from './workRooms'
import { chen, jorgensen, keck, guggenheim } from './atriums'
import { schlinger, mudd, linde, morgan, church } from './academicRooms'
import { lloyd, venerable, fleming, blacker, pageHall } from '../world/houses/houseRooms'
import { bechtel, athenaeum, broadCafe } from './diningSpaces'
import { avery } from '../world/avery/averyDining'

// Local metres. Width and depth are half extents. These are visual estimates,
// never survey dimensions. Keep an open path from the entrance at +z.
const plans = {
  '047': ['Feynman’s office · Historical reconstruction', 2.83, 2.97, 3.058, feynman, '#9d896e'],
  einstein: ['Einstein Suite · Restored parlor', 2.63, 3.65, 3.12, einstein, '#c8b8a1'],
  '093': ['Moore · Marandi optics lab', 4.27, 4.88, 3.05, mooreLab, '#d7d6ce'],
  '001': ['Brown Gym court', 11.6, 15, 9.5, brown, '#c18c50'],
  '009': ['Academic Media control room', 4.6, 5.1, 3.1, studio, '#333845'],
  '014': ['Bechtel dining pavilion', diningPlan.halfWidth, 10, 4.7, bechtel, '#a89e91'],
  '018': ['Chen atrium', 7.9, 12, 8.6, chen, '#d6d2c7'],
  '020': ['Schlinger laboratory corridor', 3.1, 10.4, 3.25, schlinger, '#bdab86'],
  '023': ['North Mudd library', 6.2, 7.3, 4.8, mudd, '#ae7843'],
  '024': ['Linde heliostat lounge', 4.7, 6, 4.6, linde, '#ad7c51'],
  '027': ['Morgan Library', 5.4, 7.6, 6, morgan, '#a56e3d'],
  '029': ['Church vaulted corridor', 1.9, 14.6, 4.25, church, '#925843'],
  '033E': ['Feynman Lecture Hall · East Bridge 201', 6.68, lectureTiers['033E'].d, 6.9, feynmanHall, '#d1bca0'],
  '045': ['Guggenheim balloon gallery', 5.8, 7.6, 6.85, guggenheim, '#cac4b4'],
  '046': ['Von Kármán lecture hall', 5.7, lectureTiers['046'].d, 4.9, auditorium, '#9c9893'],
  '053': ['Page House entry hall · Illustration', 1.9, 5, 2.9, pageHall, '#4a4440'],
  '054': ['Lloyd billiards room', 4.85, 5.8, 3.46, lloyd, '#545050'],
  '055': ['Venerable House hallway', 1.68, 10, 2.7, venerable, '#49505d'],
  '057': ['Fleming dining room', hallWidth, hallDepth, 5.7, k => flemingLounge(k, fleming(k)), '#978271'],
  '060': ['Blacker House hallway', 1.53, 10.4, 2.69, blacker, '#39383a'],
  '061': ['Athenaeum dining room', 7.8, 10.5, 6.85, athenaeum, '#702b37'],
  '076': ['BBB lecture hall', 7.5, lectureTiers['076'].d, 6.2, auditorium, '#898786'],
  '077': ['Baxter lecture hall', 7.8, lectureTiers['077'].d, 6.75, auditorium, '#898886'],
  '080': ['Jorgensen Earth gallery', 6.8, 10.6, 7.6, jorgensen, '#e5dfd2'],
  '085': ['Central Engineering workshop', 6.2, 10.6, 6.6, workshop, '#908d81'],
  '096': ['Broad 100', 5.9, lectureTiers['096'].d, 3.82, auditorium, '#853e32'],
  '096C': ['Café at Broad', 5.5, 7, 3.65, broadCafe, '#aea49c'],
  '099': ['Avery dining room', 5.7, 8.55, 8.1, avery, '#887862'],
  127: ['Keck Center reception', 5.4, 8.5, 3.6, keck, '#91887b'],
  '016': ['Annenberg Treehouse', 4.6, 4.7, 3.6, treehouse, '#757c7b'],
  '019': ['Resnick timber lounge', 4.2, 6.5, 4.1, lounge, '#928e86'],
  '021': ['Gutenberg Library', 3.7, 5.4, 3.25, gutenberg, '#535453'],
  '026': ['Gates Annex Library', 4.1, 5.2, 5, gates, '#744732'],
  '037': ['Linde Hall study nook', 4.6, 5.3, 3.45, studyNook, '#b5ada0'],
  '040': ['Dabney Hall east wing', 5.15, 9.4, 8.2, dabney, '#ae8661'],
  '044': ['Gates–Thomas lounge', 5.5, 6.8, 3.8, gatesThomas, '#9a9387'],
  '072': ['Noyes lecture hall', 7, lectureTiers['072'].d, 7.5, lecture, '#757471'],
  '074': ['Beckman Institute Auditorium', 8.3, lectureTiers['074'].d, 6.25, lecture, '#827973'],
  '091': ['Beckman Auditorium', halfWidth, halfDepth, 14.3, weddingCake, '#794237'],
}

// A hemisphere's ground colour is what lights a ceiling. Only rooms whose real
// ceiling is timber or gilt keep the tan bounce; plaster stays near white.
const warmCeilings = [
  '001', '014', '016', '019', '023', '024', '026', '027', '040', '057', '061', '080', '091',
]

export const namedRoom = (code) => code === '043' ? 'Fairchild · Reading room' : plans[code]?.[0]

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

const extraRooms = {
  '014': bechtelSpaces, '032': techSpaces, '040': dabneySpaces, '046': castSpaces,
  '051': hameetmanSpaces, '054': lloydSpaces, '099': averySpaces,
}

export function campusRoom(code,level,staged,footprints) {
  if (code === '043') return fairchildRoom(level,staged)
  const detail = extraRooms[code]?.[level]
  const [title, w, d, h, build, color] = detail ?? plans[code]
  const seed = { '096C': 960, einstein: 1931, '033E': 33201 }[code] ?? Number(code)
  const kit = roomKit(31415 + seed,
    code === '045' ? { finishes: galleryFinishes } :
    code === '040' && detail ? { finishes: libraryFinishes } : undefined)
  const { box, scene, blocked, seats, random } = kit
  const open = code === '016' || code === '019'
  const pavilion = code === '014' && !detail
  const dayPanes = []
  const props = { ...kit, code, w, d, h, dayPanes, footprints }
  // The Athenaeum's end walls are mustard, around gold damask on the flanks.
  const wall = code === '074' ? '#99979a' : code === '093' ? '#faf8ef' :
    code === '001' ? '#d1dce9' : code === '061' ? '#dcb13c' : '#e3dbce'
  // Front glazing in both lounges, plus a second bank on the long side of Resnick.
  // Hameetman's upper landing supplies a return around a glazed opening.
  // Fleming supplies the pierced wall shared with its lounge.
  const tower = code === '032' // a through lobby, glazed on both faces
  const cast = code === '046' && level === 1
  if (!(code === '051' && level === 9) && code !== '057' && !tower)
    box(0, h / 2, d + 0.1, w * 2 + 0.4, h, 0.2, wall)
  if (!open && !pavilion && !tower && (code !== '099' || detail)) box(0, h / 2, -d - 0.1, w * 2 + 0.4, h, 0.2, wall)
  for (const s of [-1, 1]) {
    // The Linde conference glazing includes both of its opaque returns.
    if (pavilion || tower || cast || (s === -1 && code === '019') || (s === 1 && (code === '037' || code === '016'))) continue
    // Guggenheim supplies its own recessed observation bay on the right.
    if (!(s === 1 && code === '045')) box(s * (w + 0.1), h / 2, 0, 0.2, h, d * 2, wall)
    box(s * (w - 0.02), 0.075, 0, 0.05, 0.15, d * 2, '#4b4038')
  }
  // Annenberg builds a stairwell opening in its ceiling.
  if (code !== '016' && !tower && !cast) box(0, h + 0.08, 0, w * 2, 0.16, d * 2, open ? '#796348' : wall)
  const features = build(props) ?? {}
  if (!features.customDoor) threshold(props, features.rise?.(d) ?? 0)
  const windows = dayPanes.map(({ position: p, geometry: g, rotation: r }) =>
    [p.x, p.y, p.z, g.parameters.width, g.parameters.height, r.y])
  for (const {min, max} of features.panes ?? []) {
    windows.push([(min.x+max.x)/2, (min.y+max.y)/2, (min.z+max.z)/2,
      max.x-min.x, max.y-min.y, 0])
  }
  if (open) windows.push([0, h / 2, -d, w * 2, h, 0])
  if (code === '019') windows.push([-w, h / 2, 0, d * 2, h, Math.PI / 2])
  if (features.eastBay) windows.push([w, h / 2, features.eastBay / 2 - d, features.eastBay, h, -Math.PI / 2])
  const materials = kit.finish(kit.assembly, windows)
  const skylight = materials.find((m) => m.name === 'skylight')
  const carpet = features.carpet || (code === '051' && level >= 3 && level <= 7) ||
    (code === '046' && !cast) || (code === '054' && !detail) || [
    'einstein',
    '009',
    '016',
    '021',
    '055',
    '060',
    '061',
    '072',
    '074',
    '076',
    '077',
    '091',
  ].includes(code)
  // An adjoining room can share the floor, its reflected view and all
  // furniture contacts without another render target.
  const area = features.extent ?? [-w, -d, 2 * w, 2 * d]
  const floor = polishedFloor(kit, ...area, {
    ramp: features.ramp,
    resolution: [768, 1024],
    reflectionSize: [320, 192],
    roughness: 2,
    color: carpet ? undefined : color,
    paint(c) {
      if (carpet && !features.carpet) {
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
    ...features.floor,
  })
  const warm = ['einstein', '023', '024', '026', '027', '040', '057', '061', '091'].includes(code)
  // Other floors of a timber building are ordinary plaster.
  // The Athenaeum's gilt ceiling is warmly lit from below by its pendants.
  const bounce = code === '061' ? 0xffdc9c :
    !detail && warmCeilings.includes(code) ? 0xd0ad91 : 0xe4e0da
  const sky = new T.HemisphereLight(warm ? 0xffe9ca : 0xfff8f0, bounce)
  if (skylight) sky.groundColor.set('#fcfaf8')
  if (code === '093') sky.groundColor.set('#fbf8f1')
  const sun = new T.DirectionalLight(open ? 0xfff5e0 : 0xffebd0)
  sun.position.set(-6, 6, -4)
  scene.add(sky, sun)
  scene.background = new T.Color('#bfccd4')
  // Furniture blocks motion at floor level. A label ray can go over it,
  // but never through the room boundary or a full-height partition.
  const outside = features.outside ?? ((x, z) => Math.abs(x) > w - 0.35 || Math.abs(z) > d - 0.32)
  const barrier = (x, z, height) => outside(x, z, height) ||
    Boolean(features.blocked?.(x, z)) || blocked(x, z, height)
  return {
    title,
    scene,
    cam: new T.PerspectiveCamera(68, 1, 0.035, 75),
    fieldOfView: (aspect) => 68 + 14 * (1 - T.MathUtils.smoothstep(aspect, 0.42, 1.05)),
    exhibit: features.exhibit,
    display: features.display,
    windows: features.panes ? { panes: features.panes, screens: libraryScreens(kit.assembly) }
      : open ? { w, d, h, eastBay: features.eastBay } : undefined,
    seating: seating(seats),
    start: d - 1.2,
    exit: d - 0.53,
    exitZone: features.exitTo ? undefined : features.exitZone ?? [0, d - 0.53, 1.2],
    // A room with more than one door says which one is being walked out of.
    exitTo: features.exitTo,
    leaveAt: features.leaveAt,
    court: features.court,
    northSpawn: features.northSpawn,
    stair: features.stair,
    spawn: { x: 0, z: d - 1.2, ...features.spawn },
    eyeHeight: features.rise && ((x, z) => features.rise(z, x) + 1.66),
    blocked: (x, z) => barrier(x, z, 0),
    blocksLabel: barrier,
    blocksLabelRay: features.blocksLabelRay,
    light(day, low, dir = [0, 1, 0]) {
      if (features.windowless) day = .31
      kit.field.roomDay.value = day
      if (skylight) skylight.color.setScalar(0.09 + 0.91 * day)
      sky.intensity = code === '093' ? 2.08 : 1.14 + day * (open ? 0.83 : 0.52) + (features.fill ?? 0)
      sun.intensity = 0.64 + day * (open ? 1.56 : 0.91)
      floor.update(day, low || carpet, dir)
      for (const pane of dayPanes) pane.material.color.setScalar(0.095 + 0.905 * day)
      features.light?.(day)
    },
    dispose: kit.dispose,
  }
}
