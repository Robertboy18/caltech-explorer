import { outdoorView as watchOutdoorView } from './engine/outdoorView'
import { musicContext } from './app/musicContext'
import { frameHud } from './ui/frameHud'
import { spaceAt } from './interiors/buildingSpaces'
import { roomSite, waitForRooms } from './together/availability'
import { dragControl, lookScale } from './app/drag'
import { leaveKey, shiftHeld } from './app/keys'
import { lightweight, profiles, qualityController, readQuality } from './engine/quality'
import { checkForUpdate, installButton, saveCampus } from './app/install'
import { frameStats, movement } from './engine/frameStats'
import { carts } from './gameplay/carts'
import { roll, stopRolling, cruise } from './gameplay/momentum'
import { fountainClock } from './world/grounds/flow'
import { porchClock } from './world/houses/sharedEntry'
import { kelloggClock } from './world/throop/throopClock'
import { terraceBeds } from './world/keck/keckEngineering'
import { instituteBeds } from './world/beckman/institute'
import { alignPaths } from './world/grounds/alignPaths'
import { followOrbit, ridingPitch, seatYaw, squatDrop } from './gameplay/bike'
import { renderBikeShadow, prepareRiderShadow } from './engine/bikeShadow'
import {
  cannonAboard,
  cannonAside,
  cannonCarries,
  cannonDeck,
  cannonHolds,
  cannonMetal,
  cannonSpine,
  cannonTick,
} from './world/fleming/fleming'
import { benchInReach } from './gameplay/benchReach'
import { parseView, report, viewLink } from './app/report'
import { keepPlace, keptPlace } from './app/resume'
import { roomObjects } from './interiors/roomObjects'
import { cannonCrew } from './gameplay/cannonCrew'
import { hardStop, walkUp, cartCrowded, knocks, firmly } from './together/movement'
import { canRide, flightElevation, groundStride, passableStep, ride, startDrop, supportedHeight, glide, tyreRadius, bikeRadius, keepsRoomMargin, cartRolls } from './gameplay/motion'
import { catalinaWalk, inCatalina } from './world/catalina/catalinaAccess'
import { patioChair } from './world/catalina/catalinaPatio'
import { residenceFloor } from './world/bechtel/northResidence'
import { broadWalk } from './world/broad/broadStairs'
import { broadSite } from './world/broad/broadCafe'
import { westLanding, northLanding } from './world/browne/brownePlan'
import { selectWindowFilter } from './engine/windowFilter'
import { setLeafView } from './engine/crownView'
import { beamAtLens } from './world/hall/galleryPlan'
import { browneFlightShade } from './world/browne/browne'
import { gardenScreen } from './world/grounds/gardenWalls'
import { lobbyDoors } from './world/watson/watson'
import { slidingDoors } from './world/spalding/spalding'
import { streetLights } from './world/grounds/streets'
import { surfaceBake } from './materials/surfaceBake'
import { flightBlocked, obstruction } from './gameplay/navigation'
import { loadHeights, loadTerrain } from './engine/heights'
import { chat, student, studentCount } from './gameplay/students'
import { friends, friendChanges } from './gameplay/friends'
import { friendPins } from './map/friendPins'
import { turtles } from './world/throop/turtles'
import { walkers, routeBatches } from './gameplay/walkers'
import { assemble, yieldTask } from './engine/loadSlices'
import { ranges, fairCover } from './engine/distance'
import { flightShading, surfaceOrder } from './engine/flightShading'
import { addedSince, campusShaders, photographicLight, releaseHighBuffers, viewShaders } from './engine/light'
import { waterEdges } from './gameplay/water'
import { traditions } from './gameplay/traditions'
import { eventView, stopIndex } from './map/routes'
import { places } from './map/places'
import { openStories } from './map/campusStories'
import { fieldOfView } from './engine/lens'
import { gamesUI } from './gameplay/games'
import { kickaround } from './gameplay/kickaround'
import { matchPlay } from './matchPlay'
import { floodlight } from './matchPlay/floodlight'
import { gameScore } from './soundtrack/gameScore'
import { campusMusic } from './audio/musicControls'
import { cartMotor } from './audio/cartMotor'
import { tour } from './map/tour'
import { quakes } from './gameplay/quakes'
import * as T from 'three'
import { atmosphere, skyOptions } from './engine/sky'
import { air, weatherSystem } from './engine/weather'
import { soundscape } from './audio/soundscape'
import { weatherPanel, weatherSummary } from './app/weatherPanel'
import { selectWeather, weatherKind } from './engine/conditions'
import { clock, afternoon, solar, pasadenaTime, localDateTime } from './engine/astro'
import { openingClock, darkOutside } from './app/openingTime'
import './engine/sky.css'
import { hide } from './gameplay/hide'
import { crouch } from './gameplay/hide/crouch'
import { hideHud } from './gameplay/hide/hud'
import { soloHide } from './gameplay/hide/solo'
import './gameplay/hide/crouch.css'
import { gait } from './rules/hide'
import { build, mountains, nightLight } from './engine/build'
import { blocks, wantsDistrict } from './world/city/districtBlocks'
import { move, buildingIndex, settledAltitude } from './gameplay/geo'
import { avatars } from './gameplay/avatar'
import { cafePrompts } from './ui/marketTalk'
import { ui, drawMap, modal, dialog, $, icon } from './app/ui'
import { directions } from './wayfinding/directions'
// Probe in parallel with campus loading. Solo startup never waits for the network check.
const hostedRooms = import.meta.env.VITE_SITE_ROOMS === 'enabled' && roomSite(location.origin)
const roomReady = hostedRooms && waitForRooms(location.origin, window, () => {
  if (document.querySelector('#campusUpdate')) return
  const reload = document.createElement('button')
  reload.id = 'campusUpdate'
  reload.textContent = 'Room version mismatch · Reload for updates'
  reload.onclick = () => location.reload()
  document.body.append(reload)
})
const release = document.documentElement.dataset.release
const edition = release ? '?v=' + release : ''
// The loading screen offers a reload only when these stop arriving.
const progress = () => window.campusProgress?.()
const load = (k) => fetch('./data/' + k + '.json' + (edition || '?v=campus61')).then((r) => {
  if (!r.ok) throw Error(r.status + ' loading ' + k)
  progress()
  return r.json()
})
// Read before any wait. A new release can reload the page during startup, and a
// new visit must have forgotten the last one's place before it does.
const kept = keptPlace(location.hash, performance.getEntriesByType('navigation')[0]?.type, document.wasDiscarded)
let [data, terrain, stars, relief, points, events] = await Promise.all([
  load('campus'),
  loadTerrain(edition || '?v=campus61').then(ground => (progress(), ground)),
  load('stars'),
  loadHeights(edition).then(heights => (progress(), heights)),
  load('landmarks'),
  load('events'),
  import.meta.env.PROD && checkForUpdate(),
])
// Preserve the survey's original index for the lazy reconstruction map.
data.survey = data.buildings
broadSite(data)
terraceBeds(data)
instituteBeds(data)
data.paths = alignPaths(data.paths)
terrain.relief = relief
const canvas = $('#world')
const compact = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ||
  navigator.deviceMemory <= 4
const graphics = qualityController(readQuality(), compact)
// WebGL chooses its GPU when the context is created. Auto may temporarily
// reach Maximum, but only a deliberate Maximum launch asks for more power.
const performanceGPU = graphics.choice === 'maximum'
const renderer = new T.WebGLRenderer({
  canvas, antialias: !compact,
  powerPreference: performanceGPU ? 'high-performance' : 'default',
})
const stats = frameStats()
let startup, contextLosses = 0
// Include all passes, even a window or a reflection, in the same sample.
renderer.info.autoReset = false
const expose = photographicLight(renderer)
renderer.shadowMap.enabled = true
renderer.shadowMap.autoUpdate = false
renderer.shadowMap.needsUpdate = true
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(62, 1, 0.2, 34000)
const sky = new T.HemisphereLight(),
  sun = new T.DirectionalLight()
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, {
  left: -150,
  right: 150,
  top: 150,
  bottom: -150,
  near: 0.5,
  far: 650,
})
sun.shadow.radius = 1.35
sun.shadow.normalBias = 0.032
sun.shadow.bias = -0.000051
scene.add(sky, sun, sun.target, cam)
scene.fog = new T.FogExp2(0xc4e4ff, 0.000062)
const wet = waterEdges(data)
// Only an unsaved overview is known to need the skyline this early.
// Resolve room links, saved viewpoints and travel mode before deciding.
if (!kept && !location.hash) blocks.start()
const fields = surfaceBake(data)
// Leave time for input, progress updates and worker messages between
// construction stages. A microtask alone does not let the browser paint.
function loadingStep(label) {
  if (label) $('#loading span').textContent = label
  progress()
  return yieldTask()
}
await Promise.all([fields.start(), loadingStep('Shaping the terrain…')])
let shaders
const ground = await build(scene, data, terrain, points, wet, compact, fields, loadingStep, mesh => {
  shaders = expose.prepareGround(mesh, scene, cam, lightweight(graphics.level))
})
await loadingStep('Preparing your view…')
const prepare = meshes => {
  for (const mesh of meshes)
    expose.prepareModel(mesh, scene, cam, lightweight(graphics.level))
}
prepare(campusShaders(scene.children))
renderer.setOpaqueSort(surfaceOrder)
const shadeFlight = flightShading(scene, mesh =>
  expose.prepareModel(mesh, scene, cam, lightweight(graphics.level)))
await loadingStep()
const signalStart = scene.children.length
const updateSignals = streetLights(scene, ground)
// Instancing uses a different shader once the signal colours are present.
updateSignals(performance.now())
const buildingAt = buildingIndex(data.buildings)
const flow = fountainClock(scene)
const porchTime = porchClock(scene)
const gardenTime = porchClock(scene, kelloggClock, Math.PI, 2.07)
const swim = turtles(scene)
const doors = slidingDoors(scene,ground,lobbyDoors)
prepare(viewShaders(scene.children.slice(signalStart)))
const crowdModels = addedSince(scene)
const footways = await assemble(routeBatches(data, ground, wet, buildingAt), loadingStep)
const updateWalkers = walkers(scene, data, ground, wet, buildingAt, footways)
const friendMarks = friendPins(() => friends(studentCount), updateWalkers.where, (id) => student(id).name)
const crew = cannonCrew(updateWalkers.summon)
mountains(scene, terrain, ground.edge)
// Only the build reads the height grids. Let their megabytes go.
terrain = relief = null
await fields.finish()
await shaders
shaders = undefined
const cull = ranges(scene, updateWalkers.draw)
const weather = weatherSystem(scene, ground, buildingAt, skyOptions)
const ambient = soundscape(scene, skyOptions)
const updateSky = atmosphere(scene, sun, sky, stars, renderer),
  bike = new T.Scene(),
  avatar = avatars(cam, scene, bike),
  map = drawMap(data)
let low, renderWidth, renderHeight
function resize() {
  const width = Math.max(1, innerWidth)
  const height = Math.max(1, innerHeight)
  const ratio = graphics.renderRatio(devicePixelRatio, width, height)
  if (renderWidth === width && renderHeight === height && renderer.getPixelRatio() === ratio)
    return false
  // CSS sizes the view. Set both the viewport and pixel density once to
  // avoid allocating a second full buffer at the old orientation.
  renderWidth = width
  renderHeight = height
  renderer.setDrawingBufferSize(width, height, ratio)
  cam.aspect = width / height
  cam.updateProjectionMatrix()
  return true
}
function applyGraphics() {
  stats.reset()
  const level = graphics.level
  low = lightweight(level)
  scene.userData.graphics = level
  selectWindowFilter(level)
  renderer.shadowMap.enabled = !low
  renderer.shadowMap.needsUpdate = true
  if (low) releaseHighBuffers(expose, sun)
  canvas.dataset.quality = level
  canvas.dataset.preference = graphics.choice
  const label = profiles[level].name
  $('#settings').title = 'Settings · ' + (graphics.choice === 'auto' ? 'Auto · ' : '') + label
  resize()
}
addEventListener('resize', () => {
  if (!resize()) return
  stats.reset()
  graphics.reset(performance.now())
  drawn = null
  rooms.invalidate()
})
document.addEventListener('visibilitychange', () => graphics.reset(performance.now()))
// A visit opens at the real time in Pasadena. No control writes this key:
// browser specs set it so that they run in daylight at any hour.
let startPreference
try {
  startPreference = localStorage.getItem('caltech.start')
} catch { /* Without storage every visit opens at the real time. */ }
const opening = openingClock(startPreference, Date.now())
let ms = opening.ms,
  syncClock = opening.live,
  speed = 1,
  mode = 1,
  labels = true,
  // Whether a hide-and-seek round limits this visitor, as of this frame. The
  // frame reads this; anything a person does asks hide.restricted() itself.
  roundHeld = false
const overview = () =>
  innerWidth < innerHeight
    ? { x: -104, z: 207, yaw: 0.212 }
    : { x: 66, z: 198, yaw: -0.55 }
const p = { ...overview(), orbit: 0, pitch: -0.44, alt: 82 }
// A separate height sampler follows this visitor up the stacked flights.
// Map, camera and traffic queries keep the level below the landings.
const footing = residenceFloor(ground, p)
const cameraKey = 'caltech.groundView'
let preferFirst = false, linkedView
try {
  preferFirst = localStorage.getItem(cameraKey) === 'first'
} catch { /* Settings still work with storage disabled. */ }
function chooseCamera(first) {
  if (hide.restricted()) return
  linkedView = undefined
  preferFirst = first
  try {
    localStorage.setItem(cameraKey, first ? 'first' : 'follow')
  } catch { /* Keep the choice for this session. */ }
  drawn = null
}
function usesGroundView() {
  return mode !== 1 && !photo && !rooms.inside && !games.running && !customs.active && !crew.busy
}
function firstPerson() {
  // A round is seen through the player's own eyes, whatever they had chosen.
  return (roundHeld || (linkedView ?? preferFirst)) && usesGroundView()
}
function atHome() {
  return (p.x === 66 && p.z === 198) || (p.x === -104 && p.z === 207)
}
addEventListener('resize', () => {
  if (mode === 1 && atHome()) Object.assign(p, overview())
})
const keys = {},
  touch = [0, 0]
const axis = (a, b) => +!!keys[a] - !!keys[b]
const broad = data.buildings.find(o=>o.code==='096')
let stairY
// Height of the Fleming cannon's spine while the visitor stands on it.
let perch, perchAt = [0, 0]
function walkingStep(x,z){
  if(mode!==0) return undefined
  if(inCatalina(x,z)) return catalinaWalk(ground.galleries,x,z,stairY,ground.contacts)
  if(!broad)return undefined
  return broadWalk(x,z,stairY,broad.stairBase,broad.h/3)
}
// Only dedicated loopback previews disable the offline installer.
const localRooms =
  (import.meta.env.MODE === 'rooms' || import.meta.env.MODE === 'practice') &&
  ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
let social, historyView, soloSky, pendingWeather, weatherTimer, lastClimate, lastClock, lastHost
function roomEnvironment(world, t, host) {
  // The room can confirm or release a buddy while Settings is already open.
  if (dialog.open) refreshBuddyControl()
  if (!world) {
    clearTimeout(weatherTimer)
    pendingWeather = lastClimate = lastClock = lastHost = null
    if(soloSky){
      ;({ms, syncClock, speed}=soloSky)
      Object.assign(skyOptions,soloSky.options)
      soloSky=null
    }
    updateWalkers.multiplayer?.(null)
    return
  }
  soloSky ??= {ms,syncClock,speed,options:{climate:skyOptions.climate,wind:skyOptions.wind,clear:skyOptions.clear}}
  const {clock,climate}=world
  ms=clock.ms+(t-clock.at)*clock.speed
  syncClock=clock.live
  speed=clock.speed
  const activeClimate = host && pendingWeather || climate
  selectWeather(skyOptions,activeClimate.kind)
  skyOptions.wind=activeClimate.wind
  if (dialog.open && (lastHost !== host || lastClimate !== climate || lastClock !== clock)) {
    for (const el of dialog.querySelectorAll('#sync-time, .sky-presets button, #skyDate input, #skyDate button, .sky-speed select, input[name=clear], [data-weather],#wind')) el.disabled=!host
    if (!host) {
      if ($('#wind')) {
        $('#wind').value = climate.wind
        $('#weather output').value = climate.wind + ' m/s'
        for (const b of dialog.querySelectorAll('[data-weather]')) b.setAttribute('aria-pressed',b.dataset.weather===climate.kind)
      }
      if ($('#skyInstant')) {
        $('#skyInstant').value = localDateTime(ms)
        $('.sky-speed select').value = speed
        $('#conditions small').textContent = weatherSummary(skyOptions,ambient)
        $('input[name=clear]').checked = skyOptions.clear
      }
    }
  }
  lastClimate = climate
  lastClock = clock
  lastHost = host
  updateWalkers.multiplayer(world.motion)
  if (historyView?.node.isConnected) historyView.sync(world.era,host)
  else historyView=null
}
// Arriving at night is true to life but shows little of the campus. Offer the
// day once, and withdraw the offer as soon as the time is changed another way.
function offerDaylight() {
  const offer = document.createElement('button')
  offer.id = 'daylight'
  offer.textContent = 'It’s night at Caltech · See daylight'
  const withdraw = () => {
    clearInterval(watch)
    clearTimeout(expiry)
    offer.remove()
  }
  const watch = setInterval(() => {
    // A game or a shared room can take over the clock.
    if (!syncClock || speed !== 1 || customs.active || social?.connected) withdraw()
  }, 500)
  const expiry = setTimeout(withdraw, 30000)
  offer.onclick = () => {
    ms = afternoon(ms)
    syncClock = false
    drawn = null
    lastUpdate = -Infinity
    withdraw()
  }
  $('#hud').append(offer)
}
function sendSky() {
  if(social?.host) social.action('environment',{action:'time',ms,speed,live:syncClock})
}
function sendWeather() {
  if (!social?.host) return
  pendingWeather = {action:'weather',kind:weatherKind(skyOptions),wind:skyOptions.wind}
  clearTimeout(weatherTimer)
  weatherTimer = setTimeout(() => {
    if (social?.host) social.action('environment',pendingWeather)
    pendingWeather = null
  }, 75)
}
const fleet = carts(scene, ground, (x, z, driving) =>
  obstruction(buildingAt, wet, ground, x, z, undefined, driving, false, driving ? .52 : undefined), localRooms || hostedRooms)
// The soundtrack is set up with the controls, further down.
let music,
  musicOutput = () => undefined
const driveSound = cartMotor(() => musicOutput())
prepare(viewShaders(crowdModels()))
if (!lightweight(graphics.level)) prepareRiderShadow(renderer, bike, fleet.models[0].wheels)
function syncCartSound() {
  if (!fleet.active || dialog.open || document.hidden || !document.hasFocus()) return
  driveSound.drive(p.speed > cruise + 1 ? 2 : p.speed > .6 ? 1 : p.speed < -.6 ? -1 : 0)
}
// Keep the ordinary plan clearance on gradients. A person on an
// upper gallery can pass over a cart parked on the apron below.
const cartClearance = (x,z) => footing.level() ? footing(x,z)+.5 : undefined
const blocked = (x, z, y) =>
  (y===undefined && fleet.parked(x,z,mode===2?bikeRadius:.22,cartClearance(x,z))) ||
  obstruction(buildingAt, wet, y === undefined ? footing : ground, x, z, y, mode === 2 && y === undefined)
const inFlightShade = browneFlightShade(ground.terrain)
// The gun is open ironwork. It stops a walker but never closes the chase view.
const sight = (x, z, y) =>
  y === undefined
    ? blocked(x, z)
    : (mode === 1 && (inFlightShade(x, z, y) || beamAtLens(x, z, y))) ||
      (mode !== 1 && gardenScreen(x, z, y, ground)) ||
      (fleet.active && fleet.parked(x, z, .09, y)) ||
      obstruction(buildingAt, wet, ground, x, z, y, false, false, undefined, undefined, cannonMetal)
const bikeSolid = (x, z, wheel, shared, surface = ground) =>
  fleet.parked(x, z, wheel ? tyreRadius : shared ? social.cartGap : bikeRadius,
    surface===footing ? cartClearance(x,z) : undefined) ||
  obstruction(buildingAt, wet, surface, x, z, undefined, !wheel, wheel,
    undefined, undefined, undefined, shared)
// The room judges a rider's middle. While connected, keep what it allows.
const bikeBlocked = (x, z, wheel) => bikeSolid(x, z, wheel, !!social?.connected)
// Movement also lets a rider who is already too close ride away.
const bikeStepBlocked = (x, z, wheel) =>
  bikeSolid(x, z, wheel, keepsRoomMargin(social?.connected, p, bikeSolid), footing)
const bikeTraffic = (x, z, wheel, previousX, previousZ) =>
  ground.peopleBlocked?.(x, z, 2, previousX, previousZ, wheel) ||
  social?.blocks({ x: previousX, z: previousZ }, { x, z }, true, wheel ? 0.45 : undefined)
// Where a step on foot ends once the people in the way are counted. All of
// them are weighed together, so one cannot push the walker back out of another.
function aroundPeople(from, dx, dz, dt) {
  const to = { x: from.x + dx, z: from.z + dz }
  const people = [...(ground.peopleNear?.(from, to) ?? []), ...(social?.near(from) ?? []),
    ...match.people()]
  const end = walkUp(from, to, people, dt, match.elbow())
  return [end.x - from.x, end.z - from.z]
}
// A cart too slow to knock anyone down stops short of them, as a room requires.
function cartStopped(x, z, from) {
  if (fleet.blocked(x, z, p.yaw, from)) return true
  if (social?.connected ? firmly(p.speed, social.world.motion.rules) : knocks(p.speed)) return false
  const floor = ground(from.x, from.z)
  const people = [
    ...updateWalkers.near()
      // A companion halts right at the tail, and must not pin the cart there.
      .filter((v) => !v.fall && v.buddy?.owner !== 1 && Math.abs(ground(v.X, v.Z) - floor) < 1.2)
      .map((v) => ({ x: v.X, z: v.Z })),
    ...(social?.near(from) ?? []),
  ]
  return cartCrowded(from, { x, z, yaw: p.yaw }, people)
}
function onUpperWalk(){
  if (stairY === undefined)
    return mode !== 1 && !rooms.inside && !fleet.active && footing.level() > 0
  const clearance = inCatalina(p.x,p.z) ? .045 : .35
  return stairY>ground(p.x,p.z)+clearance
}
function startLevel(x,z){
  return inCatalina(x,z) ? ground(p.x,p.z) : broad.stairBase
}
function selectMode(button, selected) {
  button.classList.toggle('selected', selected)
  button.setAttribute('aria-pressed', selected)
}
function setMode(m) {
  // A round is played on foot.
  if (m !== 0 && hide.restricted()) return
  if(m===2 && onUpperWalk() && walkingStep(p.x,p.z)!=null){
    modal('Bike', '<p>Walk back down the stairs to get on a bike.</p>')
    return
  }
  graphics.reset(performance.now())
  linkedView = undefined
  p.fall = undefined
  p.wheels = undefined
  p.saddleGrade = undefined
  p.flightArm = undefined
  stopRolling(p)
  p.seat = null
  if (fleet.active) social?.park()
  fleet.leave(p)
  $('#interact').classList.remove('in-cart')
  driveSound.stop()
  rooms.leave()
  if (m!==mode) stairY=perch=undefined
  if (m === 1) footing.reset()
  mode = m
  if (m !== 1) {
    if (atHome()) {
      Object.assign(p, { x: -11, z: 103, yaw: -1.27 })
    }
    const fits = (x, z) => m === 2 ? canRide(x, z, p.yaw, footing, bikeStepBlocked) : !blocked(x, z)
    // Prefer an orientation that fits the current path over relocating
    // the player when mounting alongside a wall or on a narrow bridge.
    if (m === 2 && !fits(p.x, p.z) && !bikeBlocked(p.x, p.z, false)) {
      for (const turn of [1, -1, 2, -2, 3, -3, 4]) {
        const yaw = p.yaw + turn * Math.PI / 8
        if (canRide(p.x, p.z, yaw, footing, bikeStepBlocked)) {
          p.yaw = yaw
          break
        }
      }
    }
    // A metre-wide nudge can clear a narrow gallery or reset its floor
    // history. Try small shifts on this landing first. If the handlebars
    // still won't fit, stay on foot instead of relocating to the path below.
    if (m === 2 && !fits(p.x,p.z) && footing.level()) {
      const here = footing(p.x,p.z)
      let spot
      for (const r of [.08,.16,.32,.48,.64]) {
        for (let i=0; i<16; i++) {
          const x=p.x+r*Math.cos(i*Math.PI/8), z=p.z+r*Math.sin(i*Math.PI/8)
          if (Math.abs(footing(x,z)-here)<.38 && fits(x,z)) {
            spot = { x,z }
            break
          }
        }
        if (spot) break
      }
      if (spot) Object.assign(p,spot)
      else m = mode = 0
    }
    if (stairY===undefined && !fits(p.x, p.z))
      for (let r = 1; r < 130; r++) {
        let found = false
        for (let i = 0; i < 24; i++) {
          let x = p.x + Math.cos(i) * r,
            z = p.z + Math.sin(i) * r
          if (fits(x, z)) {
            p.x = x
            p.z = z
            found = true
            break
          }
        }
        if (found) break
      }
    p.pitch = m === 2 ? 0 : 0.17
    p.orbit = 0
    p.arm = undefined
    p.closeView = false
  } else {
    p.alt = atHome() ? 82 : 39
    p.pitch = p.alt === 82 ? -0.44 : -0.256
  }
  document
    .querySelectorAll('.mode')
    .forEach((el, i) => selectMode(el, i === m))
  $('#lift').style.visibility = m === 1 ? 'visible' : 'hidden'
}
function home() {
  if (hide.restricted()) return
  rooms.leave()
  Object.assign(p, overview())
  setMode(1)
  dialog.close()
}
const affiliation = $('#loading .affiliation').outerHTML
function help() {
  modal(
    'Controls',
    affiliation +
      `<p>Drag to look around. Click the view to capture the mouse. Press Esc to release it.</p>` +
      [
        ['Move', 'W A S D'],
        ['Bike · pedal / steer', 'W S / A D'],
        ['Bike or cart · orbit camera', 'Drag'],
        ['Bike or cart · brake', 'Space'],
        ['Soccer · kick a ball in reach (hold for power)', 'Space'],
        ['Soccer · soft pass', 'F'],
        ['Soccer match · start one near a pitch', 'G'],
        ['Match · shoot / pass or call / lob', 'Space / F / R'],
        ['Match · tackle / slide / camera', 'Q / C / V'],
        ['Ride or park a nearby cart', 'E'],
        ['Cart · drive / steer', 'W S / A D'],
        ['Enter building / nearby activity', 'E'],
        ['Browse interiors', 'I'],
        ['Talk to a student nearby', 'T'],
        ['Sit on a bench or stand up', 'E'],
        ['Tip the Fleming cannon · walk up its trail from behind', 'W'],
        ['Lift the tipped Fleming cannon', 'E'],
        ['Look around', 'Arrow keys'],
        ['Faster', 'Shift'],
        ['Fly up / down', 'Space / C'],
        ['Crouch on foot', 'C'],
        ['Walk / Fly / Bike', '1 / 2 / 3'],
        ['Ground view · follow or first person', 'V'],
        ['Map / Labels', 'M / L'],
        ['Help / Menu', 'H / Esc'],
      ]
        .map(([a, b]) => `<div class="row">${a}<kbd>${b}</kbd></div>`)
        .join('') +
      '<p>Open the map and choose Walk, Fly or Bike for simulator directions. Pick a destination, then start the route. Follow the line or use the map. Jump moves you straight there.</p>' +
      '<p>On touchscreens, drag the joystick to move. Push past the top edge to sprint. Swipe the scene to look around.</p>' +
      '<p>Near a soccer ball on a touchscreen, tap Kick (hold it for a harder shot) or Pass.</p>' +
      '<p>Release to coast. Pull back or press S to brake, then keep holding to reverse.</p>',
    'help',
  )
}
function refreshBuddyControl() {
  const anchor = $('#interiors')
  if (!anchor) return
  const buddy = buddies.current()
  const current = $('#stopBuddy')
  if (buddy == null) return current?.remove()
  if (current?.dataset.student === String(buddy)) return
  const stop = current ?? document.createElement('button')
  stop.id = 'stopBuddy'
  stop.dataset.student = String(buddy)
  stop.textContent = 'Stop following · ' + student(buddy).name
  stop.onclick = () => {
    if (buddies.change(null)) dialog.close()
  }
  anchor.before(stop)
}
function settings() {
  modal(
    'Caltech Explorer menu',
    '<button id="interiors">Building interiors · I</button><button id="home">Return to campus view</button><button id="names">Landmark labels · ' +
      (labels ? 'On' : 'Off') +
      '</button><label class="quality wide">Graphics' +
      '<select aria-label="Graphics quality" id="quality">' +
      '<option value="auto">Auto · ' + profiles[graphics.level].name + '</option>' +
      Object.entries(profiles).map(([value, profile]) =>
        '<option value="' + value + '">' + profile.name + '</option>').join('') +
      '</select></label><div id="gpu" hidden><span></span><button>Restart</button></div>' +
      '<label class="quality wide">Music<select id="musicPiece"></select></label>' +
      '<button id="musicNext">Next track</button>' +
      '<label class="quality wide">Ground view<select id="groundView">' +
      '<option value="follow">Follow</option><option value="first">First person</option></select></label>' +
      (import.meta.env.PROD && !localRooms ? '<button id="install">' + icon('install') +
        '<span></span><small role="status"></small></button><p class="hint" id="installHelp" hidden></p>' : '') +
      '<button id="photo">Photo view · tap to return</button><button id="keys">Controls</button>' +
      '<button id="diagnostics">Performance and offline copies</button>' +
      '<button id="evidence-open">Campus reconstruction</button>' +
      '<button id="musicCredits">Music credits</button><button id="report">Report a fix</button>' +
      '<a class="wide" id="source" href="https://github.com/Robertboy18/caltech-explorer/tree/main" target="_blank" rel="noopener noreferrer">Source Code</a>',
    'gear',
  )
  refreshBuddyControl()
  $('#interiors').onclick = rooms.browse
  $('#evidence-open').onclick = () => rooms.reconstruction()
  $('#home').onclick = home
  $('#names').onclick = () => {
    labels = !labels
    settings()
  }
  const quality = $('#quality')
  music?.menu({ select: $('#musicPiece'), next: $('#musicNext'), credits: $('#musicCredits') })
  const groundView = $('#groundView')
  groundView.value = (linkedView ?? preferFirst) ? 'first' : 'follow'
  groundView.onchange = () => chooseCamera(groundView.value === 'first')
  if (hide.restricted()) {
    groundView.value = 'first'
    for (const id of ['#interiors', '#home', '#groundView', '#photo', '#evidence-open']) $(id).disabled = true
  }
  if (import.meta.env.PROD && !localRooms) installButton($('#install'))
  const gpu = $('#gpu')
  function gpuNotice() {
    const maximum = graphics.choice === 'maximum'
    gpu.hidden = maximum === performanceGPU || readQuality() !== graphics.choice
    gpu.querySelector('span').textContent = maximum
      ? 'Restart to request the high-performance GPU. This can use more battery.'
      : 'Restart to return GPU selection to the system default.'
  }
  gpu.querySelector('button').onclick = () => location.reload()
  gpuNotice()
  quality.value = graphics.choice
  quality.onchange = () => {
    graphics.select(quality.value, performance.now())
    gpuNotice()
    applyGraphics()
    drawn = null
    quality.options[0].text = 'Auto · ' + profiles[graphics.level].name
  }
  $('#photo').onclick = () => {
    dialog.close()
    photoMode(true)
  }
  $('#keys').onclick = help
  $('#diagnostics').onclick = async event => {
    const button = event.currentTarget
    try {
      const { diagnostics } = await import('./app/diagnostics')
      if (dialog.open && button.isConnected)
        diagnostics({ stats, startup, contextLosses, graphics, renderer, release, localRooms, settings })
    } catch {
      button.textContent = 'Performance panel unavailable. Try reconnecting.'
    }
  }
  $('#report').onclick = reportFix
}
// The drawing buffer is only readable in the task that rendered it, so
// the next painted frame hands over a copy. Only a view that never paints
// times out. Encoding a painted frame may take longer on a slow device.
let snapshot
function capture() {
  if (rooms.inside) rooms.invalidate()
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      snapshot = undefined
      resolve(null)
    }, 1500)
    snapshot = () => {
      clearTimeout(timer)
      canvas.toBlob(resolve, 'image/jpeg', 0.9)
    }
    drawn = null
  })
}
function develop() {
  const take = snapshot
  snapshot = undefined
  take?.()
}
const outdoorView = () => ({
  deck: mode === 1 || fleet.active ? undefined : footing.level(),
  ...p, firstPerson: firstPerson(), cart: !!fleet.active, alt: mode === 1 ? p.alt : 1.77, mode,
})
async function reportFix() {
  if (snapshot) return
  // Describe the view now. The visitor may move before the frame is encoded.
  const near = rooms.inside ? null : data.buildings.reduce((best, o) => {
    if (!o.name) return best
    const [l, t, r, d] = o.bounds
    const gap = Math.hypot(Math.max(l - p.x, 0, p.x - r), Math.max(t - p.z, 0, p.z - d))
    return !best || gap < best.gap ? { gap, name: o.name } : best
  }, null)
  const indoors = rooms.reportPose()
  const view = {
    link: viewLink(location.origin + location.pathname, indoors ?? outdoorView()),
    x: p.x,
    z: p.z,
    place: indoors?.name ?? near?.name,
    clock: clock(ms),
  }
  dialog.close()
  reset()
  const shot = await capture()
  try {
    report(shot, view)
  } catch {
    modal('Report a fix', '<p>The report form could not open here. Please describe the problem in a GitHub issue instead.</p>', 'chat')
  }
}
async function past(year) {
  modal('Throop through time', '<div id="archive">Opening the model…</div>', 'map')
  const opening = $('#archive')
  try {
    const { openHistory } = await import('./history')
    if (dialog.open && opening.isConnected) {
      const sync=openHistory(opening, data, ground, compact, social?.world?.era ?? year, selected=>{
        if(social?.host)social.action('environment',{action:'era',year:selected})
      })
      if(social?.connected) {
        historyView={node:opening,sync}
        sync(social.world.era,social.host)
      }
    }
  } catch (error) {
    console.warn('Campus history unavailable', error)
    if (opening.isConnected) opening.textContent = 'Campus history could not load. Try again when online.'
  }
}
let tracked
async function telescope() {
  modal('Pasadena telescope', '<p id="aiming">Opening the star catalog…</p>', 'telescope')
  const opening = $('#aiming')
  try {
    const { openTelescope } = await import('./observatory/telescope')
    if (!dialog.open || !opening.isConnected) return
    openTelescope({
      stars, instant: ms, options: skyOptions, key: tracked, back: time,
      aim(instant, { yaw, pitch }, key) {
        dialog.close()
        if (hide.restricted()) return
        if (customs.active) customs.select(null, ms)
        games.stop()
        replay.stop()
        setMode(1)
        Object.assign(p, { x: -22, z: 12, alt: 56, yaw, pitch })
        if (!social?.connected || social.host) {
          ms = instant
          syncClock = false
          speed = 0
          sendSky()
        }
        tracked = key
        skyOptions.names = skyOptions.planets = true
        drawn = null
      },
    })
  } catch (error) {
    console.warn('Telescope unavailable', error)
    if (opening.isConnected) opening.textContent = 'The star catalog could not open. Reload and try again.'
  }
}
function time() {
  const day = afternoon(ms)
  let sunset = day
  while (solar(sunset).elevation > -.833) sunset += 60000
  const presets = [
    ['Afternoon', day, 'sun'],
    ['Sunset', sunset, 'sunset'],
    ['Night', day + 7 * 3600000, 'moon'],
  ]
  const date = new Date(ms).toLocaleDateString('en-US', {
    timeZone: 'America/Los_Angeles', dateStyle: 'medium',
  })
  const live = syncClock && speed === 1 && !customs.active
  modal(
    'Pasadena sky',
    `<div class="sky-clock">
      <div><strong>${clock(ms)}</strong><span>${date} · Pacific time</span></div>
      <button id="sync-time" aria-label="Sync with live Pasadena time" aria-pressed="${live}">${icon('live')} Live</button>
    </div>
    <div class="sky-presets">${presets.map(([name, instant, symbol]) =>
      `<button class="sky-${symbol}" aria-pressed="${!live && Math.abs(ms - instant) < 60000}">
        ${icon(symbol)}<span>${name}</span><small>${clock(instant)}</small>
      </button>`).join('')}
    </div>
    <button class="sky-control" id="conditions">${icon('cloud')}Weather &amp; sound <small>${weatherSummary(skyOptions,ambient)}</small></button>
    <form id="skyDate">
      <label for="skyInstant">Pasadena date and time</label>
      <input type="datetime-local" id="skyInstant" value="${localDateTime(ms)}" min="1900-01-01T00:00" max="2100-12-31T23:59" required>
      <button>Set time</button>
    </form>
    <label class="sky-speed">Time speed<select>${[0, 1, 60, 600, 3600].map(v =>
      `<option value="${v}" ${v === speed ? 'selected' : ''}>${v ? v + '×' : 'Paused'}</option>`).join('')}
    </select></label>
    <fieldset id="skyOptions">
      <legend>Sky &amp; stargazing</legend>
      ${Object.entries({dark:'Dark sky', clear:'Clear sky', names:'Star names', planets:'Planet names', lines:'Constellations'}).map(([k, name]) =>
        `<label><input type="checkbox" name="${k}" ${skyOptions[k] ? 'checked' : ''}>${name}</label>`).join('')}
      <button id="telescope">${icon('telescope')}Telescope</button>
    </fieldset>
    <p class="sky-note">Choose Night and look up. Dark sky removes Pasadena’s city glow. Clear sky removes clouds.</p>`,
    solar(ms).elevation > 0 ? 'sun' : 'moon',
  )
  if (social?.connected && !social.host) {
    for(const el of dialog.querySelectorAll('#sync-time, .sky-presets button, #skyDate input, #skyDate button, .sky-speed select, input[name=clear]')) el.disabled=true
    $('.sky-note').textContent='The host sets room time and weather. Telescope, labels and sound are yours.'
  }
  function setTime(instant, sync = false) {
    if (customs.active) customs.select(null, ms)
    ms = instant
    syncClock = sync
    speed = 1
    sendSky()
    drawn = null
    dialog.close()
  }
  $('#sync-time').onclick = () => setTime(Date.now(), true)
  $('#telescope').onclick = telescope
  $('#conditions').onclick = () => {
    weatherPanel(skyOptions, ambient, () => {
      sendWeather()
      rooms.invalidate()
      drawn = null
    }, time)
    if(social?.connected && !social.host)
      for(const btn of dialog.querySelectorAll('[data-weather],#wind')) btn.disabled=true
  }
  const instant = $('#skyInstant')
  instant.oninput = () => instant.setCustomValidity('')
  $('#skyDate').onsubmit = (event) => {
    event.preventDefault()
    const t = pasadenaTime(instant.value)
    if (t !== undefined) return setTime(t)
    instant.setCustomValidity('The clock jumps forward in Pasadena. Choose another time.')
    instant.reportValidity()
  }
  $('#skyOptions').onchange = ({ target }) => {
    if (target.name === 'clear') {
      selectWeather(skyOptions, target.checked ? 'clear' : 'fair')
      sendWeather()
      $('#conditions small').textContent = weatherSummary(skyOptions, ambient)
      rooms.invalidate()
    } else skyOptions[target.name] = target.checked
    drawn = null
  }
  dialog.querySelectorAll('.sky-presets button').forEach((button, i) => {
    button.onclick = () => setTime(presets[i][1])
  })
  $('dialog select').onchange = (e) => {
    syncClock = false
    speed = +e.target.value
    sendSky()
    dialog.close()
  }
}
function mini() {
  if (!hide.restricted()) guide.openMap()
}
ui({ help, settings, mini, time })
$('#roomMap').onclick = mini
applyGraphics()
const customs = traditions(scene, ground)
const guide = tour(
  points,
  ground,
  p,
  setMode,
  (canvas, marker, radius, x, z, path) => {
    map(canvas, marker, radius, x, z, path, fleet)
    social?.map(canvas, x, z, radius, path?.indoor)
    friendMarks.map(canvas, x, z, radius, !path?.indoor)
  },
  data.visits,
  (i) => {
    social?.jump()
    ms = customs.select(i, ms)
    drawn = null
  },
  () => {
    const caption = customs.play()
    drawn = null
    return caption
  },
  buildingAt,
  place => hide.restricted() ? undefined : rooms.forPlace(place, true),
  visitLink,
  () => navigation,
)
const replay = quakes(events, load)
function savedSeats(seats, saved) {
  if (!saved) return seats
  // Old links can name a seat beyond a nearer one. Keep the current reach checks.
  return seats.filter(s => Math.hypot(s.x - saved.x, s.z - saved.z) < .001)
}
// Reports and the interaction prompt must agree about which seat is in
// reach. Only a seat from the current scene supplies its height and facing.
function outdoorSeat(cart, saved) {
  const reach = cart ? Math.min(1.65, Math.hypot(p.x - cart.position.x, p.z - cart.position.z)) : 1.65
  const chair = patioChair(ground, p, reach, savedSeats(ground.chairs, saved))
  if (chair) return { seat: chair, prompt: 'Sit at table' }
  const benches = savedSeats(ground.benches, saved)
  const seat = benchInReach(benches, p, ground(p.x, p.z), reach, blocked)
  if (seat) return { seat, prompt: 'Sit on bench' }
}
const soccer = kickaround(scene, ground, $('#hud'), () => social?.connected
  ? { now: social.now(), balls: social.world.soccer, send: social.send }
  : undefined, {
  p,
  canKick: () => mode === 0 && canPlay(),
  sprint: () => shiftHeld(keys) || sprinting,
  audio: () => musicOutput() ?? ambient.output,
})
// A match against the CPUs on either pitch.
const match = matchPlay({
  scene, ground, cam, p, keys, visit, soccer,
  room: () => social?.connected ? social : undefined,
  modeIs: (wanted) => mode === wanted,
  notice: (text) => modal('Soccer match', '<p>' + text + '</p>', 'games'),
})
// On foot or on a bike, outdoors, with nothing else going on.
const canPlay = () => mode !== 1 && !rooms.inside && !games.running && !fleet.active &&
  !photo && !p.seat && !p.knockdown && !p.fall && !roundHeld
const kickOffer = () => mode === 0 && canPlay()
  ? soccer.offer(p, () => shiftHeld(keys) || sprinting) : undefined
const rooms = places(p, replay, () => {
  // A round has the prompt to itself: a tag, or nothing. No doors or seats.
  if (roundHeld) return hide.offer()
  // No other prompt while the visitor's hands are on the cannon.
  if (crew.busy) return ['', () => {}]
  if (p.seat) return ['Stand up', () => { p.seat = null }]
  if (fleet.active) return [social?.passenger ? 'Leave cart' : 'Park cart', () => setMode(0)]
  // A match has the prompt to itself: no doors or benches in the middle of play.
  if (match.active) return match.offer() ?? ['', () => {}]
  const cart=fleet.nearest(p)
  if (mode === 0) {
    if (crew.offer(p, blocked)) return ['Lift the cannon', () => crew.start(p, blocked)]
    const kick = kickOffer()
    if (kick) return kick
    const place = outdoorSeat(cart)
    if (place) return [place.prompt, () => {
      const { seat } = place
      const sit=()=>{
        // A shared seat can be granted after a round has started.
        if (hide.restricted()) return
        p.seat = seat
        p.seatArm = undefined
        p.yaw = seatYaw(seat, ground, sight)
        p.pitch = 0
        reset()
      }
      if (roomObjects) roomObjects.sit(seat,sit)
      else sit()
    }]
  }
  if(!cart)return
  if (social?.connected) return social.offer(cart)
  return ['Drive cart', () => enterCart(cart)]
}, data, (item, preserveRoute)=>{
  games.stop()
  reset()
  const exact=data.visits.findIndex(v=>item.visit?v===item.visit:item.code&&v.code===item.code&&v.name===item.name)
  const i=exact>=0?exact:data.visits.findIndex(v=>item.code&&v.code===item.code)
  if(i>=0)guide.go(i, undefined, preserveRoute)
  else if (item.bounds) {
    // Unnamed footprints have stable IDs but no directory approach.
    const [left, top, right, bottom] = item.bounds
    setMode(1)
    Object.assign(p, { x: (left + right) / 2, z: bottom + 14, yaw: 0,
      pitch: -0.85, alt: Math.max(24, right - left, bottom - top) })
  }
  else setMode(0)
}, scene, cull, stars, (model, target = scene, view = cam) => expose.prepareModel(model, target, view, low), position => {
  // Each window renderer decides whether a view really reaches the campus.
  // This includes the ninth-floor lookout, the terrace and the café.
  blocks.start()
  detailCarts(position)
})
function detailCarts(position) {
  fleet.detail(position, low, graphics.level === 'maximum', nightLight.value, p.braking)
}
function enterCart(cart) {
  setMode(2)
  fleet.enter(cart,p)
  $('#interact').classList.add('in-cart')
  syncCartSound()
  selectMode(document.querySelector('[data-mode="2"]'), false)
}
const navigation = directions({
  cam,
  inCart: () => !!fleet.active,
  p,
  scene,
  paths: data.paths,
  rooms,
  world: {
    ground,
    bikeBlocked,
    cartBlocked: (x, z) => fleet.parked(x, z, .52) ||
      obstruction(buildingAt, wet, ground, x, z, undefined, true, false, .52),
    cartRolls: (from, to) => cartRolls(ground, from, to),
    blocked: (x, z) => fleet.parked(x, z, 0.22) || obstruction(buildingAt, wet, ground, x, z),
  },
  openMap: mini,
  onViewpoint(place) {
    // Both stories start on the same patch of lawn. A change of story
    // can end a local performance without moving outside its radius.
    if (customs.active && (place.i === 53 || place.i === 54)) {
      ms = customs.select(null, ms)
      drawn = null
    }
    guide.reach(place)
  },
  origin(bike) {
    if (onUpperWalk() || fleet.active) return
    if (atHome() && !rooms.inside) return { x: -11, z: 103, yaw: -1.27 }
    const { x, z, yaw } = { ...p, ...rooms.location()?.origin }
    if (bike ? bikeBlocked(x, z, false) : obstruction(buildingAt, wet, ground, x, z)) return
    return { x, z, yaw, mounted: mode === 2 && !rooms.inside }
  },
  depart(bike, flight) {
    if (fleet.active || hide.restricted()) return false
    if (flight) {
      if (mode !== 1 || rooms.inside) setMode(1)
      return true
    }
    if (onUpperWalk()) return false
    setMode(bike ? 2 : 0)
    return mode === (bike ? 2 : 0)
  },
  invalidate() {
    mapX = undefined
    drawn = null
    rooms.invalidate()
  },
})

// Hide-and-seek. A room's round reaches `hide` through together/client,
// practice against computer players through soloHide.
hide.attach(hideHud($('#hud')))
const practice = soloHide({
  scene, ground, p, cam, modal,
  // Up a walkway's stair or on the cannon, the visitor is out of ground reach.
  height: () => stairY ?? perch ?? footing(p.x, p.z),
  // Computer players walk the ground itself, not the visitor's stairs.
  blocked: (x, z) => fleet.parked(x, z, .22) || obstruction(buildingAt, wet, ground, x, z),
  place(pose) {
    leaveForRound()
    teleport({ ...pose, y: pose.y ?? ground(pose.x, pose.z) })
    social?.jump()
  },
})
// Crouching is for walking outdoors with nothing else going on.
const mayCrouch = () => mode === 0 && !rooms.inside && !fleet.active && !p.seat &&
  !p.knockdown && !games.running && !match.active && !crew.busy
function toggleCrouch() {
  if (mayCrouch()) crouch.toggle()
}
const crouchButton = $('#crouch')
// A second finger sends no click while the first holds the stick. A click
// with no press behind it came from the keyboard.
crouchButton.onpointerdown = e => {
  e.preventDefault()
  toggleCrouch()
}
crouchButton.onclick = e => {
  if (!e.detail) toggleCrouch()
}
let crouchShown = false
function syncCrouch(dt) {
  const afoot = mayCrouch()
  if (!afoot) crouch.set(false)
  p.crouch = crouch.on
  // Ease into the squat. Whatever ends a crouch ends it at once.
  const squat = +crouch.on
  p.squat = !afoot ? 0 : Math.abs(squat - (p.squat ?? 0)) < .005 ? squat
    : T.MathUtils.damp(p.squat ?? 0, squat, 14, dt)
  if (crouchButton.hidden === afoot) crouchButton.hidden = !afoot
  if (crouchShown !== crouch.on) {
    crouchShown = crouch.on
    crouchButton.setAttribute('aria-pressed', crouchShown)
  }
}
// Whatever the visitor was doing ends as a round takes hold. The room places
// them with teleport, practice with place, and either can come first.
function leaveForRound() {
  match.leave()
  navigation.stop()
  games.stop()
  if (customs.active) ms = customs.select(null, ms)
  if (photo) photoMode(false)
  rooms.leave()
  p.seat = null
  if (mode !== 0 || fleet.active) setMode(0)
}
function syncRound(now, dt) {
  hide.tick(now, dt)
  const held = hide.restricted(), active = hide.active()
  if (held !== roundHeld) {
    roundHeld = held
    document.body.classList.toggle('hide-round', held)
    if (held) leaveForRound()
    friendsMoved = true
    lastUpdate = -Infinity
    drawn = null
  }
  // A cart seat or a door can be granted late, and a game opened from the menu.
  if (held && rooms.inside) rooms.leave()
  if (held && (mode !== 0 || fleet.active)) setMode(0)
  if (held && games.running) games.stop()
  // Everyone sees the same cover. Computer players move on their own, so
  // practice repaints every frame.
  if (fairCover(active) || (active && hide.round().solo)) drawn = null
}
const games = gamesUI({
  hide: practice,
  hoopsReserved: () => social?.hoopsReserved(),
  rooms,
  p,
  guide,
  outdoors: () => mode !== 1 && !rooms.inside && !fleet.active && !photo,
  stopFor: goal => navigation.stopFor(goal),
  scene,
  ground,
  replay,
  match,
  sky: {
    get: () => [ms, speed],
    set: (t, v) => {
      ms = t
      speed = v
    },
  },
})
const marketPrompts = cafePrompts(rooms, () => social)
const talk = document.createElement('button')
talk.className = 'glass'
talk.id = 'talk'
talk.hidden = true
$('#hud').append(talk)
let nearby,
  walkerPause = 0,
  lastUpdate = -Infinity,
  animate = false,
  minute,
  hour
const localHour = new Intl.DateTimeFormat('en-US', {
  hourCycle: 'h23',
  hour: 'numeric',
  timeZone: 'America/Los_Angeles',
})
const buddies = {
  current() {
    if (!social?.connected) return updateWalkers.buddy()
    const entry = Object.entries(social.world.motion.students).find(
      ([, r]) => r.buddy?.owner === social.playerId,
    )
    return entry ? Number(entry[0]) : null
  },
  change(id) {
    return social?.connected ? social.action('buddy', { student: id }) : updateWalkers.follow(id)
  },
}
friendChanges.addEventListener('change', () => {
  const buddy = buddies.current()
  if (buddy != null && !friends(studentCount).has(buddy)) buddies.change(null)
  friendsMoved = true
})
talk.onclick = () => {
  if (nearby && !hide.restricted()) {
    if (social?.connected) {
      social.action('talk',{student:nearby.id})
      dialog.addEventListener('close',()=>social.action('talk',{student:null}),{once:true})
    }
    chat(nearby, modal, weatherKind(skyOptions), buddies)
  }
}
// The frame loop stops in a hidden tab while the music plays on.
const catalog = typeof __GAME_SCORE__ === 'undefined' ? null : __GAME_SCORE__
const query = new URLSearchParams(location.search)
const audition = catalog?.games.find(g => g.key === query.get('game'))
const recording = audition && catalog.tracks.find(t => t.id === query.get('score'))
const musicActivity = () => match.musicActivity ?? games.musicActivity
const gameMusic = catalog && {
  create: gameScore,
  catalog,
  activity: musicActivity,
  sprintTime: () => games.sprintTime,
  trial: {},
}
music = campusMusic($('#music'), () => ({ ms: syncClock && speed === 1 && !customs.active ? Date.now() : ms, speed,
  held: !!games.running && speed !== 1 }), gameMusic,
  musicContext(p, () => rooms.location()?.code, () => mode === 1, musicActivity, () => customs.active))
musicOutput = music.output
document
  .querySelectorAll('.mode')
  .forEach((el, i) => (el.onclick = () => setMode(i)))
setMode(1)
const reset = () => {
  for (let k in keys) keys[k] = false
  stopRolling(p)
  driveSound.stop()
  cancelLook()
  cancelStick()
  soccer.cancel()
  match.cancelHold()
}
let photo = false
function photoMode(enabled) {
  if (enabled && hide.restricted()) return
  photo = enabled
  document.body.classList.toggle('photo', enabled)
  $('#hud').style.visibility = enabled ? 'hidden' : ''
  cam.fov = enabled ? 62 : fieldOfView(mode,cam.aspect)
  cam.updateProjectionMatrix()
  reset()
  drawn = null
}
canvas.addEventListener(
  'wheel',
  (event) => {
    if (!photo || dialog.open) return
    event.preventDefault()
    cam.fov = T.MathUtils.clamp(cam.fov + event.deltaY * 0.055, 28, 76)
    cam.updateProjectionMatrix()
    drawn = null
  },
  { passive: false },
)
onblur = reset
window.addEventListener('focus', syncCartSound)
dialog.addEventListener('close', syncCartSound)
onkeydown = (e) => {
  if (dialog.open || leaveKey(e) || match.key(e)) return
  if (!e.repeat && e.code === 'KeyP' && !games.running && !rooms.inside) {
    photoMode(!photo)
    return
  }
  if (photo && ['KeyE', 'KeyH', 'KeyM', 'Escape'].includes(e.code)) {
    photoMode(false)
    if (e.code === 'Escape') return
  }
  if (games.running) {
    if (e.code === 'Escape') {
      games.stop()
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      if (!e.repeat) games.shoot()
      return
    }
    if (games.frozen || !/^(Key[WASD]|Shift(Left|Right)|Arrow.+)$/.test(e.code)) return
  }
  // Space and F kick a ball in reach. Neither does anything else on foot.
  soccer.down(e.code, e.repeat)
  keys[e.code] = true
  syncCartSound()
  // Space is held to brake or climb. Cancel its repeats too, or releasing
  // it clicks the button that started the ride and parks the cart.
  if (e.code === 'Space') e.preventDefault()
  if (e.repeat) return
  if (/^Digit[123]$/.test(e.code)) setMode(Number(e.code.slice(-1)) - 1)
  if (e.code === 'KeyV' && usesGroundView())
    chooseCamera(!(linkedView ?? preferFirst))
  if (rooms.inCafe) marketPrompts.key(e.code)
  else if (e.code === 'KeyT' && !talk.hidden) talk.click()
  // In flight C still descends, and a match keeps it for the slide.
  if (e.code === 'KeyC' && !e.ctrlKey && !e.metaKey) toggleCrouch()
  if (e.code === 'KeyI') {
    e.preventDefault()
    if (hide.restricted()) return
    if(photo)photoMode(false)
    rooms.browse()
  }
  if (e.code === 'KeyE') rooms.interact()
  if (e.code === 'Escape' && rooms.inside) return rooms.leave()
  if (e.code === 'KeyM') mini()
  if (e.code === 'KeyL') labels = !labels
  if (e.code === 'KeyH') help()
  if (e.code === 'Escape') settings()
}
onkeyup = (e) => {
  if (e.code === 'Space' && !dialog.open) e.preventDefault()
  match.keyup(e)
  soccer.up(e.code, !dialog.open)
  keys[e.code] = false
  // macOS sends no keyup for a letter let go while Command is held.
  if (e.key === 'Meta') {
    for (const code in keys) keys[code] = false
    soccer.cancel()
    match.cancelHold()
  }
  syncCartSound()
}
let drag = 0, looking = false, holdUntil = 0
const cancelLook = dragControl(canvas, (event, dx, dy) => {
  drag += Math.abs(dx) + Math.abs(dy)
  // The match camera is fixed, and running turns the player.
  if (match.ownsCamera()) return
  if (mode === 2) {
    p.orbit += dx * 0.006
    holdUntil = performance.now() + 280
  // Games aim with the same drag, so they keep the finer rate.
  } else p.yaw += dx * lookScale(games.running ? undefined : event.pointerType, innerWidth)
  p.pitch = T.MathUtils.clamp(p.pitch - dy * 0.003, -1.45, mode === 1 ? Math.PI / 2 : 1.45)
}, () => {
  looking = true
  drag = 0
}, event => {
  looking = false
  if (event?.type !== 'pointerup' || drag >= 4) return
  if (photo) return photoMode(false)
  if (event.pointerType === 'mouse' && !document.pointerLockElement && !match.active)
    canvas.requestPointerLock?.()?.catch(() => {})
})

const stick = $('#stick')
const knob = stick.firstElementChild
let sprinting = false, centerX, centerY
const cancelStick = dragControl(stick, event => {
  const dx = event.clientX - centerX
  const forward = centerY - event.clientY
  touch[0] = T.MathUtils.clamp(dx / 34, -1, 1)
  touch[1] = T.MathUtils.clamp(forward / 34, -1, 1)
  // Leave room to steer without repeatedly crossing the sprint threshold.
  // A match runs any way on the screen, so any hard push sprints.
  const push = match.ownsCamera() ? Math.hypot(dx, forward) : forward
  sprinting = !games.running && push > (sprinting ? 42 : 55)
  stick.classList.toggle('sprinting', sprinting)
  const scale = 30 / Math.max(34, Math.hypot(dx, forward))
  knob.style.transform = 'translate(' + dx * scale + 'px,' + -forward * scale + 'px)'
}, event => {
  // Capturing a pointer still permits a WebKit selection drag underneath.
  event.preventDefault()
  syncCartSound()
  const bounds = stick.getBoundingClientRect()
  centerX = bounds.left + bounds.width / 2
  centerY = bounds.top + bounds.height / 2
}, event => {
  if (event?.type !== 'pointerup') stopRolling(p)
  sprinting = false
  touch.fill(0)
  knob.style.transform = 'none'
  stick.classList.remove('sprinting')
})
window.addEventListener('orientationchange', reset)
function cancelDrags() {
  cancelStick()
  cancelLook()
}
window.addEventListener('resize', cancelDrags)
window.visualViewport?.addEventListener('resize', cancelDrags)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    activeFrame = false
    reset()
  } else syncCartSound()
})
// Safari also sends non-standard gesture events for two-finger page zoom.
for (const type of ['gesturestart', 'gesturechange']) {
  document.addEventListener(type, event => {
    if (!dialog.open || event.target.closest?.('#atlas, #eyepiece, .era-stage')) event.preventDefault()
  }, { passive: false })
}
document.querySelectorAll('#lift button').forEach((b, i) => {
  let k = i ? 'KeyC' : 'Space'
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId)
    keys[k] = true
  }
  b.onlostpointercapture = () => (keys[k] = false)
})
let last = performance.now(),
  bank = 0,
  drawn,
  hoverAfter = 0,
  paintedAt = 0
const miniView = { x: 0, z: 0, r: 128, mini: true }
const miniCanvas = $('#mini canvas')
let friendsMoved = false
let mapX, mapZ, mapYaw, mapTime = -Infinity
let previousIndoor, previousYaw, previousPitch, previousOrbit, activeFrame = false, turnedAt = -Infinity
// Three.js rebuilds GPU state on restore. Both outdoor and indoor frames are cached.
let suspended = false
// Most losses restore within a moment. Say something when this one does not.
const lostNotice = document.createElement('div')
lostNotice.id = 'graphicsLost'
lostNotice.className = 'glass'
lostNotice.setAttribute('role', 'status')
document.body.append(lostNotice)
let lostTimer
function explainLoss() {
  const reload = document.createElement('button')
  reload.textContent = 'Reload'
  reload.onclick = () => location.reload()
  lostNotice.replaceChildren('The 3D view stopped.', reload)
}
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault()
  reset()
  contextLosses++
  suspended = true
  // Deletes are ignored while the context is lost. Left until later, these
  // buffers would be deleted in the next context, which is a WebGL error.
  releaseHighBuffers(expose, sun)
  clearTimeout(lostTimer)
  lostTimer = setTimeout(explainLoss, 3000)
})
canvas.addEventListener('webglcontextrestored', () => {
  suspended = false
  clearTimeout(lostTimer)
  lostNotice.replaceChildren()
  renderer.info.autoReset = false
  graphics.restored(performance.now())
  applyGraphics()
  drawn = null
  rooms.invalidate()
  last = performance.now()
})
const updateHud = frameHud($('#time'), $('#compass div'), clock, icon)
const drawCampus = () => expose(scene, cam, low)
const changedView = watchOutdoorView()
let districtPainted = false
function frame(now) {
  if (suspended || renderer.getContext().isContextLost()) {
    requestAnimationFrame(frame)
    return
  }
  // A queued frame can predate initialization or WebGL restoration.
  // Running exponential camera damping backwards can invert the view.
  now = Math.max(now, last)
  if (updateSignals(now, cam) && !photo) drawn = null
  let delta = (now - last) / 1000,
    dt = Math.min(0.16, delta)
  last = now
  if (previousIndoor !== rooms.inside) stats.reset()
  if (previousIndoor !== rooms.inside || dialog.open) {
    graphics.reset(now)
    previousIndoor = rooms.inside
  }
  // The interval ending now belongs to the preceding render. Never train
  // on sky animation, hover, loading, cached frames or a hidden tab.
  const measuring = !document.hidden && !dialog.open && movement(activeFrame, now - turnedAt)
  stats.record(delta * 1000, measuring && now > startup + 1200, renderer.info.render)
  renderer.info.reset()
  if (graphics.observe(now, measuring)) {
    applyGraphics()
    drawn = null
  }
  activeFrame = false
  syncRound(now, dt)
  const down=social?.prepare()
  if (dialog.open) {
    // The clock and motion pause here. Preview sound while the weather
    // menu is open, including a change from rain to clear and back.
    walkerPause += delta * 1000
    if (ambient.active) ambient.tick(now, cam, p, mode, 0, rooms.location())
    reset()
    requestAnimationFrame(frame)
    return
  }
  social?.move(dt)
  if (games.frozen) reset()
  syncCrouch(dt)
  const fast = shiftHeld(keys) || sprinting
  let step = dt * (match.speed(fast) ?? hide.speed(fast) ?? (mode === 1 ? 22 : 5) * (fast ? 2 : 1))
  if (crouch.on) step = Math.min(step, dt * gait.crouch)
  if (games.running) step = dt * (games.running.carrying ? 4 : 6)
  let f = axis('KeyW', 'KeyS') + touch[1],
    s = axis('KeyD', 'KeyA') + touch[0]
  ;[f, s] = match.steer(f, s)
  // The visitor's hands are full while they raise the cannon.
  if (crew.busy || social?.passenger || down) f = s = 0
  // Two keys walk diagonally at 1.4 times the pace, more than the room allows
  // a round's players or a crouch.
  if (roundHeld || crouch.on) step /= Math.max(1, Math.hypot(f, s))
  p.frameTime = dt
  // Under the match camera movement is relative to the screen, not the player.
  const framed = match.moveYaw()
  p.firstPerson = framed === null && firstPerson()
  if (!photo) {
    const target = fieldOfView(mode, cam.aspect, p.firstPerson)
    if (target !== cam.fov) {
      cam.fov = Math.abs(target - cam.fov) < .025 ? target : T.MathUtils.damp(cam.fov, target, 10, dt)
      cam.updateProjectionMatrix()
    }
  }
  if (f || s || games.running || rooms.inside || roundHeld) p.seat = null
  const oldYaw=p.yaw
  if (framed === null) {
    if (!social?.passenger) p.yaw += axis('ArrowRight', 'ArrowLeft') * dt * 1.8
    p.pitch = T.MathUtils.clamp(
      p.pitch + axis('ArrowUp', 'ArrowDown') * dt * 1.3,
      -1.46,
      mode === 1 ? Math.PI / 2 : 1.46,
    )
  }
  if(stairY!==undefined && walkingStep(p.x,p.z)==null) stairY=undefined
  let startX = p.x,
    startZ = p.z
  const steering = s + axis('ArrowRight', 'ArrowLeft')
  if (mode === 2) {
    const brake = keys.Space || (keys.KeyW && keys.KeyS)
    const travel = social?.passenger ? 0 : roll(p, dt, f, fast, brake, !!fleet.active)
    p.pedalling = !brake && f * travel > 0
    p.pedalSpeed = !fleet.active && dt ? travel / dt : 0
    step = Math.abs(travel)
    f = Math.sign(travel)
    p.yaw += s * dt * 1.8
    if (!looking && now >= holdUntil && (f || steering))
      p.orbit = followOrbit(p.orbit, dt)
    s = 0
    p.pitch = ridingPitch(p.pitch, p.firstPerson, !!fleet.active)
  }
  if(fleet.active && oldYaw!==p.yaw && cartStopped(p.x,p.z,{x:p.x,z:p.z,yaw:oldYaw}))p.yaw=oldYaw
  let a = Math.sin(framed ?? p.yaw),
    b = Math.cos(framed ?? p.yaw)
  const lift = axis('Space', 'KeyC')
  if (mode === 1 && lift) {
    const terrain = ground(p.x, p.z)
    const target = T.MathUtils.clamp(p.alt + lift * dt * 17, Math.min(3, p.alt), 190)
    const eye = flightElevation(terrain + p.alt, target - p.alt, y => blocked(p.x, p.z, y))
    p.alt = eye - terrain
  }
  let bikeBlockedStep = false
  if (games.running?.dash) {
    games.stride(document.hidden ? 0 : dt)
  } else if (rooms.inside) {
    // Shorter strides for navigating between furniture, even on diagonals.
    const stride = step * (rooms.inGym ? 1 : .61) / Math.max(1, Math.hypot(f, s))
    const at = social?.connected && rooms.location()?.here
    const before = at && { x: at.x, z: at.z }
    let dx = (a * f + b * s) * stride, dz = (-b * f + a * s) * stride
    // Indoors as outside, walk round a teammate instead of into them.
    // Campus walkers stand in other coordinates, so they are not counted here.
    if (before) {
      const to = walkUp(before, { x: before.x + dx, z: before.z + dz }, social.near(before), dt)
      dx = to.x - before.x
      dz = to.z - before.z
    }
    rooms.walk(dx, dz)
    if (before && social.blocks(before, at, false, hardStop)) Object.assign(at, before)
  }
  else if (mode === 2 && !fleet.active) {
    const turn = p.yaw - oldYaw
    p.yaw = oldYaw
    bikeBlockedStep = !ride(p, turn, f * step, footing, bikeStepBlocked, bikeTraffic)
  } else {
    let dx = (a * f + b * s) * step, dz = (-b * f + a * s) * step
    match.face(dx, dz)
    // People never block on stairs, galleries or the gun, where there is no
    // room to get round them.
    if (mode === 0 && !fleet.active && perch === undefined && stairY === undefined &&
        walkingStep(p.x + dx, p.z + dz) === undefined)
      [dx, dz] = aroundPeople(p, dx, dz, dt)
    move(
      p,
      dx,
      dz,
      (x, z) => {
        if(fleet.active)return cartStopped(x,z,p)
        if (mode === 0 && match.blocks(x, z)) return true
        if (mode === 1) {
          const eye = ground(x, z) + p.alt
          return flightBlocked(buildingAt, wet, ground, x, z, eye, p)
        }
        const next=walkingStep(x,z)
        if(next===undefined){
          if(stairY!==undefined && stairY>startLevel(x,z)+.45) return true
          // The turning barrel carries its rider, who cannot step until it stops.
          if(perch!==undefined && cannonCarries()) return true
          const from = stairY ?? perch ?? footing(p.x,p.z), to = footing(x,z)
          const deck = cannonDeck(x,z)
          if(deck!==undefined && deck>to-.08 && passableStep(from,deck)){
            perch=deck
            stairY=undefined
            return false
          }
          if(blocked(x,z) || ground.peopleBlocked?.(x,z,0,p.x,p.z,false,hardStop) ||
            social?.blocks(p, {x,z}, false, match.elbow() ?? hardStop)) return true
          // The raised or moving gun holds a visitor. Once it rests low they can hop off.
          if(perch!==undefined && cannonHolds(from,to)) return true
          if(!passableStep(perch===undefined ? from : Math.min(from,to),to)) return true
          startDrop(p,from,to)
          perch=undefined
        } else if(next===null || Math.abs(next-(stairY ?? startLevel(x,z)))>.45) return true
        stairY=next
        return false
      },
      mode !== 2,
      mode === 0 ? groundStride : undefined,
      mode === 1 && social?.connected ? social.flightStep : undefined,
    )
  }
  match.constrain(p, dt)
  // A round keeps its players in the play area. A pull back that would end
  // inside a wall undoes the step instead.
  if (roundHeld && hide.constrain(p) && blocked(p.x, p.z)) Object.assign(p, { x: startX, z: startZ })
  // Every frame, indoors too, so a match can tell that its player has left.
  if (match.tick(now, dt, canPlay())) drawn = null
  if (!rooms.inside && soccer.tick(now, p,
    { x: dt ? (p.x - startX) / dt : 0, z: dt ? (p.z - startZ) / dt : 0 }, dt, canPlay())) drawn = null
  if (soccer.frame()) drawn = null
  // Ease out of a teammate whose screen let them walk into this player. Not in
  // a round: a push adds to the pace and would shift a blindfolded seeker.
  if (mode === 0 && !p.seat && !fleet.active && perch === undefined && stairY === undefined && !roundHeld) {
    const push = social?.separate(rooms.inside ? rooms.location().here : p, dt)
    if (push?.[0] || push?.[1]) {
      if (rooms.inside) rooms.walk(...push)
      else move(p, ...push, (x, z) => blocked(x, z) || !passableStep(footing(p.x, p.z), footing(x, z)))
    }
  }
  // A visitor on the gun is drawn toward the middle of its spine as they walk.
  if (perch !== undefined && mode === 0 && !rooms.inside && !fleet.active) {
    const [x, z] = cannonSpine(startX, startZ, p.x, p.z)
    Object.assign(p, { x, z })
  }
  if (mode === 1) p.alt = settledAltitude(buildingAt, ground, p)
  if (perch !== undefined) {
    // The spine moves under a standing visitor and may leave them in the air.
    const deck = mode === 0 && !rooms.inside ? cannonDeck(p.x, p.z) : undefined
    // A map jump or doorway leaves the gun without a fall.
    if (deck === undefined && Math.hypot(p.x - perchAt[0], p.z - perchAt[1]) < 1)
      startDrop(p, perch, ground(p.x, p.z))
    perch = deck
  }
  if (perch !== undefined) perchAt = [p.x, p.z]
  const sweptX = p.x,
    sweptZ = p.z
  const tipping = cannonTick(dt, perch === undefined ? null : p)
  if (tipping) {
    drawn = null
    if (tipping === 2) renderer.shadowMap.needsUpdate = true
    // A rider stands on the barrel where it is now.
    if (perch !== undefined) perch = cannonDeck(p.x, p.z) ?? perch
    // The falling barrel must not close over a visitor standing below it.
    if (mode === 0 && perch === undefined && !rooms.inside && !crew.busy && !hide.blind() && blocked(p.x, p.z)) {
      const clear = cannonAside(p.x, p.z).find(([x, z]) => !blocked(x, z))
      if (clear) Object.assign(p, { x: clear[0], z: clear[1] })
    }
    // Being carried or set aside by the barrel is not a stride of their own.
    startX += p.x - sweptX
    startZ += p.z - sweptZ
  }
  p.onCannon = perch !== undefined && cannonAboard(p.x, p.z)
  if (crew.update(dt, p, mode === 0 && !rooms.inside && !games.running && !fleet.active)) drawn = null
  const surface = mode === 1 || rooms.inside || fleet.active ? ground : footing
  const floor = supportedHeight(p, stairY ?? perch ?? surface(p.x, p.z), dt)
  // What a walker sees on stairs. Everything else keeps the real floor.
  const seen = mode === 0 && !p.fall && perch === undefined && !rooms.inside
    ? glide(p.glide ??= {}, (x, z) => stairY === undefined ? surface(x, z) : walkingStep(x, z) ?? floor,
      p.x, p.z, p.x - startX, p.z - startZ, floor, dt)
    : floor
  cam.position.set(p.x, seen + (mode === 1 ? p.alt : 1.77 - squatDrop * p.squat), p.z)
  cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
  const distance = Math.hypot(p.x - startX, p.z - startZ)
  // A rider held at a wall must restart from rest, even if they keep
  // pressing forward. Steering in place and backing out remain possible.
  if (bikeBlockedStep || (fleet.active && distance + .0001 < step)) stopRolling(p)
  if (fleet.active) syncCartSound()
  const travel = mode === 0 ? distance : Math.sign(f) * distance
  // Look out from eye height at the two Hall events. The chase camera
  // puts the visitor's head directly over the landing and lower lights.
  if (customs.active &&
    (mode !== 0 || Math.hypot(p.x - eventView[0], p.z - eventView[1]) > 7 ||
      games.running || fleet.active || p.seat)) {
    ms = customs.select(null, ms)
    drawn = null
  }
  let walk = null
  if (mode === 0 && !photo && !customs.active && !rooms.inside && (!games.running || games.running.dash)) {
    const facing = distance && !p.lift ? Math.atan2(p.x - startX, startZ - p.z) : p.yaw
    // A crouched hider who stands still keeps their tail where it is.
    walk = {
      floor: seen,
      heading: crouch.on ? crouch.heading(facing, distance > 0, hide.role() !== 'seeker') : facing,
    }
  }
  const tilt =
    mode === 2
      ? T.MathUtils.clamp(steering, -1, 1) * Math.abs(Math.sign(travel))
      : s
  bank += (-tilt * 0.24 - bank) * Math.min(1, dt * 7)
  if (fleet.update(p, social?.passenger)) {
    renderer.shadowMap.needsUpdate = true
    drawn = null
  }
  const starGuide = mode === 1 && p.pitch > .2 && nightLight.value > .7 &&
    (skyOptions.lines || skyOptions.names || skyOptions.planets)
  // Without a sight line the player stays in view and no chase camera runs.
  const onMatchCamera = match.ownsCamera()
  avatar(mode, now, bank, cam.aspect, p, surface, travel, onMatchCamera ? undefined : sight,
    photo || starGuide, fleet.active, walk)
  if (onMatchCamera) match.camera(cam, dt)
  setLeafView(cam.position, mode===1 && !onMatchCamera ? p.flightArm : 0)
  // Flying over or standing indoors does not open the doors on campus.
  if (doors(mode === 1 || rooms.inside ? null : p, dt)) drawn = null
  if (customs.tick(now)) drawn = null
  if (!social?.connected) ms = syncClock && speed === 1 && !customs.active ? Date.now() : ms + delta * 1000 * speed
  if (minute !== Math.floor(ms / 60000)) {
    // A time set by hand, not one that ran on: show that hour's crowd at once.
    if (Math.abs(ms / 60000 - minute) > 30) updateWalkers.retime()
    minute = Math.floor(ms / 60000)
    hour = Number(localHour.format(ms))
    porchTime(hour, minute)
    gardenTime(hour, minute)
    lastUpdate = -Infinity
  }
  if ((mode === 2 && travel) || now - lastUpdate >= 50 || (mode === 0 && !rooms.inside && (f || s)) || crew.active) {
    const vehicle = rooms.inside || mode === 1 || social?.passenger ? 'none' : fleet.active ? 'cart' : mode === 2 ? 'bike' : 'walk'
    const state = updateWalkers(social?.connected ? social.now() : now - walkerPause, cam.position, low, hour, p, talk, mode === 2 ? travel : 0, vehicle, floor, rooms.location()?.origin)
    // Knocking someone down takes the speed out of the bike.
    if (state.bumped) stopRolling(p)
    nearby =
      mode === 1 || fleet.active || rooms.inside || games.running || photo || match.active || roundHeld
        ? null : state.friend
    if (!nearby) talk.hidden = true
    marketPrompts.update(!games.running && !photo && !roundHeld)
    animate = swim(now, cam.position, cam, rooms.inside ? null : cam) || state.active
    friendsMoved = true
    lastUpdate = now
  } else if (photo && !drawn) {
    // A zoom can paint its only frame between animation ticks.
    swim(now, cam.position, cam)
  }
  const weatherFrame = weather.step(social?.connected ? social.now() : now, low, now <= hoverAfter || delta >= .1, social?.world?.climate)
  const sunlight = solar(ms)
  const starry = updateSky(ms, cam, photo || !!games.running || rooms.inside, sunlight)
  nightLight.value = 1 - T.MathUtils.smoothstep(sunlight.elevation, -5, 5)
  if (match.active && !rooms.inside) floodlight(sky, nightLight.value)
  // The horizontal camera right axis stays defined even looking vertically.
  cam.updateMatrixWorld()
  const heading = Math.atan2(cam.matrixWorld.elements[2], cam.matrixWorld.elements[0])
  updateHud(ms, minute, sunlight.elevation, heading)
  if (!rooms.inside && !photo && now - mapTime >= (mode === 1 ? 66 : 33) && (mapX !== p.x || mapZ !== p.z || mapYaw !== p.yaw)) {
    mapTime = now
    miniView.x = p.x
    miniView.z = p.z
    map(miniCanvas, p, miniView.r, p.x, p.z, navigation.line)
    mapX = p.x
    mapZ = p.z
    mapYaw = p.yaw
    friendsMoved = true
  }
  // Friend pins follow the map just drawn and the walkers' latest step.
  if (friendsMoved) {
    friendsMoved = false
    friendMarks.mini(miniCanvas, miniView, !rooms.inside && !photo && !roundHeld, now)
  }
  replay.tick(cam, delta)
  // Resolve this step's destination before the room offer and article.
  // Otherwise the first arrival frame can still enter the previous stop.
  navigation.tick(now,mode,!!games.running||fleet.active||photo)
  // A tag is offered on stairs and galleries too.
  const entryCode = rooms.update(games, roundHeld ? 0 : onUpperWalk()?1:mode, !!(f || s), guide.arrival, navigation.reachedEntrance,
    () => soccer.inReach(p) ? undefined : match.offer())
  guide.tick(cam, labels, mode, !!games.running || rooms.inside || roundHeld, entryCode, customs.active)
  games.hunts.tick(now)
  if (ambient.active) ambient.tick(now, cam, p, fleet.active ? 2 : mode, distance, rooms.location())
  social?.tick(now, floor, dt)
  if (!districtPainted) {
    if (blocks.active.value) {
      // A delayed decode may finish while the camera is stationary.
      districtPainted = true
      drawn = null
      rooms.invalidate()
    } else if (!blocks.requested && wantsDistrict(p, mode === 1, rooms.inside)) {
      blocks.start()
    }
  }
  // Hoops can render the court directly before the ordinary interior pass.
  if (rooms.inGym) rooms.courtTime(hour, minute)
  if (games.tick(Math.min(0.25, delta), cam, renderer)) {
    drawn = null
    requestAnimationFrame(frame)
    return
  }
  const turning = previousYaw !== p.yaw || previousPitch !== p.pitch || previousOrbit !== p.orbit
  previousYaw = p.yaw
  previousPitch = p.pitch
  previousOrbit = p.orbit
  if (turning) turnedAt = now
  if (rooms.inside) {
    if (photo) photoMode(false)
    // Some interior windows draw the campus again using the outdoor materials.
    renderBikeShadow(renderer, sun, null)
    const patioWind = Number.isFinite(weatherFrame) && rooms.inCafe
    const liveWindows = (animate || social?.windowChanged || air.rainfall.value > 0 || patioWind) && !document.hidden
    const painted = rooms.draw(renderer, cam.aspect, expose, low,
      Math.round((1-nightLight.value)*64)/64, sunlight.dir, minute, liveWindows ? now : 0,
      document.hidden ? Infinity : weatherFrame)
    social?.indoor(painted)
    activeFrame = painted && !games.running && !!(turning || f || s)
    if (painted) develop()
    drawn = null
    requestAnimationFrame(frame)
    return
  }
  const cafeReady = rooms.prepare(p, Math.round((1-nightLight.value)*64)/64, mode === 0 && !fleet.active, renderer, minute, mode === 1 ? p.alt : 0)
  // Reuse the completed canvas on idle frames. In flight retain a gentle hover.
  const flowing = flow(now,cam,low)
  if (
    changedView(cam, p, cafeReady, mode, !!fleet.active, low, renderWidth, renderHeight, ms) ||
    !drawn ||
    (!photo && now - paintedAt >= weatherFrame) ||
    (starry && !photo && !low && now-paintedAt >= 170 && delta < .08 && now > hoverAfter) ||
    (flowing && !photo && now-paintedAt >= (low ? 80 : 40) && now>hoverAfter) ||
    (animate &&
      mode !== 1 &&
      !photo &&
      now - paintedAt >= 80 &&
      delta < 0.09) ||
    games.running ||
    Math.abs(bank) > 0.002 ||
    (mode === 1 &&
      !photo &&
      delta < 0.045 &&
      now - paintedAt > 150 &&
      now > hoverAfter)
  ) {
    activeFrame = !games.running && !!(turning || distance || (mode === 1 && lift) || match.busy())
    detailCarts(cam.position)
    cull(cam.position, low, cam, renderer.shadowMap.enabled && renderer.shadowMap.needsUpdate,
      graphics.level === 'maximum')
    renderBikeShadow(renderer, sun, walk || mode === 2 ? bike : null, !!walk, fleet.active, sight)
    const dryDay = nightLight.value === 0 && air.damp.value === 0
    shadeFlight(cam.position, dryDay, drawCampus, mode !== 1 || !!fleet.active)
    develop()
    if (performance.now() - now > 55 || delta > 0.085)
      hoverAfter = performance.now() + 2800
    paintedAt = now
    drawn = true
  }
  requestAnimationFrame(frame)
}
// Put the visitor into one exact view.
function showView(at) {
  footing.reset()
  // A view shared from the report form.
  if (photo) photoMode(false)
  reset()
  games.stop()
  replay.stop()
  dialog.close()
  // Finish any old trip before applying the destination. Leaving a cart
  // can choose a nearby exit and send the last driver pose to a room.
  if (fleet.active) setMode(0)
  else social?.park() // Cancel a pending seat request before a late grant.
  if (at.room) return rooms.restorePose(at, false, blocked)
  rooms.leave()
  const { mode: travel, seat, cart, ...view } = at
  stairY = perch = undefined
  if (cart) {
    // Never reserve a shared seat or reposition a vehicle from a URL.
    const vehicle = !social?.connected && fleet.nearest(view)
    if (vehicle && Math.hypot(vehicle.position.x - view.x, vehicle.position.z - view.z) < .001 &&
        Math.abs(Math.sin((vehicle.yaw - view.yaw) / 2)) < .0005) {
      enterCart(vehicle)
      linkedView = !!view.firstPerson
      p.pitch = view.pitch
      p.orbit = view.orbit
      return
    }
    // A cart that has since moved can still be reviewed on foot.
    view.yaw += view.orbit
  }
  // Place the visitor first so the mode change can move them out of a wall.
  Object.assign(p, { x: view.x, z: view.z, yaw: view.yaw })
  if (view.deck) footing.restore(view.deck)
  setMode(cart ? 0 : travel)
  if (seat && !roomObjects) {
    const candidate = outdoorSeat(fleet.nearest(p), seat)?.seat
    if (candidate) {
      p.seat = candidate
      p.seatArm = undefined
    }
  }
  // Recreate the framing of a shared view until the next change of
  // travel mode. Opening a report must not overwrite a saved preference.
  if (travel !== 1) linkedView = !!view.firstPerson
  if (travel === 2 && !cart) p.orbit = view.orbit ?? 0
  Object.assign(p, { yaw: view.yaw, pitch: view.pitch, alt: view.alt })
}
const periodLink = /#throop(?:-(1910|1957|2026))?$/
let walkReturn
function visitLink(event) {
  if (social?.link()) return
  // A link or the Back button cannot carry a player out of a round.
  if (hide.restricted()) return
  social?.jump()
  // Back from the tour note dismisses a comparison. Replaying the previous
  // hash would teleport to an old destination or the opening flight.
  const returning = event?.type === 'hashchange' && walkReturn !== undefined &&
    walkReturn === history.state?.walkEntry && periodLink.test(event.oldURL)
  walkReturn = undefined
  if (returning) {
    dialog.close()
    return
  }
  const period = location.hash.match(periodLink)
  if (period?.index === 0) {
    // Comparing the site is a pause in the walk. Keep an active route
    // until the visitor chooses a location from the model.
    reset()
    games.stop()
    replay.stop()
    if (photo) photoMode(false)
    walkReturn = history.state?.walkReturn
    return past(Number(period[1] || 1957))
  }
  navigation.stop()
  if (location.hash === '#sprint' || location.hash === '#interferometer' || location.hash === '#hunts') {
    reset()
    games.stop()
    replay.stop()
    if (photo) photoMode(false)
    return games.open(location.hash === '#sprint' ? 5 : location.hash === '#interferometer' ? 6 : 7)
  }
  if (event?.type === 'hashchange' && !location.hash) {
    reset()
    games.stop()
    replay.stop()
    if (photo) photoMode(false)
    home()
    return
  }
  lastUpdate = -Infinity
  const evidence = location.hash.match(/^#reconstruction(?:-(\d{3}[A-Z]?(?:-\d+)?))?$/)
  if (evidence) {
    reset()
    games.stop()
    replay.stop()
    if (photo) photoMode(false)
    return rooms.reconstruction(evidence[1])
  }
  if (location.hash === '#stories') {
    games.stop()
    if (photo) photoMode(false)
    return openStories()
  }
  if (location.hash.startsWith('#inside-') && spaceAt(location.hash.slice(8))?.index) return rooms.landmark(location.hash.slice(8))
  if (/^#inside-043(?:-[b12])?$/.test(location.hash)) return rooms.landmark(location.hash.slice(8))
  if (location.hash === '#inside-einstein') return rooms.landmark('einstein')
  if (location.hash === '#inside-feynman') return rooms.landmark('047')
  let exteriorIndex
  if (location.hash.startsWith('#inside-')) {
    const i = location.hash === '#inside-ramo' ? stopIndex('#ramo') : guide.lookup('#building-' + location.hash.slice(8))
    const enter = i >= 0 && rooms.forPlace(data.visits[i])
    if (enter) return enter()
    // Retired interiors need the same game, replay and input reset as building links.
    exteriorIndex = i
  }
  if (location.hash === '#housing' || location.hash === '#traditions') {
    reset()
    games.stop()
    replay.stop()
    guide.openMap(location.hash === '#housing' ? 'Housing' : 'Traditions')
    return
  }
  const at = parseView(location.hash)
  if (at) return showView(at)
  const index = exteriorIndex ?? (location.hash.startsWith('#building-')
    ? guide.lookup(location.hash)
    : stopIndex(location.hash))
  const fly = {
    '#browne-door': [westLanding.x, westLanding.z, Math.PI/2, 1.77, -.028],
    '#browne-porch': [northLanding.x, northLanding.z, Math.PI/2, 1.77, -.028],
    '#red-door-patio': [135.46,51.34,-1.57,1.77,0],
    '#carts': [165.7,-109,1.57,1.77,-.12],
    '#holliston-signs': [226,-31,-2.24,3,0.028],
    '#steele-alley': [109.3,-75.77,1.17,1.77,-.08],
    '#stargazing': [-22,12,0,19,.39],
    '#telescope': [-22,12,0,19,.39],
    '#rain': [142,26,-1.6,1.7,-.13],
    '#page-bench': [201.636, 88.203, 0, 1.72, -.06],
    '#olive-bench': [126,90.25,0,1.77,0],
    '#page-patio': [176,44,0,8,-.73],
    '#facilities-yard': [155,-78,0,14,-.64],
    '#orange-bikes': [154,160,-.95,3,-.33],
    '#beckman-front': [-22,-110,0,2.1,.19],
    '#beckman-apron': [-51,-119,.59,21,-.48],
    '#resnick-seating': [-174,-61,.17,2.7,-.05],
    '#resnick-passage': [-174,-84,0,1.9,0],
    '#resnick-corner': [-171,-121,-2.23,2.5,0],
    '#road1':[145,196,0,3,0],
    '#road2':[-189,195,0,3,0],
    '#road3':[-135,-367,Math.PI,3,0],
    '#road4':[-249,-302,115*Math.PI/180,3,0],
    '#road5':[373,85,312*Math.PI/180,3,0],
    '#road6':[298,-15,Math.PI,3,0],
    '#road7':[225,-193,270*Math.PI/180,3,0],
    '#road8':[-58,-313,98*Math.PI/180,3,0],
    '#road9':[-180,-265,322*Math.PI/180,3,0],
    '#road10':[-43,301,270*Math.PI/180,3,0],
    '#road11':[115,306,270*Math.PI/180,3,0],
    '#beckman-west':[-195,-166,1.57,6,.03],
    '#jorgensen-bed':[124,-15,-.2,4,-.22],
    '#cms-south':[134.3,-197,0,3,.04],
    '#cms-porch':[107.8,-207,.24,2,.12],
    '#bechtel-court':[48,-307,2.35,3,-.27],
    '#broad-plan':[-133,-225,-.785,39,-1.45],
    '#broad-front':[-152,-246,2.46,8,-.36],
    '#beck-east':[-87,-166,-1.57,2.2,.05],
    '#beck-west':[-175,-166,1.57,2.2,.05],
    '#broad-lawn':[-147,-259,3.14,3,-.02],
    '#broad-lane':[-124,-237.4,-1.57,2,-.04],
    '#ath-patio':[273,53,1.81,9,-.36],
    '#ath-oak':[301,98,2.41,1.9,-.08],
    '#sfl-west':[21,39.27,1.57,2.7,.04],
    '#sfl-window':[67,39.27,-1.57,2.2,-.15],
    '#sfl-east':[78,39.27,-1.57,8,-.29],
    '#cafe-upper':[126,16,-2.45,5,.03],
    '#ath-doors':[315,95.5,1.57,1.9,.05],
    '#ath-court':[289,95.5,1.57,2.7,.08],
    '#ven-drive':[239,-14,3.14,3,-.12],
    '#ven-path':[288,-5,3.47,2,-.04],
    '#south-drive':[217,199,0,5,-.26],
    '#orange-wall':[161,194,-.25,3,-.15],
    '#page-lloyd':[205,99,0,2.1,.04],
    '#page-north':[201.36,83.978,-1.57,2,-.1],
    '#page-landing':[201.084,84.409,-1.571,1.77,.035],
    '#lloyd-entry':[220.487,87.68,0,1.77,.116],
    '#mannion-office':[224.3,87.4,.12,1.77,.06],
    '#porch-clock':[210.123,90.656,-.32,1.77,.28],
    '#avery-front':[167,-249,0,3,.01],
    '#avery-court':[160,-268,0,2,-.03],
    '#avery-gate':[158,-286,0,3,-.12],
    '#page-mail':[205,80,3.14,2,-.12],
    '#hall-pool':[-13,92,-1.57,4,.27],
    '#hall-west':[-37,103,-.55,6,-.36],
    '#mudd-gate':[-231,103,2.2,3,.05],
    '#mudd-arches':[-152,95,3.14,2.6,.06],
    '#page-steps':[166,70,.83,3.4,-.21],
    '#court-ramp':[237,54,.22,3.4,-.36],
    '#court-cover':[266,76,-.73,3,-.19],
    '#page-gate':[152,31,2.22,2,.08],
    '#page-wall':[150,31,1.59,3,-.08],
    '#browne-roof':[176,-26,3.14,14,-.47],
    '#browne-corner':[151,-13,2.23,2,.12],
    '#browne-north':[156,-21,2.54,1.77,.12],
    '#jorgensen-stairs':[152,-35,-.99,4,-.51],
    '#lab-path':[151,-32,0,2.9,-.14],
    '#fleming-walk': [181, 101, 2.27, 1.77, .09],
    '#ricketts-east': [257.23,107.19,Math.PI/2,1.7,.013],
    '#ricketts-arcade': [264.15,118.23,Math.PI,1.7,.04],
    '#ricketts-walk': [253, 101, -2.27, 1.77, .09],
    '#annenberg-east': [181,-230,-1.57,6,0],
    '#annenberg-west': [94,-231,1.57,5,.04],
    '#annenberg-stairs': [158.6, -255, -2.94, 1.77, .26],
    '#lily-entry': [-46, -30.9, -1.18, 4.8, -.54],
    '#fleming-corner': [166, 99, 2.36, 1.77, .17],
    '#spalding-east': [-135, 232, -1.64, 3.4, -.03],
    '#north-fence': [-124, 263, -2.45, 7, -.45],
    '#p3-roof': [-54, 396, -1.91, 8, -.38],
    '#field-edge': [-40, 350, -1.91, 6, -.29],
    '#turtles': [7.88, 102, 0, 1.1, -.51],
    '#throop-clock': [27, 120, -2.68, 1.69, .66],
    '#throop-rocks': [31.62, 89.34, -1.59, 1.69, -.115],
    '#mudd-passage': [-225.2,112.51,Math.PI/2,1.77,.16],
    '#pond-bridges': [23, 95, -1.32, 8, -.56],
    '#mall-fronts': [-13, -24, -.59, 3.6, -.08],
    '#water-forms': [-29, 81, 2.48, 1.77, .19],
    '#poly-walk':[-343.1,339,0,1.85,.02],
    '#lot-four':[453,-489,0,1.85,.07],
    '#mudd-corner':[-153,125.3,-1.57,1.75,.09],
    '#p3-drive':[-51,400,-1.57,1.8,-.11],
    '#kerckhoff-corner':[-100,57.3,-1.57,1.8,.09],
    '#mudd-drive': [-220,129.3,1.57,1.9,.14],
    '#broad-link': [-163.4,-208,0,1.85,.19],
    '#calder-arches': [-111, 8.8, -2.98, 2.1, .51],
    '#kerckhoff-walk': [-125, 75.9, -1.57, 1.77, .13],
    '#west-lawn': [-239, -166, 1.57, 1.77, .06],
    '#broad-steps': [-224, -206.6, 1.57, 1.77, .04],
    '#orange-walk': [154.7, 143, .68, 1.77, .17],
    '#fleming-cannon': [192.73, 94.04, 2.116, 1.72, .025],
    '#fleming-entry': [201.5, 94, -2.85, 1.77, .2],
    '#cloister': [204.368, 107.703, 1.550585, 1.734, -.00387],
    '#cloister-bench': [207.69, 108.71, Math.PI, 1.7, -.18],
    '#south-arches': [212.14, 95.66, 2.738, 1.77, .18],
    '#south-court': [219, 122, -.28, 1.77, .15],
    '#page-hoop': [205,40,-1.48,4,-.29],
    '#holliston-solar': [225,-119,.57,57,-.62],
    '#spalding-solar': [-181,267,-.22,40,-.81],
    '#spalding-terrace': [-145,231,-2.13,5,-.34],
    '#watson': [86,-156,.38,2.35,-.17],
    '#watson-air': [78,-140,.43,31,-.91],
    '#heart-court': [-160,1,.04,21,-.97],
    '#lab-court': [-101,91,-1.57,3,.07],
    '#kerckhoff-gate': [-231,86,1,3,.22],
    '#biology-steps': [-43.51,-31.207,-Math.PI/2,1.69,-.298],
    '#pond-walk': [-9.82,-45.765,Math.PI,1.69,-.042],
    '#baxter-steps': [-10.82,-94.28,Math.PI/2,1.77,.114],
    '#ramo-doors': [3.46,-34.26,.807,1.77,.026],
    '#glanville': [-137.085, -166.32, Math.PI / 2 + .023, 1.64, -.022],
    '#institute-pool': [-59.27,-166.37,-Math.PI/2,1.69,.075],
    '#gene-pool-bench': [-81.678,-159.97,Math.PI,1.7,-.38],
    '#east-campus': [258, -6, 2.415, 41, -0.414],
    '#catalina-steps':[-325.7875,-143.1552,1.56,1.77,.171],
    '#catalina-patio':[-339.738,-213.382,-1.903,1.77,-.137],
    '#del-mar-court':[-338.52,-318.03,-.769,1.77,.106],
    '#catalina-air': [-432, -179, 1.41, 78, -0.675],
    '#parking': [-78, -252, 1.51, 40, -0.64],
    '#pools-air': [-171.6, 429, 1.57, 11.8, -0.42],
    '#browne-plaza': [142.14, 23.22, 0.937, 1.64, 0.023],
    '#mall-walk': [-32, -21.8, 0.15, 3, -0.035],
    '#south-steps': [-19.8, 137, 0, 2.4, -0.17],
    '#garden-steps': [18, 59, -1.57, 2, -0.09],
    '#athenaeum-steps': [337, 47, -1.57, 2.5, -0.14],
    '#mall-steps': [-22, 2, 0, 3, -0.09],
    '#tennis-air': [-90, 291, 1.57, 57, -0.65],
    '#lot-seven': [330,-55,-1.57,12,-.57],
    '#club-air': [329, 57, 0, 26, -0.54],
    '#diamond': [-197, 385, 0.79, 19, -0.59],
    '#north-field-air': [-131, 402, 0, 68, -0.74],
    '#fox-track': [-93, 558, 0.71, 14, -0.51],
    '#moore-link': [97,-266,0,3,.07],
    '#annenberg-front': [146,-265,-2.73,5,.04],
    '#bechtel-gate': [61.24, -273, 0, 1.85, 0],
    '#san-pasqual': [249, -12, -1.57, 2.3, 0],
    '#wilson-lights': [-243, 222, -0.14, 2.4, 0.06],
    '#poly-wilson': [-236, 179, -2.35, 9, -0.32],
    '#cahill-entry': [-73.5, 227.76, 3.263, 1.69, -.02],
    '#braun-court': [-164, 395, -2.09, 5, -0.18],
    '#gym-air': [-133, 362, -2.97, 43, -0.54],
  }[location.hash]
  const ride = location.hash === '#bike'
  if (!fly && !ride && index < 0) return
  reset()
  games.stop()
  replay.stop()
  // Destination links start at the new location, including #bike from a gallery.
  stairY=undefined
  footing.reset()
  if (ride) {
    dialog.close()
    setMode(2)
    Object.assign(p, { x: -32.5, z: 98, yaw: 0, pitch: -0.052 })
  } else if (fly) {
    dialog.close()
    const walking = [
      '#rain',
      '#mudd-passage', '#throop-clock', '#throop-rocks',
      '#ricketts-east', '#ricketts-arcade', '#ricketts-walk', '#fleming-walk', '#annenberg-stairs', '#fleming-corner', '#water-forms', '#kerckhoff-walk', '#west-lawn', '#broad-steps',
      '#browne-door', '#browne-porch', '#red-door-patio', '#carts', '#page-landing', '#lloyd-entry', '#mannion-office', '#porch-clock', '#page-bench', '#olive-bench', '#steele-alley', '#orange-walk', '#fleming-cannon', '#fleming-entry', '#south-arches', '#cloister-bench', '#south-court',
      '#catalina-steps', '#catalina-patio', '#del-mar-court',
      '#lab-court', '#kerckhoff-gate', '#biology-steps', '#pond-walk', '#ramo-doors', '#baxter-steps', '#glanville', '#institute-pool', '#gene-pool-bench', '#cahill-entry',
    ]
    setMode(walking.includes(location.hash) ? 0 : 1)
    const [x, z, yaw, alt, pitch] = fly
    Object.assign(p, { x, z, yaw, alt, pitch })
    if (location.hash === '#rain') {
      selectWeather(skyOptions, 'rain')
      skyOptions.wind = 3.5
      drawn = null
    }
    if (location.hash === '#stargazing' || location.hash === '#telescope') {
      // Leave the Light Tree before applying the preset, since it restores its saved clock.
      if (customs.active) ms = customs.select(null, ms)
      ms = afternoon(ms) + 7*3600000
      syncClock = false
      speed = 1
      Object.assign(skyOptions, {dark:true,clear:true,names:true,lines:true})
      drawn = null
      // Paint a full frame before pausing the world behind the instrument.
      if (location.hash === '#telescope') requestAnimationFrame(() => {
        if (location.hash === '#telescope' && !dialog.open) telescope()
      })
    }
  } else guide.go(index)
}
// Move the visitor somewhere else at once, out of whatever they were doing.
function visit(at) {
  reset()
  games.stop()
  replay.stop()
  dialog.close()
  if (photo) photoMode(false)
  rooms.leave()
  stairY = perch = undefined
  if (at.room) rooms.restorePose(at, true)
  else {
    Object.assign(p, { x: at.x, z: at.z, yaw: at.yaw })
    setMode(0)
    p.pitch = at.pitch
  }
  mapX = undefined
  lastUpdate = -Infinity
  navigation.relocate()
}
// The room and practice move people this way, out of whatever they were doing.
function teleport(at) {
  reset()
  games.stop()
  replay.stop()
  dialog.close()
  if (photo) photoMode(false)
  rooms.leave()
  // Leave a cart first: parked afterwards it would pull the visitor back.
  if (fleet.active) setMode(0)
  stairY = perch = undefined
  footing.reset()
  if (at.room) rooms.restorePose(at, true)
  else {
    Object.assign(p, { x: at.x, z: at.z, yaw: at.yaw })
    footing.restoreHeight(at.y)
    setMode(0)
    p.pitch = at.pitch ?? p.pitch
    // A round's players stand exactly where the room puts them: it refuses
    // any other pose. No nudge out of an obstacle or earlier knock applies.
    if (hide.active()) {
      Object.assign(p, { x: at.x, z: at.z })
      p.knockdown = undefined
    }
  }
  mapX = undefined
  lastUpdate = -Infinity
  navigation.relocate()
}
async function enableRooms() {
  const { together } = await import('./together/client')
  social = together({
    rooms, fleet, scene, cam, sight, ground, footing, p, avatar, enterCart, navigation, miniView, guide,
    walkers: updateWalkers, blocked,
    games, customs, replay, environment:roomEnvironment, match,
    mode: () => mode,
    dismount: () => setMode(0),
    teleport,
    invalidate() {
      drawn = null
      rooms.invalidate()
    },
  })
}
if (localRooms) await enableRooms()
await loadingStep()
addEventListener('hashchange', visitLink)
visitLink()
if (kept) {
  showView(kept)
  // The saved camera preference applies, unlike in a shared view.
  linkedView = undefined
}
if (!dialog.open && new URLSearchParams(location.search).get('photo') === '1') photoMode(true)
frame(last)
startup = performance.now()
$('#loading').remove()
if (recording && !dialog.open) {
  modal('Game music', '<p id="pairing"></p><button class="primary wide" id="tryGame">Play with music</button>', 'games')
  $('#pairing').textContent = recording.title + ' · ' + audition.title
  $('#tryGame').onclick = () => {
    dialog.close()
    const url = new URL(location.href)
    url.searchParams.delete('game')
    url.searchParams.delete('score')
    history.replaceState(history.state, '', url)
    Object.assign(gameMusic.trial, { game: audition.key, id: recording.id })
    if (!music.output()) $('#music').click()
    games.open(catalog.games.indexOf(audition))
  }
} else if (syncClock && darkOutside(ms)) offerDaylight()
// Only once the campus is up, so an interrupted load keeps the earlier place.
const savePlace = () => keepPlace(rooms.tabPose() ?? outdoorView())
addEventListener('pagehide', savePlace)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) savePlace()
})
if (import.meta.env.PROD && !localRooms) saveCampus()
if (roomReady) roomReady.then(async available => {
  if (!available) return
  try {
    await enableRooms()
    social.link()
  } catch (error) {
    console.warn('Private rooms unavailable', error)
  }
})
