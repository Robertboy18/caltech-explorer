import { foyerLights } from './libraryLights'
import { Color, DirectionalLight, HemisphereLight, MathUtils, PerspectiveCamera } from 'three'
import { mobileBoard, seminarRooms } from './fairchildStudy'
import { lowerStudy } from './fairchildBasement'
import { libraryFloor } from './fairchildFloor'
import { libraryScreens } from '../../engine/windowScreens'
import { seating } from '../../gameplay/seating'
import { lightweight } from '../../engine/quality'
import { roomKit, warmRoom } from '../../interiors/roomKit'
import { finishRoom } from '../../interiors/roomCache'
import { fairchild } from '../../interiors/historicRooms'
import {
  readingCarrels,
  wovenBack,
  bookFinish,
  lampFinish,
  serviceFloor,
  stackFloor,
} from './fairchildFittings'
import { envelope, onPlan } from './fairchildFrame'
import {
  lowerWindows,
  libraryArrival,
  libraryExit,
  libraryFloors,
  planPoint,
  vaultOffset,
} from './fairchildPlan'

function lighting(frame) {
  const { level, box } = frame
  if (level === 0) return
  const reading = level === 3
  if (level === 1) foyerLights(frame)
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 1; i++) {
      const z = 3.08 * i
      box(5.96 * s, reading ? 2.713 : 3.28, z, 0.21, 0.045, 1.58, '#fff9e0', 'light')
    }
  }
  if (reading) return
  // Recessed strip fixtures above the shelving, including the cross aisles.
  for (const x of [-3.24, 0, 3.24]) {
    for (let i = -7; i <= (level === 1 ? 1 : 9); i++) {
      if (i >= 2 && i < 8) continue
      if (level === 1 && i >= -2) continue
      const z = i * 2.008 - 0.715
      box(x, 3.319, z, 1.952, 0.052, 0.36, '#938c7d')
      box(x, 3.291, z, 1.89, 0.026, 0.32, '#fff7dd', 'light')
    }
  }
  for (let x = -6.4; x < 7; x += 1.28) box(x, 3.328, -6.3, 0.018, 0.03, 21.2, '#b8af9c')
  for (let z = -16.5; z <= 4.45; z += 0.64) box(0, 3.328, z, 14.71, 0.03, 0.014, '#c4bbaa')
}

// Retain only the occupied floor. The uppermost room has its own local
// coordinate system to preserve shared views from before the other floors.
export function fairchildRoom(level = 3, staged = false) {
  const draft = furnish(level)
  return staged ? draft : finishRoom(draft)
}

function* furnish(level) {
  const kit = roomKit(43000 + level, {
    finishes: { weave: wovenBack, spines: bookFinish, litOak: lampFinish },
  })
  let room
  try {
    const frame = onPlan(kit, level),
      reading = level === 3
    const windows = envelope(frame)
    lighting(frame)
    yield
    if (level === 0) lowerStudy(kit, frame)
    else if (reading) {
      fairchild({ ...kit, d: 11, h: 6.1 })
      seminarRooms(kit, frame)
      readingCarrels(kit)
      mobileBoard(kit.fixture(6.836, 11.835, -Math.PI / 2))
    } else if (level === 1) {
      serviceFloor(kit, frame)
      mobileBoard(kit.fixture(-3.819, -5.442, 0.232))
    } else stackFloor(kit, frame)
    yield
    // The wall panes are thin along x, including the basement's projecting
    // bay. Reuse their transformed limits so light and view agree upstairs.
    kit.finish(kit.assembly, windows.map(({ min, max }) => [
      (min.x + max.x) / 2, (min.y + max.y) / 2, (min.z + max.z) / 2,
      max.z - min.z, max.y - min.y, Math.PI / 2,
    ]))
    yield
    room = finish(kit, level, windows)
    return room
  } finally {
    if (!room) kit.dispose()
  }
}

function finish(kit, level, windows) {
  const { scene } = kit
  const floor = libraryFloor(kit, level, windows)
  const sky = new HemisphereLight(0xfff7ef, 0xc1b09f)
  const sun = new DirectionalLight(0xfff3e1)
  sun.position.set(-6, 6, -4)
  scene.add(sky, sun)
  scene.background = new Color('#afc5ca')
  const info = libraryFloors[level]
  const cam = new PerspectiveCamera(68, 1, 0.035, 75)
  return {
    title: 'Fairchild · ' + info.title,
    scene,
    level,
    libraryKey: info.key,
    cam,
    warm(renderer, prepareModel) {
      if (!prepareModel) return warmRoom(renderer, scene, cam)
      return warmRoom(renderer, scene, cam, undefined, {
        prepareModel: (model, target, view) => {
          prepareModel(model, target, view)
          this.linkedLow = lightweight(renderer.domElement.dataset.quality)
        },
      })
    },
    windows: {
      panes: windows,
      level,
      offset: level === 3 ? vaultOffset : 0,
      screens: libraryScreens(kit.assembly),
    },
    fieldOfView: (aspect) => 68 + 14 * (1 - MathUtils.smoothstep(aspect, 0.42, 1.05)),
    maxStride: 0.09,
    seating: seating(kit.seats),
    spawn: libraryArrival(level, 'main'),
    exitTo: level === 1 ? libraryExit : undefined,
    blocked(x, z) {
      const [u, v] = planPoint(level, x, z)
      return (
        u < -7.12 ||
        u >
          (level === 0 && Math.abs(v) < lowerWindows.edge - 0.35
            ? lowerWindows.wall - 0.36
            : 7.12) ||
        v < -20.62 ||
        v > (level === 1 ? 14.59 : 20.62) ||
        kit.blocked(x, z)
      )
    },
    light(day) {
      kit.field.roomDay.value = day
      sky.intensity = 1.08 + day * 0.43
      sun.intensity = 0.606 + day * 0.957
      floor(day)
    },
    dispose: kit.dispose,
  }
}
