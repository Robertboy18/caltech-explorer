import { transferAt } from '../world/fairchild/fairchildPlan'
import { roomObjects, useRoomObjects } from '../interiors/roomObjects'
import { brewTime, returnTime } from '../gameplay/roomRules'
import { restoreCannon, saveCannon } from '../world/fleming/fleming'

// The room clock advances while menus are open and when a player is away
// from an object. Reconstruct each view from the latest accepted action.
export function objects(api) {
  const { p, rooms } = api
  let data,
    id,
    players,
    solo,
    request,
    elevator,
    serial = 0
  let releasing = 0,
    sentTip = -Infinity,
    pendingLift
  const now = () => api.now()
  const send = (action, extra) => api.action('object', { action, ...extra })
  const stand = () => {
    rooms.location()?.current.seating?.stand()
    p.seat = null
    p.seatArm = undefined
  }
  function reset() {
    stand()
    rooms.location()?.current.projection?.stop()
    rooms.invalidate()
    api.invalidate()
  }
  function currentSeat() {
    return rooms.inside ? rooms.location()?.current.seating?.seat : p.seat
  }
  function release() {
    if (now() >= releasing && send('stand')) releasing = now() + 600
  }
  function checkSeat() {
    const grant = data.seats[id]
    const seat = currentSeat()
    if (seat && (!grant || Math.hypot(seat.x - grant.x, seat.z - grant.z) > 0.01)) stand()
    const location = rooms.location()
    const at = location?.here ?? p
    if (
      request &&
      (request.model !== location?.current ||
        now() > request.expires ||
        (!location && api.mode() !== 0) ||
        Math.hypot(request.x - at.x, request.z - at.z) > 0.4)
    )
      request = null
    if (!grant || currentSeat()) return
    if (request?.serial !== grant.serial) return release()
    if (location) {
      // A short step can change rows before the room grants the chair.
      // Check the live option without invoking a different interaction.
      const seat = location.current.seating?.action(at, performance.now())?.[2]
      if (!seat || !(Math.hypot(seat.x-grant.x,seat.z-grant.z) <= .01)) {
        request = null
        return release()
      }
    }
    const take = request.take
    request = null
    take()
    if (currentSeat()) api.seated?.()
  }
  const controller = {
    now,
    get cannon() {
      return data.cannon
    },
    get projector() {
      return data.projector
    },
    get elevator() {
      return data.elevator
    },
    get id() {
      return id
    },
    get orders() {
      return data.orders
    },
    lifting(who) {
      return data.cannon.phase === 'rising' && data.cannon.owner === who
    },
    tip() {
      if (now() - sentTip > 350 && send('tip')) sentTip = now()
    },
    lift(spot, begin) {
      if (send('lift', { side: spot.side })) pendingLift = { begin, expires: now() + 1800 }
    },
    sit(seat, take) {
      const location = rooms.location()
      const { x, z } = location?.here ?? p
      if (!data.seats[id] && send('sit', { x: seat.x, z: seat.z, serial: ++serial }))
        request = { serial, x, z, take, model: location?.current, expires: now() + 1800 }
    },
    project(on) {
      send('project', { on })
    },
    ride(to, arrive) {
      if (send('elevator', { to }))
        elevator = { to, arrive, model: rooms.location()?.current, sent: now() }
    },
    doorDistance(x, z) {
      let distance = rooms.inside || api.mode() === 1 ? Infinity : Math.hypot(p.x - x, p.z - z)
      for (const visitor of players) {
        if (visitor.id === id) continue
        const pose = visitor.pose
        if (visitor.away || !pose || pose.room || pose.mode === 1) continue
        distance = Math.min(distance, Math.hypot(pose.x - x, pose.z - z))
      }
      return distance
    },
    get menu() {
      return api.market?.() === true
    },
    order(selection) {
      if (Array.isArray(selection)) return this.menu && send('orderMenu', { basket:selection })
      return send('order', { pastry:selection })
    },
    collect(ticket) {
      send('collect', { ticket })
    },
    ticket() {
      return data.orders.find((q) => q.owner === id && !q.collected)
    },
    service() {
      const at = now()
      const current = data.orders.find((q) => q.start <= at && at < q.start + brewTime + returnTime)
      const waiting = data.orders.filter(
        (q) => !q.collected && at >= q.start + brewTime + returnTime,
      )
      if (!current && !waiting.length) return null
      return {
        elapsed: current ? at - current.start : brewTime + returnTime,
        collected: !current || current.collected,
        pastry: current?.pastry,
        drink: current?.drink,
        waiting,
      }
    },
  }
  return {
    sync(world, owner, roster) {
      data = world.objects
      players = roster
      id = owner
      if (roomObjects !== controller) {
        solo = saveCannon()
        reset()
        useRoomObjects(controller)
      }
      if (pendingLift && now() <= pendingLift.expires && controller.lifting(id)) {
        pendingLift.begin()
        pendingLift = null
      }
      checkSeat()
    },
    tick() {
      if (roomObjects !== controller) return
      if (request || data.seats[id] || currentSeat()) checkSeat()
      if (elevator) {
        const car = data.elevator
        const location = rooms.location()
        // The shared car still travels if the caller walks out before arrival.
        if (
          !location ||
          elevator.model !== location.current ||
          transferAt(location.current.level, location.here) !== 'lift' ||
          now() - elevator.sent > 9000
        )
          elevator = null
        else if (
          car?.owner === id &&
          car.to === elevator.to &&
          car.start >= elevator.sent - 500 &&
          now() >= car.end
        ) {
          const { arrive } = elevator
          elevator = null
          arrive()
        }
      }
    },
    clear() {
      if (roomObjects !== controller) return
      useRoomObjects(undefined)
      reset()
      restoreCannon(solo)
      solo = data = players = request = pendingLift = elevator = null
      sentTip = -Infinity
      releasing = 0
    },
  }
}
