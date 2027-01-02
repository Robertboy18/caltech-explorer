// A room visitor's side of hide-and-seek: the round the screens read, the
// room's private messages, the invite card and the Games tab section.
import { el } from '../../matchPlay/cardDom.js'
import { areaFor, areas, times } from '../../rules/hide.js'
import { hide } from './index.js'
import { foundText, hintText, missText, statusLine } from './hud.js'

// Milliseconds a note and a whistle stay up.
const noteFor = 4000,
  whistleFor = 5000
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * @param {object} c
 * @param {(message:object) => unknown} c.send
 * @param {() => number} c.roomNow
 * @param {(id:number) => string} c.name
 * @param {() => number} c.yaw  the way the camera faces
 * @param {(pose:object) => void} c.place  the room has moved this visitor
 * @param {(id:number, pose:object) => void} c.reveal  a hidden player is in sight
 * @param {(id:number) => void} c.conceal  and has gone from sight
 * @param {() => void} [c.began]  this visitor has just joined a round
 */
export function hideClient({ send, roomNow, name, yaw, place, reveal, conceal, began }) {
  let record = null,
    self,
    mine = false,
    note = null,
    whistle = null,
    hint = null,
    waved = null,
    missed = -Infinity,
    calls = 0
  const command = (action, extra) => send({ type: 'hide', action, ...extra })
  const source = { round, tag }

  const member = () =>
    !!record && record.phase !== 'ended' && record.players.includes(self) && !record.out?.[self]
  const hidersOf = () =>
    record.players.filter((id) => !record.first.includes(id) && !record.out?.[id])
  const results = () =>
    record.players
      .map((id) => ({
        name: name(id),
        seeker: record.first.includes(id),
        found: !!record.found?.[id],
        points: record.scores?.[id] ?? 0,
        you: id === self,
        ...(record.out?.[id] && { out: record.out[id] }),
      }))
      .sort((a, b) => b.points - a.points)

  function round() {
    if (!member()) return null
    const { phase, found = {} } = record
    const role = record.seekers.includes(self) ? 'seeker' : found[self] ? 'watching' : 'hider'
    const hiders = hidersOf()
    const now = roomNow()
    return {
      key: 'room-' + record.id,
      phase,
      role,
      area: areaFor(record.area),
      left: Math.max(0, record.until - now),
      hiders: hiders.filter((id) => !found[id]).length,
      total: hiders.length,
      note: statusLine({ phase, role, hint, hosting: record.host === self }),
      solo: false,
      result: phase === 'reveal' ? results() : null,
      message: note && note.until > now ? { text: note.text } : null,
      whistle:
        whistle && whistle.until > now
          ? { key: whistle.key, near: whistle.near, turn: wrap(whistle.bearing - yaw()) }
          : null,
      quit: () => command('leave'),
    }
  }

  function tag() {
    if (roomNow() - missed >= times.missWait) command('tag')
  }

  function forget() {
    note = whistle = hint = null
    missed = -Infinity
  }

  return {
    /** @param {object|null} next  the snapshot's `hide` */
    sync(next, id) {
      self = id
      if (next?.id !== record?.id) forget()
      record = next
      const joined = member()
      if (joined && !mine) began?.()
      mine = joined
      // A practice round keeps the screens unless this visitor is in this one.
      if (joined) hide.use(source)
      else hide.release(source)
    },
    /** A private `hide` message. */
    receive(msg) {
      const now = roomNow()
      const say = (text) => (note = { text, until: now + noteFor })
      if (msg.event === 'place') place(msg.pose)
      else if (msg.event === 'seen') reveal(msg.id, msg.pose)
      else if (msg.event === 'lost') conceal(msg.id)
      else if (msg.event === 'found') say(foundText(msg.id, msg.by, self, name))
      else if (msg.event === 'miss') {
        missed = now
        say(missText)
      } else if (msg.event === 'hint') {
        hint = msg.quarter
        say(hintText(hint))
      } else if (msg.event === 'whistle')
        whistle = { key: ++calls, bearing: msg.bearing, near: !!msg.near, until: now + whistleFor }
    },
    clear() {
      record = null
      mine = false
      forget()
      hide.release(source)
    },
    /** The room's round as the card, list and panel need it. Never positions. */
    view() {
      if (!record) return null
      return {
        id: record.id,
        area: areaFor(record.area),
        host: record.host,
        phase: record.phase,
        players: record.players,
        in: member(),
        hosting: record.host === self,
        wait: Math.max(0, record.until - roomNow()),
        dismissed: waved === record.id,
        results: record.phase === 'ended' ? results() : null,
      }
    },
    create: (area) => command('create', { area }),
    join: () => command('join'),
    leave: () => command('leave'),
    start: () => command('start'),
    cancel: () => command('cancel'),
    dismiss: () => (waved = record?.id),
  }
}

/** The invite every member not yet in the round gets while it can be joined. */
export function hideCard(view, name, actions) {
  if (!view || view.phase !== 'lobby' || view.in || view.hosting || view.dismissed) return null
  return {
    key: `hide-${view.id}`,
    title: `${name(view.host)} started hide-and-seek at ${view.area.name}`,
    lines: [
      `Starts in ${Math.ceil(view.wait / 1000)} s · ${view.players.length} in. Joining takes you there.`,
    ],
    buttons: [
      { label: 'Join', primary: true, press: actions.join },
      { label: '×', name: 'Dismiss', small: true, press: actions.dismiss },
    ],
  }
}

const stages = { lobby: 'waiting to start', hiding: 'hiding', seeking: 'seeking', reveal: 'results' }

/**
 * @param {HTMLElement} root  the Games tab
 * @param {object|null} view  the client's view
 * @param {{actions:object, name(id:number):string, self:number, roomHost:boolean,
 *   quiet?:boolean, draft:{area?:string}}} c
 */
export function hideSection(root, view, { actions, name, self, roomHost, quiet, draft }) {
  const doc = root.ownerDocument
  const button = (text, press, style = '') =>
    el(doc, 'button', { type: 'button', text, onclick: press, class: style })
  const line = (text, style = '') => el(doc, 'p', { text, class: style })
  root.append(el(doc, 'h3', { class: 'room-races', text: 'Hide-and-seek' }))
  if (!view || view.phase === 'ended') {
    if (view?.results)
      root.append(
        line(`Last round · ${view.area.name}`, 'room-subhead'),
        line(view.results.map((r) => `${r.name} ${r.points}`).join(' · ')),
      )
    const select = el(doc, 'select', { 'aria-label': 'Area', 'data-key': 'hide-area' },
      ...areas.map((a) => el(doc, 'option', { value: a.id, text: a.name })))
    draft.area ??= areas[0].id
    select.value = draft.area
    select.onchange = () => (draft.area = select.value)
    const open = button('Start hide-and-seek', () => actions.create(draft.area), 'room-action')
    if (quiet) open.setAttribute('disabled', '')
    root.append(
      line(
        quiet
          ? 'The host has muted you, so you cannot start a round.'
          : 'Everyone is invited. Players are moved to the area when hiding starts.',
      ),
      select,
      open,
    )
    return
  }
  const lobby = view.phase === 'lobby'
  const runs = view.hosting || roomHost
  root.append(
    line(`${view.area.name} · ${stages[view.phase]}`, 'room-intro'),
    line('In: ' + view.players.map((id) => name(id) + (id === self ? ' (you)' : '')).join(', ')),
  )
  if (lobby && !view.in) root.append(button('Join', actions.join, 'room-action'))
  if (lobby && runs) {
    const start = button('Start now', actions.start, 'room-action')
    if (view.players.length < 2) start.setAttribute('disabled', '')
    root.append(start)
  }
  if (view.in && view.phase !== 'reveal')
    root.append(button(lobby ? 'Leave' : 'Leave round', actions.leave))
  // Once under way, only the room's host can call a round off.
  if (roomHost || (view.hosting && lobby))
    root.append(button('Cancel round', actions.cancel, 'room-exit'))
}
