import { objects } from './objects'
import { activities } from './activities'
import { applyFall, crowded, struck, firmly, clearLanding, ahead, separation, lagBehind, held, sprinted } from './movement'
import { flightTrace } from './flightTrace'
import { markers } from './markers'
import { connect, invitation } from './connection'
import { nearby, packPose, reactions, staleSnapshot, surveyAccess, visitFlags } from './protocol'
import { visitors, scarf } from './peers'
import { roomPanel } from './panel'
import { tourClient } from '../gameplay/tours/client'
import { tourCard, tourTab } from '../gameplay/tours/view'
import { happening, gameCard } from '../gameplay/activities/happening'
import { phoneClient } from '../gameplay/phone/client'
import { phoneTab } from '../gameplay/phone/view'
import { phoneCard } from '../gameplay/phone/card'
import { cartHeading } from '../gameplay/vehicles/heading'
import { raceClient, raceCard, underWay, hoopsReserved } from '../gameplay/activities/race'
import { raceSection } from '../gameplay/activities/raceView'
import { inviteCard } from '../matchPlay/inviteCard'
import { displayName } from './protocol'
import { hide } from '../gameplay/hide/index.js'
import { hideCard, hideClient, hideSection } from '../gameplay/hide/client'
import { crouch } from '../gameplay/hide/crouch.js'
import { canRide, tyreRadius, bikeRadius } from '../gameplay/motion'
import { cruise, stopRolling } from '../gameplay/momentum'

// Predict locally, then reconcile with room decisions. Solo state stays
// separate from shared vehicles, activities and interactive furniture.
export function together(api) {
  const { rooms, fleet, p, ground, avatar, mode, enterCart, dismount, invalidate } = api
  const peers = visitors(api)
  const tracker = markers(api, peers, teleport)
  const tint = scarf(avatar)
  let wire,
    id,
    // Set by a room which can host a soccer match.
    football,
    // And by one which can lead a walking tour.
    tourable,
    tourDrawn = -Infinity,
    // A game card waved away stays away until another game starts.
    waved = null,
    // Set by a room with phones.
    phones,
    // And by one which shows passengers where their cart is going.
    headings,
    // And by one which referees races.
    races,
    // And by one which runs hide-and-seek.
    seekable,
    market = false,
    surveys = {},
    // The latest text or request, until it is opened or waved away.
    ring = null,
    state,
    seat,
    saved,
    request,
    releasing,
    active = false
  let lastPose,
    lastSend = -Infinity,
    lastCheck = -Infinity,
    here,
    key,
    floor
  let ownership = {},
    seq = 0,
    lastJump = 0,
    previous,
    jumpPending,
    anchor,
    stamp,
    delay = 0,
    lastTime = 0
  function now() {
    return (lastTime = Math.max(lastTime, anchor + performance.now() - stamp))
  }
  function action(type, payload) {
    if (!active) return false
    share(true)
    return wire.send({ ...payload, type })
  }
  const context = { ...api, now, action, market: () => market, connected: () => active, seated: () => panel.seated() }
  const shared = [objects(context), activities(context)]
  function sync(msg) {
    anchor = msg.now + delay
    stamp = performance.now()
    for (const controller of shared)
      controller.sync(state.world, id, state.players, state.host === id)
    api.match?.sync(state.world, id, state.players)
    api.environment(state.world, now(), state.host === id)
    invalidate()
  }
  function pose() {
    const where = rooms.location()
    if (where) {
      const room = where.current
      if (room !== here) {
        here = room
        key = rooms.reportPose().room
      }
      const chair = room.seating?.seat
      const { x, z } = chair || where.here
      const y = chair ? (chair.y ?? 1.22) - 0.77
        : room.floor?.(x, z) ?? (room.eyeHeight?.(x, z) ?? 1.66) - 1.66
      return packPose({
        room: key,
        x,
        y,
        z,
        mode: 0,
        yaw: chair?.yaw ?? p.yaw,
        pitch: p.pitch,
        sitting: !!chair,
      })
    }
    here = undefined
    const sitting = p.seat
    const { x, z } = sitting || p
    const y =
      sitting?.y ?? fleet.active?.position.y ?? (floor ?? ground(x, z)) + (mode() === 1 ? p.alt : 0)
    return packPose({
      room: '',
      x,
      z,
      y,
      // A crouched hider's body keeps its heading while the player looks round.
      yaw: sitting ? Math.PI - sitting.yaw : (crouch.body ?? p.yaw),
      pitch: p.pitch,
      mode: mode(),
      sitting: !!sitting,
      crouch: crouch.on,
    })
  }
  let pendingTravel
  // The line for a tour starts only where it would not move or turn anyone.
  function travelling() {
    if (!active || rooms.inside || api.match?.active || api.games?.running || p.knockdown ||
      document.querySelector('dialog[open]') || document.body.classList.contains('photo'))
      return null
    return fleet.active ? 'drive' : ['walk', 'fly', 'bike'][mode()]
  }
  const tours = tourClient({ send: (msg) => active && send(msg), navigation: api.navigation, ready: travelling })
  const race = raceClient({
    send: (msg) => active && send(msg),
    navigation: api.navigation,
    ready: travelling,
    where: () => pose(),
    roomNow: now,
    over: (replaced) => tours.again(replaced),
  })
  const heading = cartHeading({
    send: (msg) => active && send(msg),
    destination: () => api.navigation.destination,
  })
  const tourNotes = inviteCard(document.querySelector('#hud'), { id: 'tourInvite', note: 'tourNote' })
  const seek = hideClient({
    send: (msg) => active && send(msg),
    roomNow: now,
    name: (who) => named(who),
    yaw() {
      const m = api.cam.matrixWorld.elements
      return Math.atan2(m[2], m[0])
    },
    place: placed,
    reveal: (who, pose) => sighted(who, { pose, away: false, hidden: false }),
    conceal: (who) => sighted(who, { pose: null, away: true, hidden: true }),
    began: () => api.games?.endPractice(),
  })
  // A hidden player has come into sight, or gone from it.
  function sighted(who, change) {
    if (!state) return
    state.players = state.players.map((v) => (v.id === who ? { ...v, ...change } : v))
    peers.sync(state, id)
    tracker.sync(state, id)
    invalidate()
  }
  // The room has put us somewhere: in the area, when hiding starts.
  function placed(pose) {
    const at = { ...pose, room: '', mode: 0, pitch: 0, sitting: false }
    // A teleport still on its way no longer counts.
    finishTravel()
    request = null
    api.teleport(at)
    floor = undefined
    previous = at
    lastPose = null
    jumpPending = true
    share(true)
    invalidate()
  }
  const draft = { query: '', chosen: [] }
  const hideDraft = {}
  const named = (who) => displayName(state?.players.find((v) => v.id === who))
  const tourActions = {
    ...tours,
    show() {
      // The panel must be shut before a line can start.
      shutDialog()
      // Held back by a game or match too, not only by being indoors.
      if (!tours.show())
        tourNotes.say(rooms.inside ? 'The line starts once you are outside.' : 'The line starts when you are free to move.')
      race.supersede()
    },
    // Jump to the guide, as from the map. The room picks a safe spot.
    catchUp() {
      const leader = tours.view()?.leader
      // A refusal is said where it can be seen.
      const tell = (text) =>
        document.querySelector('dialog[open]') ? panel.event({ type: 'notice', text }) : tourNotes.say(text)
      if (leader !== undefined && leader !== id) teleport(leader, tell, () => true)
    },
  }
  const shutDialog = () => document.querySelector('dialog[open]')?.close()
  const phone = phoneClient({ send: (msg) => active && send(msg), news: (latest) => (ring = latest) })
  const phoneScreen = { with: null }
  function phoneChanged() {
    panel.badge()
    panel.refresh()
  }
  function ringing() {
    if (!ring || !phone.pending(ring)) return (ring = null)
    return phoneCard(ring, {
      name: named,
      screen: phoneScreen,
      phone,
      open: () => panel.open('Phone'),
      dismiss: () => (ring = null),
    })
  }
  const roomActions = {
    showMatch() {
      api.match?.reveal()
      shutDialog()
    },
    openGames() {
      // Opened is seen: the card does not come back for this game.
      waved = state?.game?.name ?? null
      panel.open('Games')
    },
    dismissGame: () => (waved = state?.game?.name ?? null),
    join: () => tours.join(),
    show: () => tourActions.show(),
    race: () => race.join(),
    hideJoin: () => seek.join(),
    hideOpen: () => panel.open('Games'),
  }
  const situation = () => ({
    state,
    match: { role: api.match?.role() ?? null },
    tour: tours.view(),
    race: race.view(),
    hide: seek.view(),
    name: named,
    actions: roomActions,
  })
  // One card at a time: a match first (it has a clock), then a hide-and-seek
  // invite, a race you are in, a tour, a text, an open race, a game, and where a
  // ride is going, which stays until it is dismissed. Once your race has a clock
  // too, it keeps the spot. Players in a round see no cards.
  function drawRoom(at) {
    if (at - tourDrawn < 200) return
    const dt = Math.min(1, (at - tourDrawn) / 1000)
    tourDrawn = at
    tours.tick()
    race.tick()
    const running = race.view()
    const raced = raceCard(running, named, race)
    const cart = state.carts.find((c) => c.driver === id || c.passenger === id)
    if (headings) heading.update(cart, id)
    if (!state.game) waved = null
    const racing = underWay(running)
    document.body.classList.toggle('racing', racing)
    const invited = seek.view()
    const busy = api.match?.active || (!racing && document.getElementById('matchInvite')) ||
      (invited?.in && hide.active())
    const card = busy
      ? null
      : ((racing ? raced : hideCard(invited, named, seek)) ??
        (running?.in ? raced : null) ??
        tourCard(tours.view(), named, tourActions) ??
        ringing() ??
        raced ??
        gameCard(state.game, { host: state.host, self: id, name: named, dismissed: waved, actions: roomActions }) ??
        heading.card(cart, id))
    tourNotes.show(card)
    tourNotes.tick(dt)
  }
  function finishTravel(error) {
    if (!pendingTravel) return
    clearTimeout(pendingTravel.timer)
    if (error) pendingTravel.report(error)
    pendingTravel = undefined
  }
  // `wanted` says whether a late answer should still move us.
  function teleport(target, report, wanted) {
    if (hide.restricted()) return report('No teleporting during hide-and-seek.')
    const round = state?.hide
    if ((round?.phase === 'hiding' || round?.phase === 'seeking') &&
        round.players.includes(target) && !round.out?.[target])
      return report('They are playing hide-and-seek.')
    if (pendingTravel) return report('Waiting for the room…')
    if (seat || releasing || pose()?.sitting) return report('Stand up or leave your cart first.')
    if (!active || p.knockdown) return report('Try again in a moment.')
    // Abandon unconfirmed boarding. The room still checks both cart seats,
    // and assign() releases a late grant instead of pulling us into a cart.
    request = null
    share(true)
    const token = ++seq
    const travel = { type: 'teleport', id: target, seq: token, ...surveys }
    if (!wire.send(travel)) return report('Room unavailable.')
    function cancel(error) {
      if (pendingTravel?.token !== token) return
      finishTravel(error)
      // The room may have moved us already. Restore our current position
      // before a retry so late responses never need to send another move.
      jumpPending = true
      share(true)
    }
    pendingTravel = {
      token,
      report,
      cancel,
      // From the map: only if it is still open and nothing newer was sent.
      wanted: wanted ?? (() => token === seq && !!document.querySelector('dialog[open] #atlas')),
      timer: setTimeout(() => cancel('No response. Try again.'), 4000),
    }
    return cancel
  }
  const flight = flightTrace()
  function share(force = false) {
    if (!active || seat === 'passenger' || releasing || p.knockdown) return
    const now = performance.now()
    if (!force && now - lastCheck < 90) return
    lastCheck = now
    const next = pose()
    if (!next) return
    const distance = previous ? Math.hypot(next.x - previous.x, next.z - previous.z) : Infinity
    if (!next.room && !seat && !next.sitting && (distance > 3 || jumpPending))
      next.y = next.mode === 1 ? ground(p.x, p.z) + p.alt : (api.footing ?? ground)(p.x,p.z)
    const current = JSON.stringify(next)
    if (current === lastPose && now - lastSend < (force ? 100 : 5000) && !jumpPending) return
    const seconds = Math.max(0.045, (now - lastSend) * 0.001)
    // A stalled frame in a match covers ground no faster than a sprint. Calling
    // it a jump would cost the player the ball.
    const ran = !!api.match?.running() && sprinted(distance, seconds)
    const jump =
      !seat &&
      (jumpPending ||
        !previous ||
        previous.room !== next.room ||
        (!ran && distance > (next.room ? 6 : next.mode === 1 ? 12 : next.mode === 2 ? 6 : 3)))
    const from = previous
    const via = jump ? undefined : flight.turns(from,next)
    if (wire.send({ type: 'move', pose: next, seq: ++seq, jump, via })) {
      if (jump) lastJump = seq
      // The sample just sent topples them for everyone. Stop here too.
      else if (
        !seat && !next.room &&
        // An older room lets a reversing bike pass without a fall.
        (p.pedalSpeed >= 0 || state.world.motion.rules === 2) &&
        struck(from, next, seconds, standing(next), api.blocked)
      )
        stopRolling(p)
      jumpPending = false
      previous = next
      lastPose = current
      lastSend = now
    }
  }
  // Teammates on this floor who can be walked or ridden into.
  // Which side of each teammate this player last stood clear on.
  const sides = new Map()
  const sideOf = (who) => sides.get(who) ?? sides.set(who, {}).get(who)
  const drawnAt = (q) => {
    const at = peers.position(q.id) ?? q.pose
    return { x: at.x, z: at.z, mode: q.pose.mode }
  }
  function teammates(room, y) {
    return state.players.filter(
      (q) =>
        q.id !== id &&
        !q.away &&
        q.pose &&
        q.pose.mode !== 1 &&
        q.pose.room === room &&
        Math.abs(q.pose.y - y) < 1.2 &&
        !state.carts.some((c) => c.driver === q.id || c.passenger === q.id),
    )
  }
  function standing(here) {
    const falls = state.world.motion.falls
    return teammates('', here.y)
      .filter((q) => !falls[q.id] && !q.pose.sitting)
      .map((q) => q.pose)
      .concat(
        api.walkers
          .near()
          .filter((v) => !v.fall && Math.abs(ground(v.X, v.Z) - here.y) < 1.2)
          .map((v) => ({ x: v.X, z: v.Z })),
      )
  }
  // Teammates in the way, counted where they are drawn.
  function inTheWay(from, bike) {
    const { falls } = state.world.motion
    return teammates(previous.room, previous.y)
      .filter((q) => bike || !falls[q.id])
      .flatMap((q) => {
        const drawn = drawnAt(q), at = held(from, drawn, sideOf(q.id))
        // An overlap is settled where it is; otherwise look ahead of them.
        return at === drawn ? ahead(drawn, peers.velocity(q.id), lagBehind(delay)) : [at]
      })
  }
  const solid = () => active && !seat && previous && !p.knockdown
  // Stop against a teammate, before the room has to.
  function blocks(from, to, bike, radius) {
    if (!solid()) return false
    // Fast enough to topple: the room will knock them down, so ride on.
    if (bike && firmly(p.pedalSpeed, state.world.motion.rules)) return false
    return crowded(from, to, inTheWay(from, bike), bike, radius)
  }
  // Teammates a walker should slow for and go round.
  function near(from) {
    return solid() ? inTheWay(from, false) : []
  }
  // How far to ease this player, on foot, out of a teammate they are inside.
  function separate(at, dt) {
    // Indoors, 'at' is the spot held for standing up, not the chair.
    // Nudging that spot would also call walk() and cancel the reservation.
    if (!active || seat || !previous || p.knockdown || (rooms.inside && rooms.location()?.current.seating?.seat)) return
    const { falls } = state.world.motion
    const others = teammates(previous.room, previous.y)
      .filter((q) => !falls[q.id] && !q.pose.sitting)
      .map((q) => ({ ...held(at, drawnAt(q), sideOf(q.id)), side: id < q.id ? 1 : -1 }))
    return separation(at, others, dt, 1)
  }
  function send(msg) {
    if (!active) return
    // The room judges a kick from where the player is.
    // And a tag from where the seeker stands and looks.
    if (['check', 'chat', 'board', 'emote', 'meet', 'ball', 'hide'].includes(msg.type) ||
      (msg.type === 'match' && msg.action === 'act'))
      share(true)
    return wire.send(msg)
  }
  function steering(car, offset) {
    for (const name of ['steering wheel', 'steering column'])
      car.getObjectByName(name).position.x = offset
  }
  function disembark() {
    if (!seat) return
    request = null
    seat = null
    document.body.classList.remove('cart-passenger')
    if (fleet.active) dismount()
  }
  // How near a parked cart the room lets a bike's middle come.
  function cartGap() {
    return state?.world.motion.rules === 2 ? bikeRadius : 0.52
  }
  function clearVehicleOverlap() {
    if (rooms.inside || mode() === 1) return
    const clearance = api.footing?.level?.() ? api.footing(p.x,p.z)+.5 : undefined
    // Only test the newly installed fleet. Existing support on a stair or
    // in a short drop must survive a change of room membership.
    if (mode() === 2) {
      if (
        !canRide(
          p.x,
          p.z,
          p.yaw,
          () => 0,
          (x, z, wheel) => fleet.parked(x, z, wheel ? tyreRadius : cartGap(), clearance),
        )
      )
        dismount()
    } else if (fleet.parked(p.x, p.z, .22, clearance)) dismount()
  }
  // The animation loop pauses while the full map is open.
  function refreshParking() {
    document.querySelector('dialog[open] #atlas canvas')?.dispatchEvent(new Event('parkingchange'))
  }
  function release() {
    if (!saved) return
    releasing = null
    request = null
    disembark()
    for (const [i, car] of fleet.models.entries()) {
      steering(car, 0)
      delete car.seatX
      delete car.occupied
      fleet.place(i, saved[i])
    }
    saved = null
    refreshParking()
    clearVehicleOverlap()
  }
  function park(reject = false) {
    request = null
    if (!seat && !releasing && !reject) return
    if (seat && !releasing) share(true)
    send({ type: 'park' })
    releasing = performance.now() + 650
    seat = null
    document.body.classList.remove('cart-passenger')
  }
  function assign() {
    if (!saved) {
      if (fleet.active) dismount()
      saved = fleet.models.map((car) => ({ x: car.position.x, z: car.position.z, yaw: car.yaw }))
    }
    const index = state.carts.findIndex((c) => c.driver === id || c.passenger === id)
    if (index < 0) {
      // Driver can park while the passenger is in a menu or hidden tab.
      // Catch up to the final location before choosing a safe place to stand.
      if (seat === 'passenger' && fleet.active) {
        const i = fleet.models.indexOf(fleet.active)
        const { x, z, yaw } = state.carts[i]
        fleet.place(i, state.carts[i])
        Object.assign(p, { x, z, yaw })
      }
      releasing = null
      disembark()
    }
    let changed = false
    for (const [i, c] of state.carts.entries()) {
      const car = fleet.models[i]
      if (!!car.occupied !== !!c.driver ||
          (!c.driver && (car.position.x !== c.x || car.position.z !== c.z))) changed = true
      if (!c.driver || (c.driver === id && !seat) || !car.occupied) fleet.place(i, c)
      car.occupied = c.driver
      steering(car, c.passenger ? -0.3025 : 0)
      car.seatX = c.passenger ? (c.passenger === id ? 0.3025 : -0.3025) : 0
    }
    if (changed) refreshParking()
    if (index < 0 || releasing) return
    if (!seat) {
      // A stale grant must not pull a visitor back after a jump or mode change.
      const cart = state.carts[index]
      if (
        request !== index ||
        rooms.inside ||
        mode() === 1 ||
        Math.hypot(p.x - cart.x, p.z - cart.z) > 5
      ) {
        park(true)
        return
      }
      request = null
      enterCart(fleet.models[index])
      panel.seated()
    }
    seat = state.carts[index].passenger === id ? 'passenger' : 'driver'
    document.body.classList.toggle('cart-passenger', seat === 'passenger')
  }
  function updatePose(msg) {
    const player = state.players.find((v) => v.id === msg.id)
    if (!player) return
    if (msg.jump) peers.jump(msg.id)
    player.pose = msg.pose
    const cart = state.carts.find((c) => c.driver === msg.id)
    if (cart) {
      const { x, z, yaw } = msg.pose
      Object.assign(cart, { x, z, yaw })
      const rider = state.players.find((v) => v.id === cart.passenger)
      if (rider) {
        if (msg.jump) peers.jump(rider.id)
        rider.pose = msg.pose
      }
    }
  }
  function receive(msg) {
    if (msg.type === 'joined') {
      market = msg.menu === 1
      id = msg.id
      football = msg.football
      tourable = msg.tours
      phones = msg.phones
      headings = msg.headings
      races = msg.races
      seekable = msg.hideseek
      surveys = {}
      for (const key of visitFlags) if (msg[key] === true) surveys[key] = true
      rooms.setSpaceAccess(msg.buildingSpaces, surveyAccess(surveys))
      ownership = { owner: msg.owner, saved: msg.saved }
      previous = null
      delay = 0
      lastTime = 0
      lastPose = null
      return
    }
    if (msg.type === 'state') {
      if (staleSnapshot(msg, state)) return
      const first = !active
      state = msg
      active = true
      // Read by the directions: a rider keeps further from walls in a room.
      document.body.classList.add('room-joined')
      // First: it decides what the figures and markers may show.
      seek.sync(seekable ? state.hide : null, id)
      peers.sync(state, id)
      assign()
      tracker.sync(state, id)
      tours.sync(state.tour, id)
      race.sync(state.race, id, state.host)
      phone.present(state.players.map((v) => v.id))
      if (first && !seat) clearVehicleOverlap()
      tint(state.players.find((v) => v.id === id)?.look)
      sync(msg)
      panel.update(state, id, first)
      if (first) share(true)
      invalidate()
      return
    }
    if (!active) return
    if (msg.type === 'phone') {
      phone.sync(msg, id)
      return phoneChanged()
    }
    if (msg.type === 'text') {
      phone.receive(msg)
      return phoneChanged()
    }
    if (msg.type === 'clock' || msg.type === 'world') {
      const patch = msg.type === 'world'
      if (msg.revision !== state.revision + (patch ? 1 : 0)) {
        wire.send({ type: 'resync' })
        return
      }
      if (!patch) {
        if (Number.isFinite(msg.delay)) delay = msg.delay
        anchor = msg.now + delay
        stamp = performance.now()
      }
      if (patch) {
        state.revision = msg.revision
        Object.assign(state.world, msg.changes)
        sync(msg)
        panel.happened()
      }
      return
    }
    if (msg.type === 'match') return api.match?.frame(msg)
    if (msg.type === 'hide') return seek.receive(msg)
    if (msg.type === 'notice' && api.match?.notice(msg.text)) return
    if (msg.type === 'teleportError' && msg.seq === pendingTravel?.token) {
      finishTravel('No safe landing nearby. Try again when they move.')
      return
    }
    if (msg.type === 'move' && msg.id === id && msg.teleport) {
      // A delayed response cannot replace a newer move or reopen an old map.
      if (pendingTravel?.token !== msg.teleport) return
      if (!pendingTravel.wanted()) return pendingTravel.cancel()
      finishTravel()
      lastJump = msg.teleport
      request = null
      api.teleport(msg.pose)
      floor = undefined
      previous = msg.pose
      lastPose = null
      jumpPending = true
      share(true)
      invalidate()
      return
    }
    if (msg.type === 'move' || msg.type === 'moves') {
      if (msg.type === 'moves') msg.moves.forEach(updatePose)
      else updatePose(msg)
      tracker.sync(state, id)
      return
    }
    if (msg.type === 'correct') {
      if (msg.seq < lastJump || !msg.pose || msg.pose.room !== pose()?.room || jumpPending) return
      const { x, z, yaw } = msg.pose
      if (rooms.inside) Object.assign(rooms.location().here, { x, z })
      else {
        stopRolling(p)
        Object.assign(p, { x, z })
        if (!seat && mode() !== 1) api.footing?.restoreHeight(msg.pose.y)
        // A crowded landing can require both wheels to turn into the free lane.
        if (!seat && mode() === 2 && msg.pose.mode === 2 &&
            (msg.seq === lastJump || api.footing?.level() > 0)) p.yaw = yaw
        if (mode() === 1 && msg.pose.mode === 1) p.alt = msg.pose.y - ground(x, z)
        if (seat === 'driver') {
          p.yaw = yaw
          fleet.update(p)
        }
      }
      previous = msg.pose
      lastPose = null
      invalidate()
      return
    }
    if (msg.type === 'emote') peers.emote(msg.id, reactions[msg.index])
    panel.event(msg)
  }
  // `rejoining`: the link has dropped and is being made again.
  function pause(rejoining) {
    // A dropped link keeps the conversations; leaving the room empties them.
    if (!rejoining) {
      phone.clear()
      phoneScreen.with = null
    }
    surveys = {}
    rooms.setSpaceAccess(true)
    finishTravel()
    if (active) {
      active = false
      document.body.classList.remove('room-joined')
      for (const controller of shared) controller.clear()
      api.environment(null)
      p.knockdown = undefined
      jumpPending = false
    }
    state = null
    seek.clear()
    tours.clear(rejoining)
    race.clear(rejoining)
    if (!rejoining) waved = null
    document.body.classList.remove('racing')
    ring = null
    tourNotes.clear()
    api.match?.clear(rejoining)
    peers.sync(null)
    tracker.clear()
    tint()
    release()
    here = null
    invalidate()
  }
  function begin(invite, create) {
    if (wire) return
    wire = connect(
      invite,
      create,
      receive,
      (progress) => {
        if (active) pause(true)
        panel.progress(progress, invite)
      },
      (reason) => {
        pause()
        wire = null
        panel.end(reason)
      },
    )
  }
  const panel = roomPanel({
    ownership: () => ownership,
    begin,
    send,
    leave() {
      wire?.leave()
    },
    pose,
    navigation: api.navigation,
    activity: () => (state ? happening(situation()) : []),
    hide: {
      available: () => !!seekable,
      render(root, isHost) {
        hideSection(root, seek.view(), {
          actions: seek,
          name: named,
          self: id,
          roomHost: isHost,
          quiet: !!state.players.find((v) => v.id === id)?.quiet,
          draft: hideDraft,
        })
      },
    },
    races: {
      available: () => !!races,
      render: (root, isHost) =>
        raceSection(root, race.view(), {
          isHost,
          quiet: !!state.players.find((v) => v.id === id)?.quiet,
          actions: race,
        }),
    },
    phone: {
      available: () => !!phones,
      unread: () => phone.unread(),
      close: () => phone.close(),
      render(root, isHost) {
        const others = state.players
          .filter((v) => v.id !== id)
          .map((v) => ({ id: v.id, name: named(v.id), away: v.away && !v.hidden }))
        const quiet = !!state.players.find((v) => v.id === id)?.quiet
        phoneTab(root, { phone, others, isHost, quiet, screen: phoneScreen, repaint: () => panel.refresh() })
      },
    },
    tour: {
      available: () => !!tourable,
      render(root, isHost) {
        tourTab(root, tours.view(), {
          isHost,
          self: id,
          name: named,
          draft,
          actions: tourActions,
          repaint: () => panel.refresh(),
        })
      },
    },
  })
  function link() {
    if (!location.hash.startsWith('#invite=')) return false
    const invite = invitation(location.hash)
    history.replaceState(history.state, '', location.pathname + location.search)
    panel.prompt(invite)
    return true
  }
  return {
    link,
    open: panel.open,
    hasCompany() {
      if (!active || hide.restricted()) return false
      const me = pose()
      return state.players.some(peer => peer.id !== id && !peer.away && !peer.hidden && nearby(me,peer.pose))
    },
    now,
    action,
    send,
    jump() {
      if (active && !seat) jumpPending = true
    },
    get world() {
      return state?.world
    },
    get football() {
      return active ? football : undefined
    },
    /** Where another person's figure is drawn, for a match. */
    drawn: (who) => peers.position(who),
    get host() {
      return active && state.host === id
    },
    prepare() {
      if (!active) return
      const t = now()
      api.environment(state.world, t, state.host === id)
      for (const controller of shared) controller.tick(t)
      const was = p.knockdown
      const down = applyFall(p, mode(), state.world.motion, id, t)
      if (was && !down) {
        const from = { x: was.originX, z: was.originZ }
        Object.assign(p, clearLanding(p, from, (x, z) => api.blocked(x, z)))
      }
      if (down) {
        if (mode() !== 0) dismount()
        if (p.knockdown.y !== undefined) api.footing?.restoreHeight(p.knockdown.y)
        stopRolling(p)
        invalidate()
      }
      return down
    },
    map(...args) {
      tracker.map(...args)
    },
    get playerId() {
      return id
    },
    get connected() {
      return active
    },
    get passenger() {
      return seat === 'passenger'
    },
    // A runner beside a pitch is not to be pulled into the match.
    hoopsReserved: () => active && hoopsReserved(race.view()),
    racing: () => active && underWay(race.view()),
    // In a round of hide-and-seek, here or in practice.
    hiding: () => active && hide.restricted(),
    blocks,
    separate,
    near,
    get cartGap() {
      return cartGap()
    },
    park,
    offer(cart) {
      const index = fleet.models.indexOf(cart)
      const car = state.carts[index]
      if (car.passenger || releasing) return
      return [
        car.driver ? 'Ride along' : 'Drive cart',
        () => {
          const sent = send({ type: 'board', index, seat: car.driver ? 'passenger' : 'driver' })
          request = sent ? index : null
        },
      ]
    },
    move(dt) {
      if (!active) return
      if (releasing && performance.now() >= releasing) park()
      if (peers.advance(state, id, dt)) invalidate()
      if (seat === 'passenger' && fleet.active) {
        const { position, yaw } = fleet.active
        // Smooth the motor sound across packets without letting a rider
        // apply their own throttle, or replay the distance after a pause.
        const travel = (position.x - p.x) * Math.sin(yaw) - (position.z - p.z) * Math.cos(yaw)
        const speed = dt && Math.abs(travel) < 5 ? travel / dt : 0
        p.speed +=
          (Math.max(-cruise, Math.min(2 * cruise, speed)) - p.speed) * (1 - Math.exp(-dt * 6))
        Object.assign(p, { x: position.x, z: position.z, yaw })
      }
    },
    // Fast flight can round a corner in a single frame. Keep the same
    // ground-relative eye height as the collision probe on that substep.
    flightStep(at) {
      if (!active || previous?.mode!==1 || jumpPending) return
      flight.record(previous,packPose({
        ...previous, x:at.x, z:at.z, y:ground(at.x,at.z)+at.alt,
      }))
    },
    tick(now, y, dt) {
      floor = y
      if (!active) return
      drawRoom(now)
      share()
      const me = pose()
      flight.record(previous,me)
      if (me && peers.draw(state, me, now, dt, context.now())) invalidate()
      if (!rooms.inside) {
        peers.labels(state)
        tracker.tick(now, me)
      }
    },
    get windowChanged() {
      return active && peers.windowChanged
    },
    indoor(painted) {
      if (!active) return
      drawRoom(performance.now())
      peers.labels(state)
      tracker.tick(performance.now(), pose())
      if (painted) peers.painted()
    },
  }
}
