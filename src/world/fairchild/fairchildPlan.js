// Caltech Library's first, second and third floor plans, normalized to the
// simulator footprint. Local metres, +x east and -z north on the lower floors.
// Keep the original reading room coordinates (facing south from the north
// lounge) so old links, seats and multiplayer poses still share one frame.
const turn = Math.PI / 2
export const libraryFloors = [
  { level: 0, key: '043-b', title: 'Basement', detail: 'Journals and window study' },
  { level: 1, key: '043-1', title: 'Service desk', detail: 'Quiet study, returns and printers' },
  { level: 2, key: '043-2', title: 'Stacks', detail: 'Collections, carrels and silent study' },
  { level: 3, key: '043', title: 'Reading room', detail: 'Silent study under the cherry vault' },
]

export const libraryOrigin = { x: 45.48, z: 39.27 }
// The lower reading area projects beneath the terrace. Locate the inside
// face from the three glazed bays, rather than scaling the diagram twice.
export const lowerWindows = {
  wall: 12.63,
  edge: 4.73,
  centers: [-3.1, 0, 3.1],
  width: 2.86,
  sill: 1.38,
  top: 2.9,
}
export const vaultOffset = 6.35
// Approximate register of the two long elevations. Both the indoor
// apertures and their outside frames follow these offsets from the doors.
export const librarySlab = [-2.16, 1.44, 5.17, 8.78]
export const libraryBays = [7.65, 13.13, 18.61]
export function libraryWindows(level, side) {
  const windows = []
  const add = (z, width, columns = 4, door = false) => windows.push({ z, width, columns, door })
  if (level === 1) add(0, 2.62, 2, true)
  else if (level === 2) add(0, 2.25)
  else if (side > 0) add(0, 2.92, 6)
  for (const s of [-1, 1]) {
    const wide = side > 0 && level !== 3
    add(3.12 * s, wide ? 1.99 : 1.19, wide ? 4 : 2)
    for (const bay of libraryBays) {
      if (level === 3) for (const j of [-1, 0, 1]) add(s * bay + j * 1.339, 1.054, 2)
      else add(s * bay, 1.98)
    }
  }
  return windows.sort((a, b) => a.z - b.z)
}
// Shared by the exterior and the room flight survey. The arch itself
// has deeper haunches in the scene than this central clearance.
export const libraryArch = { x: 36.665, spring: 2.287, rise: 1.127, radius: 1.296, depth: 0.962, head: 4.543 }
export const westFloor = -0.33, eastFloor = -0.65
export function libraryOverhangs(box) {
  const { z } = libraryOrigin
  box(53.426, z, 0.571, 2.941, 0, eastFloor + 3.508, eastFloor + 3.732)
  box(53.374, z, 0.489, 9.183, 0, eastFloor + 7.2125, eastFloor + 8.1975)
  box(37.19, z, 1.271, 2.748, 0, westFloor + 4.421, westFloor + 7.12)
  box(37.17, z, 1.33, 4.015, 0, westFloor + 6.964, westFloor + 7.295)
  box(36.641, z, 0.06, 4.014, 0, westFloor + 7.295, westFloor + 8.173)
}

export const fairchildDoors = {
  main: { x: 55.1, z: libraryOrigin.z, yaw: turn, pitch: -0.052 },
  west: { x: 35.84, z: libraryOrigin.z, yaw: -turn, pitch: -0.052 },
}

export function libraryEntry({ x, z }) {
  if (Math.abs(z - libraryOrigin.z) > 1.12) return
  if (x >= 53 && x <= 56.4) return 'main'
  if (x >= 34.58 && x <= 38) return 'west'
}

export function libraryExit({ x, z }) {
  if (Math.abs(z) <= 1.04 && Math.abs(x) >= 6.92) return fairchildDoors[x < 0 ? 'west' : 'main']
}

export function planPoint(level, x, z) {
  return level === 3 ? [-x, -z - vaultOffset] : [x, z]
}

export function transferAt(level, here) {
  const [x, z] = planPoint(level, here.x, here.z)
  if (Math.abs(x) < 2 && z > 2.42 && z < 4.51) return 'stairs'
  if (x < -2.16 && x > -4.17 && z > 9.92 && z < 12.6) return 'lift'
  if (x > 5.41 && z < -14.926) return 'north'
}

export function libraryArrival(level, door, via) {
  if (!via) {
    if (level === 1) {
      const side = door === 'west' ? -1 : 1
      return { x: side * 5.89, z: 0, yaw: -side * turn, pitch: -0.054 }
    }
    if (level === 3) return { x: 0, z: 9.54, yaw: 0, pitch: 0.074 }
  }
  // Face the open aisle on exit, clear of the stair enclosure and the
  // returning lift wall. All four floors use the same plan coordinates.
  const [u, v, yaw] =
    via === 'lift'
      ? [-3.48, 11.16, Math.PI / 18]
      : via === 'north'
        ? [6.42, -15.37, -4 * Math.PI / 9]
        : [0, 3.46, 0]
  const [x, z] = planPoint(level, u, v)
  return { x, z, yaw: level === 3 ? yaw + Math.PI : yaw, pitch: level === 3 ? 0.068 : -0.038 }
}

export function libraryGoal(level) {
  if (level === 0) return { name: 'Window study', position: [7.85, 0.22], face: turn }
  if (level === 1) return { name: 'Service desk', position: [-5.41, 0.5], face: Math.PI }
  if (level === 2) return { name: 'Stacks', position: [0, -4.58], face: turn }
  return { name: 'Reading tables', position: [0.12, 3.13] }
}
