import { cart, patrol, craft } from '../gameplay/exhibits'
import { relay, patrols, spots } from '../rules/relay'
import { launch } from '../rules/flight'
import { freeThrow } from '../rules/hoops'
import { sprintStep } from '../rules/sprint'
import { displayName } from './protocol'

// Only the room decides when an activity starts, what was hit and how it
// ends. Late joiners can recreate the current frame without replaying inputs.
export function activities(api) {
  const { scene, rooms, ground } = api
  let view, crate, guards, rocket, trajectory, throwPath, observedCourt

  function huntFrame(hunt, t, pose) {
    crate ??= cart(scene)
    guards ??= [0, 1, 2].map(() => patrol(scene))
    crate.visible = true
    const [x, z] =
      hunt.carrying && pose
        ? [pose.x + Math.sin(pose.yaw) * 2.6, pose.z - Math.cos(pose.yaw) * 2.6]
        : spots[hunt.spot]
    crate.position.set(x, ground(x, z), z)
    crate.children.at(-1).visible = !hunt.carrying
    patrols(t).forEach(([x, z], i) => {
      guards[i].visible = true
      guards[i].position.set(x, ground(x, z), z)
    })
    if (!pose) return
    const hint = relay({ ...hunt, elapsed: t, until: 120 - t }, pose.x, pose.z)
    if (!hint.result)
      return (
        (hunt.carrying ? 'Rolling east to Fleming' : hint.signal + ' · Find the cart') +
        ' · ' +
        Math.round(hint.d) +
        ' m · ' +
        Math.ceil(120 - t) +
        ' s'
      )
  }

  function flightFrame(flight, t, cam) {
    if (trajectory?.start !== flight.start)
      trajectory = { start: flight.start, track: launch(...flight.settings).track }
    const q = trajectory.track[Math.floor(t * 100)]
    if (!q) return
    rocket ??= craft(scene)
    rocket.g.visible = true
    const y = ground(-24, -82) + q.h
    rocket.g.position.set(-24, y, -82)
    rocket.g.rotation.z = q.lean
    rocket.fire.visible = q.thrust > 0
    if (cam) {
      cam.position.set(-24, ground(-24, -82) + 2 + q.h * 0.78, -68 + q.h * 0.06)
      cam.lookAt(-24, y + 2, -82)
      return (
        'Altitude · ' +
        q.h.toFixed(1) +
        ' m · Velocity · ' +
        q.v.toFixed(1) +
        ' m/s · Thrust · ' +
        q.thrust.toFixed(1) +
        ' N · Drag · ' +
        Math.abs(q.drag).toFixed(1) +
        ' N'
      )
    }
  }

  function ballFrame(court, h, now) {
    if (observedCourt && observedCourt !== court) observedCourt.practice = null
    observedCourt = court
    if (!court) return
    court.practice = h
    if (!h) return
    if (h.ball) {
      const t = Math.max(0, (now - h.ball.start) / 1000)
      if (throwPath?.start !== h.ball.start)
        throwPath = { start: h.ball.start, sample: freeThrow(h.ball.power) }
      court.ball.position.set(...throwPath.sample(t))
      court.ball.rotation.x = t * 8
    } else court.ball.position.set(0, 1.76, 5)
  }

  function draw(cam, playing) {
    const { data: a, id } = view
    const now = api.now()
    let message
    if (a.hunt) {
      const pose = a.hunt.id === id ? api.p : view.players.find((p) => p.id === a.hunt.id)?.pose
      const hint = huntFrame(a.hunt, Math.max(0, (now - a.hunt.start) / 1000), pose)
      if (playing === 'hunt' && a.hunt.id === id) message = hint
    }
    if (a.rocket) {
      const owner = playing === 'rocket' && a.rocket.id === id
      const telemetry = flightFrame(
        a.rocket,
        Math.max(0, (now - a.rocket.start) / 1000),
        owner ? cam : null,
      )
      if (owner) message = telemetry
    }
    ballFrame(rooms.inGym ? rooms.location()?.current : null, a.hoops, now)
    return message
  }
  function raceFrame() {
    const race = view.data.sprint
    if (race?.id !== view.id) return
    const state = { ...race.state, last: race.state.last ?? -Infinity }
    sprintStep(state, (api.now() - race.start) / 1000 - 3 - state.time)
    return { ...state, cue: race.cue }
  }
  function reset(data) {
    if (!data?.hunt && crate) {
      crate.visible = false
      for (const g of guards) g.visible = false
    }
    if (!data?.rocket && rocket) rocket.g.visible = false
    if (!data?.hoops) ballFrame(null)
  }
  return {
    sync(world, id, players, host) {
      const data = world.activities
      if (!data) return
      reset(data)
      view = {
        id,
        host,
        data,
        players,
        draw,
        raceFrame,
        now: () => api.now(),
        status(key) {
          const active = data[key]
          const owner = players.find((p) => p.id === active?.id)
          if (owner) return displayName(owner) + ' · In progress'
          return data.results[key]?.message
        },
        send(action, fields = {}) {
          if (api.connected()) api.action('activity', { action, ...fields })
        },
      }
      api.games.share(view)
      api.customs.share(view)
      api.replay.share(view)
    },
    tick() {
      const a = view?.data
      if (!a) return
      if (a.rocket || a.hunt || a.quake || (a.hoops?.ball && api.rooms.inGym)) api.invalidate()
    },
    clear() {
      if (!view) return
      reset(null)
      view = trajectory = throwPath = undefined
      api.games.share(null)
      api.customs.share(null)
      api.replay.share(null)
    },
  }
}
