import { porchHouse, officeDoor } from './northPorch'
import { cannonSite } from './fleming'
import { cafeView, courtyardView, windowDelay } from './cafeView'
import { cahillWindows } from './cahillLobby'
import { atCahillDoor, cahillEntry, cahillLanding } from './cahillPlan'
import { diningEntry, westLanding, northLanding } from './brownePlan'
import { hallView, diningView, loungeView } from './hallView'
import { atRamoDoor, ramoDoors } from './ramoPlan'
import { ramoLanding } from './ramoHouse'
import { roomCache } from './roomCache'
import { northExit, patioExit, atPatio } from './cafe'
import { catalog, nearby, interior, entryVisit } from './interiors'
import { searchAliases } from './directory'
import { $, modal, dialog, icon } from './ui'
import { compare } from './photoGuide'
import { openStories } from './campusStories'
import { hasInterior, photoCount, photoSubjects, roomEvidence } from './photoCatalog'
import { gym } from './braunGym'
import { gymDoor, gymThreshold, gymReturn } from './braunPlan'
import { restoreSeat } from './seating'
import { sprintPoint } from './rules/sprint'
import { move } from './geo'

const normalize = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const words = text => normalize(text).replace(/[^a-z0-9]/g,'')

const officeCard = `<p>Tom Mannion, Caltech’s senior director of student activities and programs, has his office beside the Lloyd House entrance on Olive Walk.</p><p>The door position is an estimate and the room is not modeled.</p>`

const events = [
  ...[0, 100].map(m => {
    const {x, z} = sprintPoint(m)
    return [x, z, 5, 'Run 100 m']
  }),
  [177, 94, 0, 'Fleming cannon'],
  [188, 181, 2, 'Ditch Day'],
  [245, 183, 2, 'Ditch Day'],
  [70, 97, 3, 'GALCIT rocket test'],
  [-119, 462, 1, 'Rose Bowl ’84'],
  [-119, 508, 1, 'Rose Bowl ’84'],
]
export function places(p, replay, cartAction, data, visit, scene, cull, stars, prepareModel, prepareWindow) {
  const list = catalog(data.roomFootprints, data.visits)
  const byVisit = new Map()
  for (const item of list) {
    const stop = entryVisit(data.visits, item)
    if (stop && !byVisit.has(stop)) byVisit.set(stop, item)
  }
  const hub = data.buildings.find(o => o.code==='051')
  const cafe = cafeView(scene, hub.base, () => interior(hub, true), { prepareModel })
  const courtyard = courtyardView(scene,hub.base,cull)
  const cahill = list.find(o => o.code === '017')
  const lobby = cahillWindows(scene,cull,()=>interior({...cahill,stars}))
  const tower = data.buildings.find(o => o.code === '032')
  const outlook = hallView(scene, tower.base, cull)
  const dining = data.buildings.find(o => o.code==='052')
  const terrace = diningView(scene,cull)
  const ramo = list.find(item => item.code === '077' && item.visit)
  const gymEntry = list.find(item => item.code === '003')
  const gymSlot = roomCache([-190, 399, -181, 415], gym)
  const furnished = new Map([
    ['003', gymSlot],
    ['032', roomCache(tower.bounds, () => interior(tower))],
    ['052', roomCache(dining.bounds, () => interior(dining))],
  ])
  if (ramo) furnished.set('ramo', roomCache([3,-38,21,-35], () => interior({...ramo,stars})))
  // Several footprints can share a campus code. Keep their reports distinct.
  const roomKeys = new Map()
  for (const item of list) {
    const key = item === ramo ? 'ramo' : item.variant ?? item.code
    roomKeys.set(key && /^[a-zA-Z0-9-]+$/.test(key) && !roomKeys.has(key) ? key : 'building-' + item.id, item)
  }
  let activeItem, entry
  let previousView, room, cached, origin, lastX, lastZ, closest
  let windowView, windowPosition, windowPainted = 0
  function showPhotos(item) {
    const photos = $('#roomPhotos')
    const count = photoCount(item)
    photos.hidden = !count
    photos.innerHTML = icon('camera') + count + (count === 1 ? ' photo' : ' photos')
    photos.onclick = () => compare(item, entryVisit(data.visits, item))
  }
  function open(item, door) {
    if (!hasInterior(item)) return
    const patio = door === 'patio'
    const key = item === ramo ? 'ramo' : item.code
    const east = item === ramo && door === ramoDoors[1]
    leave()
    if (item.code === '003') return enter()
    activeItem = item
    entry = east ? 'east' : patio ? 'patio' : door === 'porch' ? 'porch' : 'main'
    replay.stop()
    origin = item === cahill ? cahillLanding(atCahillDoor(p) ? cahillEntry.door-p.x : 0)
      : item === ramo && !atRamoDoor(p) ? ramoLanding(east)
      : item.code === '051'
      ? (patio ? patioExit : northExit)
      : item.code === '052' ? (door === 'porch' ? northLanding : westLanding)
      : { yaw: p.yaw, pitch: p.pitch }
    previousView = null
    windowView = windowPosition = undefined
    // Both dining rooms overlook the same plaza. Keep their nearby slots
    // together. Otherwise each Browne exit rebuilds the visible café.
    for (const [code, slot] of furnished) {
      if (code === key) continue
      if (code === '052' && item.code === '051') slot.stop()
      else slot.clear()
    }
    if (item.code !== '051' && item.code !== '052') cafe.evict()
    if (item !== cahill) lobby.evict()
    cached = furnished.get(key)
    room = item.code === '051' ? cafe.enter() : item === cahill ? lobby.enter() : cached?.enter() ?? interior(item)
    if (room.windows) {
      const building = data.buildings.find(o => o.code === item.code)
      room.campusView = loungeView(scene, cull, item.code, building.base, room.windows)
    }
    inside = true
    here = east ? {...room.eastSpawn} : door === 'porch' ? {...room.porch} : room.spawn ? {...room.spawn} : patio ? {x:-2.216,z:-20.406} : { x: 0, z: room.start }
    const portrait = innerWidth < innerHeight && room.spawn?.portraitYaw !== undefined
    p.yaw = patio ? Math.PI/2 : portrait ? room.spawn.portraitYaw : room.spawn?.yaw ?? 0
    p.pitch = room.spawn?.pitch ?? (item === ramo ? -.208 : -0.06)
    document.body.classList.add('indoors', 'room-view')
    const shortName = entryVisit(data.visits,item)?.indexName
    exit.textContent = '← Exit · ' + (item.name.length > 45 && shortName ? shortName : item.name)
    exit.title = item.name
    $('#roomType').textContent = room.title || (item.code === '051' ? 'Red Door · Café' : item.type)
    showPhotos(item)
    show()
  }
  function visitRoom(item) {
    dialog.close()
    visit(item)
    open(item)
  }
  async function reconstruction(start) {
    modal('Campus reconstruction', '<p id="loading-records">Opening the building index…</p>')
    const pending = $('#loading-records')
    try {
      const { reconstruction } = await import('./evidence/index')
      if (pending.isConnected && dialog.open) reconstruction(data, list, visitRoom, start)
    } catch {
      pending.textContent = 'The building index could not load. Try reopening the campus online.'
    }
  }
  function browse() {
    modal(
      'Building interiors',
      '<button class="storyLink">Caltech stories & traditions →</button><input id="roomSearch" placeholder="Try Moore, Einstein, Feynman or #ID" aria-label="Search interiors"><label class="photoFilter"><input type="checkbox" checked id="withPhotos"> Only rooms with photos</label><div id="roomResults"></div>',
    )
    $('.storyLink').onclick = openStories
    const input = $('#roomSearch'),
      results = $('#roomResults')
    const ordered = [...list].sort(
      (a, b) =>
        Number(!a.code) - Number(!b.code) ||
        a.name.localeCompare(b.name, undefined, { numeric: true }),
    )
    function render() {
      results.replaceChildren()
      const q = normalize(input.value.trim())
      const query = words(q)
      const shown = new Set()
      const withPhotos = $('#withPhotos').checked
      for (const item of ordered) {
        const count = photoCount(item)
        if (withPhotos && !hasInterior(item)) continue
        const code = item.code?.replace(/^0+/, '') || ''
        if (
          q.startsWith('#')
            ? q !== '#' + item.id
            : /^\d+[a-z]?$/.test(q)
              ? code.toLowerCase() !== q.replace(/^0+/, '')
              : !words([item.name, item.type, searchAliases(item.code),
                  photoSubjects(item)].join(' ')).includes(query)
        )
          continue
        // Group multiple outlines of the same place. Filtering first keeps
        // exact #ID lookups and distinct destinations with a shared number.
        const key = item.code + ' ' + normalize(item.name)
        if (item.code && shown.has(key)) continue
        shown.add(key)
        const el = document.createElement('button')
        el.className = 'wide'
        el.textContent =
          (code ? code + ' · ' : '') + item.name + ' — ' + item.type
        if (count) {
          const details = document.createElement('small')
          details.textContent = roomEvidence(item) + ' · ' + count + (count === 1 ? ' photo' : ' photos')
          el.append(details)
        }
        el.onclick = () => visitRoom(item)
        results.append(el)
      }
      if (!results.childElementCount) results.textContent = withPhotos
        ? 'No photographed room found. Clear the filter to search exterior stops.'
        : 'No matching buildings'
      results.scrollTop = 0
    }
    input.oninput = render
    $('#withPhotos').onchange = render
    render()
    input.focus()
  }
  let court,
    inside = false,
    action,
    offeredRoom,
    offeredVisit,
    here
  const button = $('#interact'),
    exit = $('#exitGym')
  const distance = (x, z) => Math.hypot(x - p.x, z - p.z)
  function leave() {
    if (!inside) return
    inside = false
    document.body.classList.remove('indoors')
    if (room) {
      room.projection?.stop()
      if (room.cafe) cafe.release()
      else if (room.lookout === 'cahill') lobby.release()
      else if (!cached) room.dispose()
      cached = undefined
      room = null
      document.body.classList.remove('room-view')
      Object.assign(p, origin)
      exit.textContent = '← Exit Braun Gym'
      exit.title = ''
      show()
      return
    }
    court = undefined
    Object.assign(p, origin)
    show()
  }
  function enter() {
    if (room) leave()
    previousView = null
    if (inside) return court
    replay.stop()
    cafe.evict()
    lobby.evict()
    for (const slot of furnished.values()) if (slot !== gymSlot) slot.clear()
    windowView = windowPosition = undefined
    origin = gymReturn(p)
    activeItem = gymEntry
    showPhotos(gymEntry)
    entry = 'main'
    court = gymSlot.enter()
    inside = true
    const { x, z, yaw, pitch } = court.spawn
    here = { x, z }
    Object.assign(p, { yaw, pitch })
    document.body.classList.add('indoors')
    show()
    return court
  }
  function show(title, fn, item) {
    action = fn
    if (offeredRoom !== item) offeredVisit = entryVisit(data.visits, item)
    offeredRoom = item
    button.hidden = !title
    button.classList.toggle('on-bench', !!p.seat)
    if (button.textContent !== (title || '')) button.textContent = title || ''
  }
  exit.onclick = leave
  button.onclick = () => action?.()
  function offerEntry(item) {
    if (!hasInterior(item)) return show()
    const offer = (title, door) => show('Enter ' + title, () => open(item, door), item)
    if (item.code === '051' && atPatio(p)) return offer('Red Door · Patio', 'patio')
    if (item.code === '052') {
      const door = diningEntry(p)
      if (door === 'porch') return offer('Browne · North porch', door)
      if (door === 'west') return offer('Browne · Terrace', door)
      return show()
    }
    return offer(item.name, item === ramo ? atRamoDoor(p) : undefined)
  }
  function update(games, mode, moving, arrival) {
    if (games.running) return show()
    if (room) {
      const landing = room.exitTo?.(here)
      if (landing) {
        origin = landing
        return leave()
      }
      if (room.leaveAt?.(here)) return leave()
      if (!room.exitTo && here.z > room.exit && Math.abs(here.x) < 1.2) {
        if (room.cafe) origin = northExit
        return leave()
      }
      if (room.cafe && here.x < -2.78 && Math.abs(here.z + 20.406) < .84) {
        origin = patioExit
        return leave()
      }
      const viewpoint = room.viewpoint?.(here,p)
      if (viewpoint) return show(viewpoint.label, () => {
        p.yaw = viewpoint.yaw
        p.pitch = viewpoint.pitch
        show()
      })
      if (room.seating) {
        const now = performance.now()
        const label = room.cafe?.label(now) ?? room.title
        const type = $('#roomType')
        if (type.textContent !== label) type.textContent = label
        const option = room.seating.action(here, now) ?? room.projection?.action(here)
        if (option) return show(option[0], () => {
          if (option[2] === 'register') {
            modal('Red Door Marketplace',
              '<p>Order here. Collect your drink around the corner at the main counter.</p>' +
              '<button class="primary" id="espresso">Espresso</button>' +
              '<button id="withPastry">Espresso and butter croissant</button>')
            const placeOrder = (pastry) => {
              option[1](pastry, performance.now())
              dialog.close()
              show()
            }
            $('#espresso').onclick = () => placeOrder(false)
            $('#withPastry').onclick = () => placeOrder(true)
            return
          }
          option[1]()
          const seat = room.seating.seat
          const view = room.projection?.aim(seat || {...here, y:room.eyeHeight(here.x,here.z)}) ?? seat
          if (view) {
            p.yaw = view.yaw
            p.pitch = view.pitch ?? -.17
          }
          show()
        })
      }
      const exhibit = room.exhibit
      if (exhibit && Math.hypot(here.x-exhibit.x, here.z-exhibit.z) < exhibit.radius) {
        return show(exhibit.title, () => {
          modal(exhibit.title, '<p id="exhibitText"></p><a id="exhibitSource" target="_blank" rel="noopener"></a>')
          $('#exhibitText').textContent = exhibit.text
          $('#exhibitSource').href = exhibit.source
          $('#exhibitSource').textContent = exhibit.action + ' ↗'
        })
      }
      return show()
    }
    if (inside) {
      const gap = court.exitGap(here)
      if (gap < 0.56) return leave()
      const option = court.seating.action(here)
      if (option) return show(option[0], () => {
        option[1]()
        const seat = court.seating.seat
        if (seat) Object.assign(p, { yaw: seat.yaw, pitch: seat.pitch })
        show()
      })
      if (gap < 1.25) return show('Exit to campus', leave)
      if (court.play(here)) return show('Play Quantum Hoops', () => games.open(4))
      return show('Step onto the court', () => {
        here = { x: 0, z: 12 }
        Object.assign(p, { yaw: 0, pitch: 0.075 })
      })
    }
    const cart = mode !== 1 && cartAction?.()
    if (cart) {
      show(...cart)
      return mode === 0 ? porchHouse(p) : undefined
    }
    if (mode !== 0) return show()
    const d = distance(...gymDoor)
    if (d < 10 && moving && gymThreshold(p) !== undefined) return enter()
    if (d < 17.5) return show('Enter Braun Gym', enter, gymEntry)
    if (distance(...cannonSite) < 2.83) return show('Fleming cannon', () => games.open(0))
    if (p.z > officeDoor[1] && distance(...officeDoor) < 2.1) {
      show('Tom Mannion’s office', () => modal('Tom Mannion’s office', officeCard))
      return porchHouse(p)
    }
    const e = events.find(([x, z]) => distance(x, z) < 18)
    if (e && !(e[2] === 0 && p.x > 182 && p.z < 100))
      return show(e[3], () => games.open(e[2]))
    if (p.x !== lastX || p.z !== lastZ) {
      closest = nearby(list, p)
      lastX = p.x
      lastZ = p.z
    }
    // A directory viewpoint can be nearer the opposite building (Noyes
    // and Resnick) or well back from the facade (Fairchild and Moore).
    // At that spot E should agree with the selected map card. Once walking,
    // use the physical doorway and its return position.
    const selected = arrival && byVisit.get(arrival)
    if (selected && distance(...arrival.walk) < 0.65 &&
        !['003', '017', '051', '052', '077'].includes(selected.code)) {
      offerEntry(selected)
      return offeredVisit
    }
    offerEntry(closest)
    // These public entrances are far from their building's map pin.
    if (closest?.code === '017' || closest?.code === '051' || closest?.code === '052') return closest.code
    return porchHouse(p) ?? offeredVisit
  }
  return {
    browse,
    reconstruction,
    landmark(key) {
      const item = roomKeys.get(key)
      if (!item) return
      visit(item)
      open(item)
    },
    location() {
      if (!inside || !activeItem) return
      return { code:activeItem===ramo?'ramo':activeItem.code, current:room||court, here, origin }
    },
    reportPose() {
      if (!inside || !activeItem) return
      const [key] = [...roomKeys].find(([, item]) => item === activeItem)
      return { room: key, name: activeItem.name, entry, x: here.x, z: here.z,
        yaw: p.yaw, pitch: p.pitch, seat: (room || court).seating?.seat }
    },
    restorePose(view) {
      const item = roomKeys.get(view.room)
      if (!item) return
      visit(item)
      if (!hasInterior(item)) return
      open(item, view.entry === 'east' ? ramoDoors[1] : view.entry)
      const current = room || court
      // If a later model changed walls or exits, keep the safe entrance.
      if (current.blocked(view.x, view.z) || current.exitGap?.(view) < 0.56 ||
          current.exitTo?.(view) || current.leaveAt?.(view) ||
          (!current.exitTo && view.z > current.exit && Math.abs(view.x) < 1.2) ||
          (current.cafe && view.x < -2.78 && Math.abs(view.z + 20.406) < .84)) return
      here = { x: view.x, z: view.z }
      restoreSeat(current.seating, here, view.seat)
      Object.assign(p, { yaw: view.yaw, pitch: view.pitch })
    },
    prepare(eye, daylight, onFoot, renderer, minute, altitude = 0) {
      for (const slot of furnished.values()) slot.update(eye, onFoot, renderer)
      // Do not construct a furnished room as the camera passes over its roof.
      const overhead = altitude > 10
      return Number(cafe.update(eye, daylight, minute, onFoot && renderer, overhead)) +
        2 * Number(lobby.update(eye, daylight, minute, onFoot && renderer, overhead))
    },
    forPlace(place, fromCard = false) {
      if (!place.code) return
      const item =
        byVisit.get(place) ||
        list.find((r) => r.code === place.code && r.name === place.name) ||
        list.find((r) => r.code === place.code)
      if (hasInterior(item))
        return () => {
          // Use the active doorway, including its exact return position.
          // A map visit would move us to a different side of the building.
          if (fromCard && (item === offeredRoom || place === offeredVisit)) return action()
          // Cards outside walking range and direct links are map visits.
          let door
          if (fromCard && !inside) {
            if (item === ramo) door = atRamoDoor(p)
            if (item.code === '052') door = diningEntry(p)
            if (item.code === '051' && atPatio(p)) door = 'patio'
          }
          visit(item)
          open(item, door)
        }
    },
    enter,
    leave,
    update,
    get inCafe() {
      return !!room?.cafe
    },
    get inGym() {
      return inside && !room
    },
    get inside() {
      return inside
    },
    get windowPosition() {
      return inside && windowPosition
    },
    interact() {
      action?.()
    },
    walk(dx, dz) {
      const current = room || court
      if (dx || dz) current.seating?.stand()
      return move(here, dx, dz, current.blocked, true, current.maxStride)
    },
    invalidate() { previousView = null },
    draw(renderer, aspect, expose, low, daylight, sun, minute, animationTime=0, weatherFrame=Infinity) {
      const current = room || court
      const eye = current.seating?.seat || here
      // A direct link into Browne may never have rendered the plaza.
      const ready = current.lookout === 'terrace' && cafe.update(westLanding, daylight)
      const { cam, scene } = current
      const key = [
        ready, cam.fov, current.serviceFrame?.(performance.now()),
        renderer.domElement.dataset.quality, current.light && daylight, current.light && minute,
        current.projection?.update(minute, current.seating.seat, aspect, here),
        eye.x, eye.y, eye.z,
        p.pitch,
        p.yaw,
        renderer.domElement.width,
        renderer.domElement.height,
      ].join('/')
      const interval = windowDelay(windowView, current.patioRain, weatherFrame)
      if (previousView === key && animationTime - windowPainted < interval) return false
      previousView = key
      cam.aspect = aspect
      if (current.fieldOfView) cam.fov = current.fieldOfView(aspect)
      cam.updateProjectionMatrix()
      const height = eye.y ?? room?.eyeHeight?.(eye.x,eye.z) ?? (room?.seating ? 1.66 : 1.76)
      cam.position.set(eye.x, height, eye.z)
      cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
      if (court) court.prepare(renderer.domElement.dataset.quality)
      if (room?.light) {
        room.display?.update(minute)
        const quality = renderer.domElement.dataset.quality
        const livePatio = quality === 'high' || quality === 'maximum'
        room.light(daylight,low,sun,renderer,!livePatio)
        const background = room.campusView ? room.campusView.through(cam, quality) :
          room.lookout === 'cahill' ? lobby.through(cam, true) :
          room.lookout === 'terrace' ? terrace.through(cam,quality) :
          room.lookout ? outlook.through(cam, quality) :
          room.cafe && courtyard(cam, livePatio)
        // Reuse still frames when no glass is visible. The inexpensive
        // patio can follow the outdoor cloud cadence without a campus pass.
        const patio = room.cafe && !background && courtyard(cam, true)
        windowView = background ? 'campus' : patio ? 'patio' : undefined
        // A saved ninth-floor view may be far from the door used to enter.
        // Use the transformed camera for outdoor detail and room visitors.
        windowPosition = background?.position
        if (windowPosition) prepareWindow(windowPosition)
        windowPainted = animationTime
        if (room.cafe) {
          if (background) cam.layers.disable(2)
          else cam.layers.enable(2)
        }
        expose(scene,cam,low,background)
      } else renderer.render(scene, cam)
      return true
    },
  }
}
