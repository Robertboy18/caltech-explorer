import { atRoomExit } from '../interiors/roomBoundary'
import { atAveryLibrary } from '../world/avery/averyThreshold'
import { diningLimit } from '../world/fleming/flemingPlan'
import { buildingSpaces, registerSpaces, spaceAt, spaceKey } from '../interiors/buildingSpaces'
import { spacePicker } from '../interiors/spacePicker'
import { libraryArrival, libraryEntry, libraryFloors, fairchildDoors, transferAt } from '../world/fairchild/fairchildPlan'
import { porchHouse, officeDoor, pageDoorAt, pageLandings } from '../world/houses/northPorch'
import { cannonSite } from '../world/fleming/fleming'
import { cafeView, courtyardView, windowDelay } from '../interiors/cafeView'
import { cahillWindows } from '../world/cahill/cahillLobby'
import { atCahillDoor, cahillEntry, cahillLanding } from '../world/cahill/cahillPlan'
import { diningEntry, westLanding, northLanding } from '../world/browne/brownePlan'
import { hallView, diningView, loungeView, libraryView, techView } from '../interiors/hallView'
import { hallLifts } from '../world/hall/hallPlan'
import { atRamoDoor, ramoDoors } from '../world/baxter/ramoPlan'
import { ramoLanding } from '../world/baxter/ramoHouse'
import { lastRoomCache, roomCache } from '../interiors/roomCache'
import { northExit, patioExit, atPatio } from '../gameplay/cafe'
import { catalog, nearby, interior, entryVisit } from '../interiors/interiors'
import { searchAliases } from './directory'
import { $, modal, dialog } from '../app/ui'
import { openStories } from './campusStories'
import { hasInterior, photoCount, photoSubjects, roomEvidence } from './photoCatalog'
import { gym } from '../world/braun/braunGym'
import { gymDoor, gymThreshold, gymReturn } from '../world/braun/braunPlan'
import { restoreSeat } from '../gameplay/seating'
import { sprintPoint } from '../rules/sprint'
import { move } from '../gameplay/geo'
import { roomObjects } from '../interiors/roomObjects'
import { approaches, walkArrivalRadius } from '../wayfinding/approaches'
import { feynmanSteps } from '../world/bridge/bridgePlan'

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
  // The opt-in showcase look. Nothing extra is loaded without `?ultra`.
  let ultra
  const ultraMode = new URLSearchParams(globalThis.location?.search).get('ultra')
  if (ultraMode !== null)
    import('../engine/ultra')
      .then((m) => { ultra = m.ultraView(ultraMode) })
      .catch((error) => console.warn('The showcase look did not load', error))
  const list = catalog(data.roomFootprints, data.visits)
  const byVisit = new Map()
  for (const item of list) {
    const stop = entryVisit(data.visits, item)
    if (stop && !byVisit.has(stop)) byVisit.set(stop, item)
  }
  // At a real entrance without a modeled interior the nearest tour
  // landmark may be an unrelated room across the plaza. Match the same
  // directory object navigation used, including names sharing a number.
  const exteriorLandings = []
  for (const [place, room] of byVisit) {
    if (hasInterior(room) && place.code !== '033E') continue
    // Saved views along the Bridge arcade still identify the same hall.
    // Directions only use the newer stops in line with the mapped doors.
    if (place.code==='033W') exteriorLandings.push({ x:-99.95, z:125.85, place })
    if (place.code==='033E') exteriorLandings.push({ x:-58.25, z:125.5, place })
    if (place.code==='034') exteriorLandings.push({ x:-77.25, z:125.75, place })
    for (const { entry, position: [x, z] } of approaches(place)) {
      if (entry) exteriorLandings.push({ x, z, place })
    }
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
  const recent = lastRoomCache(interior)
  const gymSlot = roomCache([-190, 399, -181, 415], gym)
  const furnished = new Map([
    ['003', gymSlot],
    ['032', roomCache(tower.bounds, level =>
      interior({...tower,level,footprints:data.buildings}), undefined, 0)],
    ['052', roomCache(dining.bounds, () => interior(dining, true))],
  ])
  if (ramo) furnished.set('ramo', roomCache([3,-38,21,-35], () => interior({...ramo,stars})))
  // Several footprints can share a campus code. Keep their reports distinct.
  const roomKeys = new Map()
  for (const item of list) {
    const key = item === ramo ? 'ramo' : item.variant ?? item.code
    roomKeys.set(key && /^[a-zA-Z0-9-]+$/.test(key) && !roomKeys.has(key) ? key : 'building-' + item.id, item)
  }
  const primaryKey = new Map()
  for (const [key, item] of roomKeys) primaryKey.set(item, key)
  registerSpaces(roomKeys)
  const library = roomKeys.get('043')
  if (library) {
    for (const floor of libraryFloors) roomKeys.set(floor.key, library)
    furnished.set('043', roomCache(library.bounds, level => interior({...library,level}, true)))
  }
  const floorNumber = key => spaceAt(key)?.index ?? libraryFloors.find(floor => floor.key === key)?.level
  // Keep just the last visited space for each building. No background
  // construction of furnished suites while flying over the courtyard.
  const suites = new Map()
  for (const code of Object.keys(buildingSpaces)) {
    if (furnished.has(code)) continue
    const building = roomKeys.get(code)
    if (building?.bounds) suites.set(code, roomCache(building.bounds, level => interior({ ...building, level })))
  }
  let spacesEnabled = true, extendedVisits = true, access = {}
  const canVisitSpaces = code => spacesEnabled && access[code] !== false
  // Older hosts only know East Bridge outdoors. Other base rooms predate
  // the surveys for the optional pickers, so they remain available.
  const supportsMain = item => item?.code !== '033E' || canVisitSpaces(item.code)
  const canEnter = item => hasInterior(item) && supportsMain(item)
  let activeItem, entry, activeKey, picker, returnToCafe
  let previousView, room, cached, origin, lastX, lastZ, closest, exterior
  let windowView, windowPosition, windowPainted = 0
  const historyButton = $('#roomHistory')
  historyButton.onclick = openStories
  function chooseLevel(via) {
    if (!room?.libraryKey) return
    const previous = room.libraryKey
    const label = via === 'lift' ? 'Elevator' : via === 'north' ? 'North stair' :
      via === 'stairs' ? 'Main stair' : 'Floors'
    modal('Fairchild · ' + label, '<div id="libraryLevels"></div>')
    for (const { level, title, detail } of libraryFloors) {
      const option = document.createElement('button')
      option.className = 'wide'
      option.disabled = level === room.level
      option.textContent = (level || 'B') + ' · ' + title + (option.disabled ? ' · Here' : '')
      const note = document.createElement('small')
      note.textContent = detail
      option.append(note)
      option.onclick = () => {
        dialog.close()
        const arrive = () => {
          if (room?.libraryKey === previous) open(library, entry, level, via)
        }
        if (roomObjects && via === 'lift') roomObjects.ride(level, arrive)
        else arrive()
      }
      $('#libraryLevels').append(option)
    }
  }
  function open(item, door, level = item === library ? 1 : 0, via) {
    if (!canEnter(item)) return
    const spaces = buildingSpaces[item.code]
    if (spaces && !canVisitSpaces(item.code)) level = 0
    const patio = !level && door === 'patio'
    const key = item === ramo ? 'ramo' : item.code
    const east = item === ramo && door === ramoDoors[1]
    leave()
    if (item.code === '003') return enter()
    activeItem = item
    // Direct links and menu visits use the same glass doors as walk-ins.
    returnToCafe = item.code === '051' && level === 1 ? { x: 5.45, z: -20.8 } : undefined
    activeKey = spaces && level ? spaceKey(item.code, level) : primaryKey.get(item)
    picker = undefined
    for (const [code, slot] of suites) if (item.code !== code) slot.clear()
    const fairchild = item === library
    entry = fairchild && door === 'west' ? 'west' : east ? 'east' : door === 'patio' ? 'patio' : door === 'porch' ? 'porch' : door === 'court' ? 'court' : 'main'
    replay.stop()
    origin = fairchild ? fairchildDoors[entry] : item === cahill ? cahillLanding(atCahillDoor(p) ? cahillEntry.door-p.x : 0)
      : item === ramo && !atRamoDoor(p) ? ramoLanding(east)
      : item.code === '051'
      ? (entry === 'patio' ? patioExit : northExit)
      : item.code === '052' ? (door === 'porch' ? northLanding : westLanding)
      // Page's doors are far apart: come out of the one that was used.
      : item.code === '053' ? pageLandings[door === 'court' ? 'court' : 'porch']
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
    const atCafe = item.code === '051' && !level
    const prepared = atCafe ? undefined : suites.get(key) ?? furnished.get(key)
    const repeat = recent.select(prepared || atCafe || item === cahill ? undefined : item, level)
    cached = prepared ?? repeat
    room = atCafe ? cafe.enter() : item === cahill ? lobby.enter()
      : cached?.enter(spaces || fairchild ? level : 1) ?? interior({...item, level})
    // What the room built itself, noted before visitors and route marks join it.
    if (ultraMode !== null) room.own ??= room.scene?.children.slice()
    if (room.windows && !room.campusView) {
      const building = data.buildings.find(o => o.code === item.code)
      room.campusView = fairchild ? libraryView(scene, cull, building.base, room.windows) :
        key === '032' ? techView(scene, building.base, cull, room.windows) :
        loungeView(scene, cull, item.code, building.base, room.windows)
    }
    inside = true
    here = east ? {...room.eastSpawn} : door === 'porch' ? {...room.porch} : door === 'court' ? {...room.court} : room.spawn ? {...room.spawn} : patio ? {x:-2.216,z:-20.406} : { x: 0, z: room.start }
    const portrait = innerWidth < innerHeight && room.spawn?.portraitYaw !== undefined
    p.yaw = patio ? Math.PI/2 : portrait ? room.spawn.portraitYaw : room.spawn?.yaw ?? 0
    if (door === 'court') p.yaw = Math.PI
    p.pitch = room.spawn?.pitch ?? (item === ramo ? -.208 : -0.06)
    const landing = via === 'north door' ? room.northSpawn : via === 'library stair' ? room.stair : undefined
    if (landing) {
      here = {x:landing.x,z:landing.z}
      p.yaw = landing.yaw ?? p.yaw
    }
    if (fairchild) {
      const pose = libraryArrival(level,entry,via)
      here = { x:pose.x, z:pose.z }
      p.yaw = pose.yaw
      p.pitch = pose.pitch
    }
    document.body.classList.add('indoors', 'room-view')
    const shortName = entryVisit(data.visits,item)?.indexName
    const building = item.name.length > 45 && shortName ? shortName : item.name
    const name=document.createElement('span')
    name.className='exitName'
    name.textContent = ' · ' + building
    exitLabel.replaceChildren('Exit', name)
    exit.setAttribute('aria-label', exitLabel.textContent)
    exit.title = item.name
    $('#roomType').textContent = room.title || (item.code === '051' ? 'Red Door · Café' : item.type)
    if (spaces) {
      picker = spacePicker(item.code, building, level, $('#roomType').textContent, index => {
        open(item, entry, index)
        picker?.focus({ preventScroll: true })
      })
      picker.disabled = !canVisitSpaces(item.code)
      $('#roomType').replaceChildren(picker)
    }
    if (fairchild) {
      const levels = document.createElement('button')
      levels.id = 'libraryLevel'
      const levelLabel = (room.level || 'B') + ' · ' + libraryFloors[room.level].title
      levels.ariaLabel = 'Choose a library floor. Floor ' + levelLabel
      const buildingName=document.createElement('span')
      buildingName.textContent = 'Fairchild · '
      levels.append(buildingName, levelLabel)
      levels.onclick = () => chooseLevel(transferAt(room.level,here))
      $('#roomType').replaceChildren(levels)
    }
    historyButton.hidden = item.variant !== 'einstein'
    show()
  }
  function visitRoom(item) {
    if (!supportsMain(item)) return
    dialog.close()
    visit(item)
    open(item)
  }
  async function reconstruction(start) {
    modal('Campus reconstruction', '<p id="loading-records">Opening the building index…</p>')
    const pending = $('#loading-records')
    try {
      const { reconstruction } = await import('../evidence/index')
      if (pending.isConnected && dialog.open)
        reconstruction(data, list, visitRoom, start, canVisitSpaces, canEnter)
    } catch {
      pending.textContent = 'The building index could not load. Try reopening the campus online.'
    }
  }
  function browse() {
    modal(
      'Building interiors',
      '<button class="storyLink">Caltech stories & traditions →</button><input id="roomSearch" placeholder="Try Moore, Einstein, Feynman or #ID" aria-label="Search interiors"><label class="photoFilter"><input type="checkbox" checked id="withPhotos"> Only places you can enter</label><div id="roomResults"></div>',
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
        if (withPhotos && !canEnter(item)) continue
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
        el.disabled = !supportsMain(item)
        if (el.disabled) el.textContent += ' · Available in solo mode'
        el.onclick = () => visitRoom(item)
        results.append(el)
      }
      if (!results.childElementCount) results.textContent = withPhotos
        ? 'No interior found. Clear the filter to search exterior stops.'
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
    exit = $('#exitGym'),
    exitLabel = exit.querySelector('span')
  const distance = (x, z) => Math.hypot(x - p.x, z - p.z)
  function leave() {
    if (!inside) return
    if (dialog.open && $('#spaceList')) dialog.close()
    if (roomObjects) (room || court).seating?.stand()
    inside = false
    ultra?.release()
    document.body.classList.remove('indoors')
    if (room) {
      picker?.remove()
      picker = undefined
      room.projection?.stop()
      if (room.cafe) cafe.release()
      else if (room.lookout === 'cahill') lobby.release()
      else if (!cached) room.dispose()
      cached?.release()
      cached = undefined
      room = null
      document.body.classList.remove('room-view')
      Object.assign(p, origin)
      exitLabel.textContent = 'Exit Braun Gym'
      exit.removeAttribute('aria-label')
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
    recent.select()
    for (const slot of suites.values()) slot.clear()
    for (const slot of furnished.values()) if (slot !== gymSlot) slot.clear()
    windowView = windowPosition = undefined
    origin = gymReturn(p)
    activeItem = gymEntry
    activeKey = primaryKey.get(gymEntry)
    historyButton.hidden = true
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
    if (!canEnter(item)) return show()
    const offer = (title, door) => show('Enter ' + title, () => open(item, door), item)
    if (item.code === '033E') return feynmanSteps(p.x, p.z) ? offer('Feynman Lecture Hall') : show()
    if (item === library) return offer('Fairchild Library',libraryEntry(p))
    if (item.code === '099' && canVisitSpaces(item.code) && atAveryLibrary(p))
      return show('Enter Avery House Library', () => open(item,undefined,1),item)
    if (item.code === '040' && canVisitSpaces(item.code) &&
        Math.abs(p.x+10.85)<1.7 && p.z>13.5 && p.z<17.1)
      return show('Enter Dabney Library', () => open(item,undefined,1,'north door'),item)
    if (item.code === '051' && atPatio(p)) return offer('Red Door · Patio', 'patio')
    if (item.code === '052') {
      const door = diningEntry(p)
      if (door === 'porch') return offer('Browne · North porch', door)
      if (door === 'west') return offer('Browne · Terrace', door)
      return show()
    }
    if (item.code === '053') {
      const door = pageDoorAt(p)
      return door ? offer(item.name, door === 'court' ? door : undefined) : show()
    }
    return offer(item.name, item === ramo ? atRamoDoor(p) : undefined)
  }
  function climb() {
    if (room?.stair) open(activeItem,entry,room.stair.to,'library stair')
  }
  // Offer the match prompt only when the current location has no other action.
  function update(games, mode, moving, arrival, reachedEntrance, spare) {
    if (games.running) return show()
    if (room) {
      const landing = room.exitTo?.(here)
      if (landing) {
        origin = landing
        return leave()
      }
      const stair = room.stair
      // The only way out of the stacks leads back to the reading room.
      // An edge of the exit can be beyond reach of the action prompt.
      if (room.leaveAt?.(here)) return stair?.isExit ? climb() : leave()
      if (stair && !room.seating.seat &&
          Math.abs(stair.x-here.x)<.79 && Math.abs(stair.z-here.z)<1.04)
        return show('Stairs · ' + stair.title,climb)
      if (!room.exitTo && !room.leaveAt && here.z > room.exit && Math.abs(here.x) < 1.2) {
        if (!returnToCafe) return leave()
        const landing = returnToCafe
        open(activeItem, entry)
        here = landing
        p.yaw = Math.PI
        p.pitch = -0.06
        return
      }
      if (spacesEnabled && room.cafe && !room.seating.seat && Math.abs(here.x - 5.45) < 1.12 &&
          here.z < -20.15 && here.z > -21.91) {
        return show('Enter Caltech Store', () => {
          const landing = { ...here }
          open(activeItem, entry, 1)
          returnToCafe = landing
        })
      }
      if (activeItem.code === '032' && canVisitSpaces('032') && !room.seating.seat &&
          here.x >= -5.37 && here.x < -4) {
        const z = hallLifts.find(v => Math.abs(v-here.z) < .65)
        const upstairs = activeKey === '032'
        if (z !== undefined) return show('Elevator · ' + (upstairs ? 'TechHub' : '9th floor'), () => {
          open(activeItem, entry, upstairs ? 1 : 0)
          here = { x: -4.78, z }
          p.yaw = -Math.PI / 2
        })
      }
      if (room.libraryKey && !room.seating.seat) {
        const via = transferAt(room.level, here)
        if (via === 'lift' && roomObjects?.elevator?.end > roomObjects?.now()) {
          const car = roomObjects.elevator
          return show('Elevator · Going to ' + (car.to || 'B'), () => {})
        }
        if (via) return show(via === 'lift' ? 'Use elevator' : 'Use stairs', () => chooseLevel(via))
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
        const type = picker ?? $('#roomType')
        if (!room.libraryKey && type.textContent !== label) type.textContent = label
        const option = room.seating.action(here, now) ?? room.projection?.action(here)
        if (option) return show(option[0], () => {
          if (option[2] === 'register') {
            const shop = room.cafe
            modal('Red Door Marketplace', '<section id="marketMenu">Opening menu…</section>')
            const menu = $('#marketMenu')
            import('../ui/marketMenu').then(({ openMenu }) => {
              if (!menu.isConnected || !dialog.open) return
              menu.replaceChildren()
              openMenu(menu, option[3], selection => {
                if (room?.cafe !== shop || !option[1](selection, performance.now())) return false
                dialog.close()
                show()
                return true
              })
            }).catch(() => { menu.textContent = 'Could not open the menu. Try again at the register.' })
            return
          }
          const run = () => {
            option[1]()
            const seat = room.seating.seat
            const view = room.projection?.aim(seat || {...here, y:room.eyeHeight(here.x,here.z)}) ?? seat
            if (view) {
              p.yaw = view.yaw
              p.pitch = view.pitch ?? -.17
            }
            show()
          }
          if (roomObjects && option[2]) roomObjects.sit(option[2], run)
          else run()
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
        const run = () => {
          option[1]()
          const seat = court.seating.seat
          if (seat) Object.assign(p, { yaw: seat.yaw, pitch: seat.pitch })
          show()
        }
        if (roomObjects && option[2]) roomObjects.sit(option[2], run)
        else run()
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
    if (p.x !== lastX || p.z !== lastZ) {
      closest = nearby(list, p)
      exterior = exteriorLandings.find(({x, z}) => (p.x - x) ** 2 + (p.z - z) ** 2 <= .75 ** 2)?.place
      lastX = p.x
      lastZ = p.z
    }
    // The rocket activity covers the court, including the doors. Give
    // the bronze pair its own small approach without moving the activity.
    const atGuggenheim = closest?.code === '045' && Math.abs(p.x-69.455) < 1.2 &&
      p.z > 105.9 && p.z < 109.3
    const e = events.find(([x, z]) => distance(x, z) < 18)
    if (e && !(e[2] === 0 && p.x > 182 && p.z < 100) && !(e[2] === 3 && atGuggenheim))
      return show(e[3], () => games.open(e[2]))
    // At an exterior-only stop the next building can offer an unrelated
    // interior before the visitor reaches the centre of the landing.
    const destination = reachedEntrance && byVisit.get(reachedEntrance)
    if (destination && (!canEnter(destination) || (destination.code === '033E' && !feynmanSteps(p.x, p.z)))) {
      show()
      return reachedEntrance
    }
    // A directory viewpoint can be nearer the opposite building (Noyes
    // and Resnick) or well back from the facade (Fairchild and Moore).
    // At that spot E should agree with the selected map card. Once walking,
    // use the physical doorway and its return position.
    const selected = arrival && byVisit.get(arrival)
    if (selected && arrival.walk && distance(...arrival.walk) < walkArrivalRadius &&
        !['003', '017', '051', '052', '053', '077'].includes(selected.code)) {
      offerEntry(selected)
      return offeredVisit
    }
    offerEntry(closest)
    const other = button.hidden && spare?.()
    if (other) show(...other)
    // These public entrances are far from their building's map pin.
    if ((library && closest === library) || closest?.code === '017' || closest?.code === '051' || closest?.code === '052') return closest.code
    return porchHouse(p) ?? offeredVisit ?? exterior
  }
  return {
    browse,
    reconstruction,
    // Solo builds can explore everything. An older room worker lacks the
    // collision and chair survey and must never receive a new space ID.
    setSpaceAccess(enabled, limits) {
      const previous = canVisitSpaces('033E')
      spacesEnabled = enabled
      access = limits?.access ?? {}
      extendedVisits = limits?.extendedVisits ?? enabled
      const allowed = canVisitSpaces(activeItem?.code)
      if (inside && !supportsMain(activeItem)) leave()
      if (!supportsMain(offeredRoom)) show()
      if (inside && ((!allowed && spaceAt(activeKey)?.index) ||
          (!extendedVisits && activeKey === '057' && here.z > diningLimit)))
        open(activeItem, entry)
      if (picker) picker.disabled = !allowed
      if (!allowed && $('#spaceList') && dialog.open) dialog.close()
      if (canVisitSpaces('033E') !== previous) {
        // A rejoin can change the survey while the visitor is standing
        // still. Keep the current article, query and selected footprint.
        $('#card')?.dispatchEvent?.(new Event('roomaccess'))
        if (dialog.open) {
          $('#roomSearch')?.oninput?.()
          $('#coverage-detail')?.dispatchEvent?.(new Event('roomaccess'))
        }
      }
    },
    mapPin(key) {
      const item = roomKeys.get(key)
      if (!item) return
      const floor = floorNumber(key)
      const space = spaceAt(key)
      const label = space ? (space.index ? space.title : item.name) :
        floor == null ? item.name : 'Fairchild · ' + (floor || 'B')
      if (item.bounds) {
        const [l, t, r, b] = item.bounds
        return { x: (l + r) / 2, z: (t + b) / 2, label }
      }
      const stop = entryVisit(data.visits, item)
      if (stop) return { x: stop.x, z: stop.z, label }
    },
    landmark(key) {
      const item = roomKeys.get(key)
      if (!item || !supportsMain(item)) return
      visit(item)
      open(item,undefined,floorNumber(key))
    },
    location() {
      if (!inside || !activeItem) return
      return { code:spaceAt(activeKey)?.index ? activeKey : activeItem===ramo?'ramo':activeItem.code, current:room||court, here, origin }
    },
    reportPose() {
      if (!inside || !activeItem) return
      return { room: room?.libraryKey ?? activeKey, name: spaceAt(activeKey)?.index ? room.title : activeItem.name, entry, x: here.x, z: here.z,
        yaw: p.yaw, pitch: p.pitch, seat: (room || court).seating?.seat }
    },
    tabPose() {
      const pose = this.reportPose()
      // Rooms with dedicated exit landings already preserve the entry
      // side. Generic walk-ins retain their outdoor point on the player.
      // Braun and Cahill have more than one landing per entry name.
      if (pose && (activeItem === gymEntry || activeItem === cahill)) pose.returnTo = { ...origin }
      else if (pose && origin.x === undefined)
        pose.returnTo = { x: p.x, z: p.z, yaw: origin.yaw, pitch: origin.pitch }
      return pose
    },
    restorePose(view, preserveRoute = false, blocked) {
      const space = spaceAt(view.room)
      if (space?.index && !canVisitSpaces(space.code)) return
      const item = roomKeys.get(view.room)
      if (!item || !supportsMain(item)) return
      visit(item, preserveRoute)
      if (!hasInterior(item)) return
      // A tab may outlive a change to the room, its stairs or the
      // street. Only recover the same walk-in on clear pavement.
      const door = view.returnTo
      if (door && blocked && nearby(list, door) === item && !blocked(door.x, door.z)) {
        Object.assign(p, { x: door.x, z: door.z, yaw: door.yaw, pitch: door.pitch })
      }
      open(item, view.entry === 'east' ? ramoDoors[1] : view.entry, floorNumber(view.room))
      const current = room || court
      // If a later model changed walls or exits, keep the safe entrance.
      if (current.blocked(view.x, view.z) || atRoomExit(current, view)) return
      if (!extendedVisits && view.room === '057' && view.z > diningLimit) return
      here = { x: view.x, z: view.z }
      if (!roomObjects) restoreSeat(current.seating, here, view.seat)
      Object.assign(p, { yaw: view.yaw, pitch: view.pitch })
    },
    prepare(eye, daylight, onFoot, renderer, minute, altitude = 0) {
      recent.update(eye)
      for (const slot of suites.values()) slot.update(eye, false)
      for (const slot of furnished.values()) slot.update(eye, onFoot, renderer, prepareModel)
      // Do not construct a furnished room as the camera passes over its roof.
      const overhead = altitude > 10
      const ready = Number(cafe.update(eye, daylight, minute, onFoot && renderer, overhead)) +
        2 * Number(lobby.update(eye, daylight, minute, onFoot && renderer, overhead))
      return cafe.service === undefined ? ready : ready + ':' + cafe.service
    },
    forPlace(place, fromCard = false) {
      if (!place.code) return
      const item =
        byVisit.get(place) ||
        list.find((r) => r.code === place.code && r.name === place.name) ||
        list.find((r) => r.code === place.code)
      if (canEnter(item))
        return () => {
          if (!supportsMain(item)) return
          // Use the active doorway, including its exact return position.
          // A map visit would move us to a different side of the building.
          if (fromCard && (item === offeredRoom || place === offeredVisit)) return action()
          // Cards outside walking range and direct links are map visits.
          let door
          if (fromCard && !inside) {
            if (item === library) door = libraryEntry(p)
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
    cafeSpeaker() { return room?.speaker?.(here,p.yaw) },
    get inCafe() {
      return !!room?.cafe
    },
    get inGym() {
      return inside && !room
    },
    courtTime(hour, minute) {
      if (court?.clock(hour, minute)) previousView = null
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
      const blocked = !extendedVisits && activeKey === '057'
        ? (x, z) => z > diningLimit || current.blocked(x, z)
        : current.blocked
      return move(here, dx, dz, blocked, true, current.maxStride)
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
        ultra?.stamp,
      ].join('/')
      const interval = windowDelay(windowView, current.patioRain, weatherFrame)
      if (previousView === key && animationTime - windowPainted < interval) return false
      previousView = key
      cam.aspect = aspect
      if (current.fieldOfView) cam.fov = current.fieldOfView(aspect)
      cam.updateProjectionMatrix()
      const height = eye.y ?? current.eyeHeight?.(eye.x,eye.z) ?? (room?.seating ? 1.66 : 1.76)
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
        if (current.libraryKey && current.linkedLow !== low) {
          expose.prepareModel(scene, scene, cam, low)
          current.linkedLow = low
        }
        const showcase = current.libraryKey === '043' &&
          ultra?.present(renderer, current, background, sun, daylight, low)
        if (!showcase) expose(scene,cam,low,background)
        cached?.release()
      } else renderer.render(scene, cam)
      return true
    },
  }
}
