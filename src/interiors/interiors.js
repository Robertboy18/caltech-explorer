import { atGatesLanding, gatesPlan } from '../world/gates/gatesStairs'
import { nearMooreDoor } from '../world/moore/mooreSouthPlan'
import { libraryEntry } from '../world/fairchild/fairchildPlan'
import { porchHouse, porchDoor, pageCourt } from '../world/houses/northPorch'
import { byHouseEntrance } from '../world/houses/housePortals'
import { diningEntry } from '../world/browne/brownePlan'
import { atPatio } from '../gameplay/cafe'
import { atRamoDoor } from '../world/baxter/ramoPlan'
import { redDoor } from '../world/hameetman/redDoor'
import { finishRoom } from './roomCache'
import { cahillLobby } from '../world/cahill/cahillLobby'
import { atCahillDoor } from '../world/cahill/cahillPlan'
import { ramoRoom } from '../world/baxter/ramoRoom'
import { readingRoom } from '../world/hall/readingRoom'
import { hasInterior } from '../map/photoCatalog'
import { bounds, inside } from '../gameplay/geo'
import { diningRoom } from '../world/browne/diningRooms'
import { roomKey } from './roomKey'
import { campusRoom, namedRoom } from './campusRooms'
import { hall, northLandingZ } from '../world/hall/hallPlan'

// Caltech Hall's two west ends. Its other faces have no usable door.
const atHallDoor = (p) =>
  Math.abs(p.x - hall.doorX) <= 2 &&
  (p.x - hall.doorX) ** 2 + Math.min((p.z - hall.terrace[1]) ** 2, (p.z - northLandingZ) ** 2) <= 4

// Preserve all building IDs, including exterior-only stops.
export function roomType({ name = '', code }) {
  if (code === '003') return 'Braun Gym'
  if (code === '017') return 'Astronomy lobby'
  if (code === '032') return 'Reading room'
  if (code === '043') return 'Library · Four floors'
  const title = namedRoom(roomKey({ code, name }))
  if (title) return title
  if (code === '052') return 'Historic dining hall'
  if (code === '051') return 'Café'
  if (roomKey({ code, name }) === 'ramo') return 'Auditorium'
  return 'Exterior only'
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
  if (atHallDoor(p)) return list.find(room => room.code === '032')
  if (pageCourt(p)) return list.find(room => room.code === '053')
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
    if (room.code === '051' || room.code === '052' || room.code === '017' || room.code === '043' || room.code === '032') continue
    // The west court's stacked doors lead to residential corridors.
    // Keep map visits available without offering dining through these doors.
    if (room.code === '014' && p.x>=35.6 && p.x<=57.6 && p.z>=-291 && p.z< -286) continue
    if (!room.bounds) continue
    if (room.code === '077' && p.z > -39) continue
    // Do not offer the north door from below the guard or through a return.
    if (room.code === '024' && p.z < 127.77 &&
      (p.z < 125 || p.x < -157.4 || p.x > -154.25)) continue
    if (room.code === '093' && !nearMooreDoor(p)) continue
    const [l, t, r, d] = room.bounds
    if (p.x < l - 6 || p.x > r + 6 || p.z < t - 6 || p.z > d + 6) continue
    // On the west wall the six-metre proximity check reaches through
    // the stair guard and all the way down to the pond-side pavement.
    if (room.code === '044' && p.x < gatesPlan.east && p.z <= d &&
        !atGatesLanding(p.x, p.z)) continue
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
  if (!hasInterior(room)) return
  const key = roomKey(room)
  if (namedRoom(key) || (key === '051' && room.level > 0)) return campusRoom(key,room.level,staged)
  if (key === '032' && room.level === 1) return campusRoom(key,1,staged,room.footprints)
  if (room.code === '051' || room.code === '052') {
    const draft = room.code === '051' ? redDoor(room.base) : diningRoom()
    return staged ? draft : finishRoom(draft)
  }
  if (room.code === '017') return cahillLobby(room.stars)
  if (room.code === '032') return readingRoom()
  if (key === 'ramo') return ramoRoom(room.stars)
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
