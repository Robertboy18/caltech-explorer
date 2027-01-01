// The room's match as one member meets it (spec section 9): subscribing to it,
// the invitation and lobby cards, joining by standing near, joining or watching
// from anywhere, and coming back. It owns the room host; index.js puts a match
// on the screen for whoever role() says is playing or watching.
import { V } from '../match/config.js'
import { court, yawFromFace } from '../match/court.js'
import { toWorld } from '../gameplay/soccer.js'
import { outsideBy } from './area.js'
import { roomHost } from './online.js'
import { inviteCard } from './inviteCard.js'
import { playsOffside } from './setup.js'
import { NOTICES, full, invitationCard, lobbyCard, updateCard, watchingCard } from './inviteText.js'

// Someone on foot or a bike this near the court joins after so many seconds.
const joinsWithin = 20, patience = 5
// A match being played is drawn for members this near who are not in it.
const seenWithin = 150
// A watcher further off than this is brought to the touchline.
const watchFrom = 40, aside = 3
// Milliseconds: how long a press asks for the place that follows it, and how
// long a place is waited for once a dropped link is back.
const asking = 5000, returning = 3000

/**
 * @param {object} options
 * @param {()=>object|undefined} options.room  the joined room (main's social):
 *   football, send(msg), now(), drawn(id), racing(), hiding()
 * @param {Element|undefined} options.root  the #hud element
 * @param {{x:number, z:number}} options.p  my player
 * @param {()=>({x:number, z:number, yaw:number}|null)} options.pose  null while
 *   I cannot play
 * @param {()=>boolean} options.canPlay  on foot or a bike, outdoors and free
 * @param {(at:{x:number, z:number, yaw:number})=>void} options.place
 * @param {()=>boolean} options.soloActive
 * @param {()=>void} options.leaveSolo
 * @param {()=>void} options.unlock  sound, from a press
 */
export function sharedMatch({ room, root, p, pose, canPlay, place, soloActive, leaveSolo, unlock }) {
  const card = inviteCard(root)
  let record = null, me, players = [], host = null, subscribed = false
  // By match id: the one I watch, have left or waved away, was playing in and
  // was taken off; and the one not to pull me in by itself.
  let watching = '', left = '', dismissed = '', seated = '', dropped = '', waived = ''
  let team = -1, countdown = null
  // When I last asked for a place; the one held over a dropped link, {id,
  // since}; and a match I have left without yet being able to say so.
  let askedAt = -Infinity, lost = null, owed = ''

  const clock = () => room()?.now() ?? 0
  const ask = () => (askedAt = clock())
  const send = (msg) => Boolean(room()?.send({ type: 'match', ...msg }))
  const mine = () => record?.roster.find((r) => r.id === String(me))
  const running = () => Boolean(record) && record.phase !== 'done'
  const organiser = () => Boolean(record) && record.organiser === String(me)
  // A match run by another version of the sim than this page has: it can be
  // neither shown nor joined until the page is updated.
  const stale = () => Boolean(record) && record.v !== V

  function role() {
    if (!record || stale()) return null
    if (mine() && left !== record.id) return 'play'
    return watching === record.id ? 'watch' : null
  }

  function hosting() {
    host ??= roomHost({
      me: () => me,
      record: () => record,
      send: (msg) => Boolean(room()?.send(msg)),
      now: clock,
      pose,
      place,
      drawn: (id) => room()?.drawn(id),
      wanted: () => clock() - askedAt < asking,
      absent: giveUp,
    })
    return host
  }

  // Frames come only to those who ask, and asking takes back a held place.
  function subscribe() {
    if (record && !stale() && !subscribed) subscribed = send({ action: 'watch' })
  }

  // Hand back a place that is not one to take up, and offer it again.
  function giveUp() {
    send({ action: 'leave' })
    left = dropped = waived = record.id
    seated = ''
  }

  // Whether my place in a match may still come back after a dropped link.
  function holding() {
    if (!lost) return false
    return lost.since === null || clock() - lost.since < returning
  }

  // What the room shows of a held place, once the link is back.
  function regain() {
    if (owed && record.id === owed) {
      owed = ''
      send({ action: 'leave' })
    }
    if (!lost) return
    if (record.id !== lost.id || mine()) lost = null
    else lost.since ??= clock()
  }

  // Notice being put in, and being taken off by the room.
  function follow() {
    const seat = mine()
    // A place held over a dropped link is not taken up from a solo match.
    if (seat && left !== record.id && soloActive()) return giveUp()
    if (seat && left !== record.id) {
      // Playing ends watching: being taken off later offers the place back.
      watching = ''
      seated = record.id
      team = seat.team
      dropped = ''
    } else if (!seat && seated === record?.id && running()) {
      dropped = waived = record.id
      seated = ''
    }
  }

  // A match that stops before full time goes without a word from the room.
  function stopped(was) {
    if (!was || was.phase === 'done') return
    if ([seated, dropped, watching].includes(was.id)) card.say('The match has ended.')
  }

  /** @param {0|1} [side]  the colour chosen, else my old one or either */
  function join(side) {
    if (!running() || stale()) return
    const back = dropped === record.id
    ask()
    left = dismissed = ''
    waived = record.id
    countdown = null
    unlock()
    if (soloActive()) leaveSolo()
    send({ action: 'join', team: side ?? (back ? team : -1) })
  }

  function touchline() {
    const field = court(record.pitch, record.format)
    if (canPlay() && outsideBy(field, p.x, p.z) <= watchFrom) return
    const [x, z] = toWorld(record.pitch, 0, field.halfWidth + aside)
    place({ x, z, yaw: yawFromFace(record.pitch, 0, -1) })
  }

  // A round of hide-and-seek holds whoever is in it: no cards, and no moving.
  const hiding = () => Boolean(room()?.hiding?.())

  function watch() {
    if (!record || hiding()) return
    watching = waived = record.id
    countdown = null
    unlock()
    if (soloActive()) leaveSolo()
    touchline()
  }

  function leave() {
    if (holding()) {
      // Said now if the link is back, else once it is.
      left = lost.id
      if (!send({ action: 'leave' })) owed = lost.id
      lost = null
      return
    }
    if (role() === 'watch') {
      watching = ''
      return
    }
    if (!record || !mine()) return
    send({ action: 'leave' })
    left = waived = record.id
    seated = ''
  }

  // Whether standing where I am should put me in the match.
  const pulled = () => running() && !stale() && !mine() && !soloActive() && canPlay() && !full(record) &&
    !room()?.racing?.() && !hiding() &&
    ![waived, dismissed, watching].includes(record.id) &&
    outsideBy(court(record.pitch, record.format), p.x, p.z) <= joinsWithin

  function count(dt) {
    if (!pulled()) {
      countdown = null
      return
    }
    countdown = countdown === null ? patience : countdown - dt
    if (countdown <= 0) join()
  }

  function shown() {
    if (!running() || holding() || hiding()) return null
    const dismiss = () => {
      dismissed = record.id
      countdown = null
    }
    if (stale()) return dismissed === record.id ? null : updateCard({ record, dismiss })
    const now = role()
    if (now === 'play') {
      if (record.phase !== 'lobby') return null
      return lobbyCard({
        record, players, organiser: organiser(),
        seconds: Math.max(0, Math.ceil((record.startsAt - (room()?.now() ?? 0)) / 1000)),
        start: () => (unlock(), send({ action: 'start' })),
        cancel: () => send({ action: 'end' }),
        leave,
        team: mine().team,
        swap: join,
      })
    }
    if (now === 'watch') return watchingCard({ record, join: () => join(), stop: leave })
    if (dismissed === record.id) return null
    return invitationCard({
      record, players, me: String(me), dropped: dropped === record.id, countdown,
      join: () => join(),
      pick: join,
      watch,
      dismiss,
      wait: () => {
        waived = record.id
        countdown = null
      },
    })
  }

  return {
    role,
    /** Put a waved-away invitation back up. */
    reveal: () => (dismissed = ''),
    join,
    leave,
    organiser,
    running,
    holding,
    /** Whether the room can host a match. */
    canInvite: () => Boolean(room()?.football) && !(running() && stale()),
    get host() {
      return hosting()
    },
    /** @param {object} choice  from the setup card */
    invite({ pitch, format, level, minutes, walls, offside, decider }) {
      unlock()
      ask()
      send({
        action: 'create', field: pitch, format, level, minutes,
        offside: playsOffside({ format, offside }) ? 1 : 0, decider: decider ? 1 : 0, walls: walls ? 1 : 0,
      })
    },
    rematch: () => (ask(), send({ action: 'rematch' })),
    /** A snapshot or change of the room's world. */
    sync(world, id, list) {
      const was = record
      record = world?.football ?? null
      me = id
      players = list ?? []
      if (!record) {
        lost = null
        return stopped(was)
      }
      subscribe()
      regain()
      follow()
    },
    frame(msg) {
      hosting().frame(msg)
    },
    /** The room has gone; `rejoining` if it may come back. */
    clear(rejoining = false) {
      const held = role() === 'play' ? record.id : holding() ? lost.id : ''
      lost = rejoining && held ? { id: held, since: null } : null
      record = host = null
      subscribed = false
      countdown = null
      card.hide()
    },
    /** @returns {boolean} whether the notice was about a match */
    notice(text) {
      if (!NOTICES.includes(text)) return false
      card.say(text)
      // The colour they had has filled: take either next time.
      if (text === 'That team is full.') team = -1
      return true
    },
    /** @param {number} dt  seconds */
    tick(dt) {
      subscribe()
      count(dt)
      card.show(shown())
      card.tick(dt)
    },
    /** @returns {object|null} the match to draw for someone who is not in it */
    ambient(at) {
      if (!record || stale() || record.phase !== 'playing' || role() || soloActive()) return null
      if (outsideBy(court(record.pitch, record.format), p.x, p.z) > seenWithin) return null
      return hosting().view(at, true)
    },
  }
}
