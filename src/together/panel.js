import { savedWorlds, forget, lastVisit, forgetVisit } from './owned'
import { $, dialog, modal, icon } from '../app/ui'
import { puzzles } from '../rules/stack'
import { colors, course, nearby, nicknames, displayName, phrases, reactions } from './protocol'
import './together.css'
import { presence } from './presence'

const local = import.meta.env.MODE === 'rooms'
const practice = import.meta.env.MODE === 'practice'

function element(tag, text, style) {
  const item = document.createElement(tag)
  if (text) item.textContent = text
  if (style) item.className = style
  return item
}
const line = (text, style) => element('p', text, style)
const group = (style = '') => element('div', null, style)
function button(label, fn, style) {
  const item = element('button', label, style)
  item.type = 'button'
  item.onclick = fn
  return item
}
function link(invite) {
  const url = new URL(location.pathname, location.origin)
  url.hash = 'invite=' + invite.room + '.' + invite.key
  return String(url)
}
const shades = ['Tangerine', 'Sky', 'Jade', 'Iris', 'Ochre', 'Rose', 'Lagoon', 'Clay']

export function roomPanel({
  begin, send, leave, pose, navigation, ownership, tour, activity, phone, races, hide: seeking,
}) {
  let state,
    id,
    invite,
    progress,
    removing,
    planning,
    relay,
    section = 'People',
    aliasDraft,
    draft = '',
    message = '',
    timer,
    expire
  let questions = [],
    chat = []
  const launch = button('', () => open())
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    phone?.close()
    $('#room-panel')?.remove()
    if (progress) bubble.textContent = progress
  })
  launch.id = 'together'
  launch.title = 'Play together'
  launch.setAttribute('aria-label', 'Play together')
  launch.innerHTML = icon('live')
  $('#settings').before(launch)
  const bubble = element('output')
  bubble.id = 'room-flash'
  $('#hud').append(bubble)
  const member = (key) => state?.players.find((a) => a.id === key)
  const name = (key) => displayName(member(key))
  const host = () => id === state?.host
  // What someone is doing in the round of hide-and-seek under way, if in it.
  function part(key) {
    const round = state?.hide
    if (!['hiding', 'seeking', 'reveal'].includes(round?.phase)) return
    if (!round.players.includes(key) || round.out?.[key]) return
    return round.seekers.includes(key) ? 'Seeking' : round.found?.[key] ? 'Found' : 'Hiding'
  }
  // A hider out of sight is sent as away, but has not gone anywhere.
  const gone = (player) => player.away && !player.hidden
  const active = () => dialog.open && $('#room-panel')
  const mates = presence(notice)

  function notice(text) {
    const status = active() && $('#room-notice')
    if (!status && !active()) bubble.textContent = text
    if (status) status.textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => {
      // A lost connection stays on screen after other notices pass.
      bubble.textContent = active() ? '' : progress || ''
      if (status) status.textContent = ''
    }, 4500)
  }
  function clearRelay() {
    planning?.abort()
    if (relay) {
      // Done with: a race that set this line aside must not put it back.
      relay.stale = true
      navigation.stopFor(relay)
    }
    relay = null
  }
  function clear() {
    clearRelay()
    message = ''
    draft = ''
    aliasDraft = undefined
    questions.length = chat.length = 0
    section = 'People'
    removing = null
    clearTimeout(expire)
    clearTimeout(timer)
    bubble.textContent = ''
    mates.reset()
    delete launch.dataset.count
    delete launch.dataset.review
  }
  function prune() {
    const now = Date.now()
    // The room withdraws a draft when the hosting moves.
    questions = questions.filter(
      (q) => host() && q.expires > now && member(q.id) && !member(q.id).quiet && !member(q.id).away,
    )
    chat = chat.filter((row) => row.expires > now).slice(-12)
    badge()
    clearTimeout(expire)
    const end = Math.min(...questions.concat(chat).map((row) => row.expires))
    if (Number.isFinite(end))
      expire = setTimeout(
        () => {
          prune()
          refresh()
        },
        Math.max(50, end - now + 15),
      )
  }
  // Messages and requests waiting for this visitor.
  function badge() {
    const waiting = questions.length + (phone?.unread() ?? 0)
    if (waiting) launch.dataset.review = String(waiting)
    else delete launch.dataset.review
  }
  /** @param {string} [show]  a tab to open on */
  function open(show) {
    removing = null
    if (questions.length) section = 'Nearby'
    if (typeof show === 'string') section = show
    bubble.textContent = ''
    modal(state ? 'Private room' : 'Play together', '<section id="room-panel"></section>', 'live')
    refresh()
  }
  function refresh() {
    const root = active()
    if (!root) return
    const current = document.activeElement
    const focusKey = (b) => b.dataset.key || b.getAttribute('aria-label') || b.textContent
    const focus = root.contains(current) ? focusKey(current) : null
    const start = current.selectionStart
    const end = current.selectionEnd
    const scroll = dialog.scrollTop
    root.replaceChildren()
    if (!state) {
      if (progress) {
        const progressLine = line(progress)
        progressLine.setAttribute('role', 'status')
        root.append(progressLine, button('Return to solo', leave))
        return
      }
      if (message) {
        const feedback = line(message, 'room-feedback')
        feedback.setAttribute('role', 'alert')
        root.append(feedback)
      }
      root.append(
        line(
          invite
            ? 'You have an invitation.'
            : local
              ? 'Explore with friends on this computer.'
              : 'Explore with friends in a private room.',
          'room-intro',
        ),
        line(
          (local || practice ? 'Use separate tabs or browser profiles. ' : '') +
            'Up to eight visitors can share a room. Your avatar and positions in the simulator will be visible to everyone in it.',
        ),
      )
      root.append(
        line(
          !local
            ? 'Worlds are saved online. Owners can reopen or delete them. Chat stays out of saved worlds. The host reviews guest messages.'
            : 'Saved locally for 30 days after the last visit unless deleted sooner. No chat is saved. The host reviews messages typed by guests.',
        ),
      )
      if (invite) root.append(button('Join room', () => begin(invite, false), 'room-action'))
      else
        root.append(
          button(
            'Create private room',
            () => begin({ room: crypto.randomUUID(), key: crypto.randomUUID() }, true),
            'room-action',
          ),
        )
      const last = !invite && lastVisit()
      if (last && !savedWorlds().some((w) => w.room === last.room)) {
        const row = group('room-controls')
        row.append(
          button('Rejoin last world · ' + last.room.slice(0, 6), () => begin(last, false)),
          button('Forget', () => {
            forgetVisit()
            refresh()
          }),
        )
        root.append(row)
      }
      if (!invite)
        for (const item of savedWorlds()) {
          const row = group('room-controls')
          row.append(
            button('Reopen world · ' + item.room.slice(0, 6), () => begin(item, false)),
            button('Forget', () => {
              if (
                confirm(
                  'Forget owner access on this browser? The saved world will remain on the server.',
                )
              ) {
                forget(item.room)
                refresh()
              }
            }),
          )
          root.append(row)
        }
      root.append(
        button(
          'Stay solo',
          () => {
            invite = undefined
            dialog.close()
          },
          'room-exit',
        ),
      )
      return
    }
    const pages = {
      People: roster,
      Nearby: nearbyPanel,
      Games: (root) => {
        play(root)
        if (seeking?.available()) seeking.render(root, host())
        if (races?.available()) races.render(root, host())
      },
      ...(tour?.available() && { Tour: (root) => tour.render(root, host()) }),
      ...(phone?.available() && { Phone: (root) => phone.render(root, host()) }),
    }
    if (!pages[section]) section = 'People'
    if (section !== 'Phone') phone?.close()
    const nav = group('room-tabs')
    for (const label of Object.keys(pages)) {
      const tab = button(label, () => {
        section = label
        refresh()
      })
      tab.setAttribute('aria-pressed', String(label === section))
      const waiting = label === 'Nearby' ? questions.length : label === 'Phone' ? phone.unread() : 0
      if (waiting) tab.append(element('b', String(waiting)))
      nav.append(tab)
    }
    const status = element('output')
    status.id = 'room-notice'
    const content = group('room-body')
    root.append(nav, status, content)
    pages[section](content)
    badge()
    if (focus) {
      const field = [...root.querySelectorAll('button,input,select')].find((b) => focusKey(b) === focus)
      field?.focus({ preventScroll: true })
      if (start != null && field?.setSelectionRange) field.setSelectionRange(start, end)
    }
    dialog.scrollTop = scroll
  }
  // What the list read when last drawn. Titles and labels, not the handlers.
  let listed
  function happeningNow(root) {
    const rows = activity?.() ?? []
    listed = JSON.stringify(rows)
    if (!rows.length) return
    root.append(line('Happening now', 'room-subhead'))
    for (const row of rows) {
      const item = group('room-controls room-now')
      item.append(line(`${row.title} · ${row.detail}`))
      if (row.button) item.append(button(row.button.label, row.button.press))
      root.append(item)
    }
  }
  function roster(root) {
    happeningNow(root)
    const actions = group('room-controls')
    const share = button(
      'Copy invitation',
      async () => {
        try {
          await navigator.clipboard.writeText(link(invite))
          notice(local || practice ? 'Open the link in another local tab.' : 'Invitation copied.')
        } catch {
          // A read-only fallback for browsers without clipboard access.
          const field = element('input')
          field.readOnly = true
          field.value = link(invite)
          field.setAttribute('aria-label', 'Invitation link')
          actions.after(field)
          field.select()
        }
      },
      'room-action',
    )
    share.disabled = state.locked
    actions.append(share)
    // An older practice Worker has no meeting field.
    if (host() && Object.hasOwn(state, 'meeting')) {
      const pin = button(state.meeting ? 'Clear meeting pin' : 'Pin meeting here', () =>
        send({ type: 'meet', on: !state.meeting }),
      )
      if (!state.meeting && pose()?.room) {
        pin.disabled = true
        pin.textContent = 'Go outside to pin a meeting'
      }
      actions.append(pin)
    }
    if (host())
      actions.append(
        button(state.locked ? 'Unlock room' : 'Lock room', () =>
          send({ type: 'lock', on: !state.locked }),
        ),
      )
    root.append(
      actions,
      line(
        state.locked
          ? 'Closed to new visitors. Returning players keep their seats in the room.'
          : 'Only share this link with people you trust.',
      ),
    )
    if (ownership().owner) {
      const row = group('room-controls')
      row.append(
        line(
          ownership().saved
            ? 'World · ' + invite.room.slice(0, 6) + ' · Owner access saved in this browser.'
            : 'Owner access could not be saved in this browser.',
        ),
      )
      row.append(
        button('Delete world', () => {
          if (confirm('Permanently delete this world and disconnect everyone?'))
            send({ type: 'delete' })
        }),
      )
      root.append(row)
    }
    const list = group('room-list')
    root.append(list)
    const here = pose()
    for (const player of state.players) {
      const row = group('room-player')
      const dot = element('i')
      dot.style.background = colors[player.look]
      const details = group()
      const who = name(player.id)
      const me = player.id === id
      const cart = state.carts.find((c) => c.driver === player.id || c.passenger === player.id)
      const location = cart
        ? cart.driver === player.id
          ? 'Driving'
          : 'Passenger'
        : me
          ? 'You'
          : nearby(here, player.pose)
            ? 'Nearby'
            : player.pose?.room
              ? 'Indoors'
              : player.pose?.mode === 1
                ? 'Flying'
                : 'On campus'
      details.append(
        element('strong', who + (me ? ' · You' : '')),
        element(
          'small',
          [
            player.id === state.host ? 'Host' : '',
            // In a round, the part they play and nothing about where they are.
            gone(player)
              ? 'Away · seat held'
              : (part(player.id) ?? (location !== 'You' ? location : '')),
            player.quiet ? 'Muted' : '',
          ]
            .filter(Boolean)
            .join(' · '),
        ),
      )
      row.append(dot, details)
      if (host() && !me) {
        const mute = button(player.quiet ? 'Unmute' : 'Mute', () =>
          send({ type: 'mute', id: player.id, on: !player.quiet }),
        )
        const remove = button(removing === player.id ? 'Remove & lock' : 'Remove', () => {
          if (removing === player.id) send({ type: 'kick', id: player.id })
          else {
            removing = player.id
            refresh()
          }
        })
        mute.dataset.key = 'mute-' + player.id
        remove.dataset.key = 'remove-' + player.id
        row.append(mute, remove)
      }
      list.append(row)
    }
    const me = member(id)
    const rename = element('form')
    const field = element('input')
    field.placeholder = nicknames[me.slot]
    field.value = aliasDraft ?? me.alias ?? ''
    field.maxLength = 14
    field.autocomplete = 'off'
    field.setAttribute('aria-label', 'Display name')
    field.oninput = () => {
      aliasDraft = field.value
    }
    const apply = button('Save name', null)
    apply.type = 'submit'
    rename.onsubmit = (event) => {
      event.preventDefault()
      send({ type: 'rename', name: field.value })
    }
    rename.append(field, apply)
    if (me.alias) rename.append(button('Reset', () => send({ type: 'rename', name: '' })))
    root.append(line('Your name in this room', 'room-subhead'), rename)
    root.append(line('Your scarf', 'room-subhead'))
    const palette = group('room-palette')
    for (const [index, color] of colors.entries()) {
      const choose = button('', () => send({ type: 'look', index }))
      choose.style.setProperty('--visitor', color)
      choose.setAttribute('aria-label', shades[index] + ' scarf')
      choose.setAttribute('aria-pressed', String(index === member(id).look))
      palette.append(choose)
    }
    root.append(palette, button('Leave room', leave, 'room-exit'))
  }
  function nearbyPanel(root) {
    root.append(line('Within 18 metres · Same space', 'room-subhead'))
    for (const q of questions) {
      const row = group('room-request')
      row.append(line(name(q.id) + ' asks to send', 'room-subhead'), line(q.text))
      const vote = (yes) => {
        send({ type: 'judge', id: q.id, serial: q.serial, yes })
        questions = questions.filter((v) => v !== q)
        prune()
        refresh()
      }
      row.append(
        button('Share nearby', () => vote(true), 'room-action'),
        button('Decline', () => vote(false)),
      )
      root.append(row)
    }
    const log = group('room-log')
    log.setAttribute('role', 'log')
    for (const row of chat) {
      const note = element('div')
      note.append(element('strong', row.name + ' '), document.createTextNode(row.text))
      log.append(note)
    }
    if (!chat.length) log.append(line('Messages disappear after one minute.'))
    root.append(log)
    log.scrollTop = log.scrollHeight
    if (member(id).quiet) {
      root.append(line('The host has muted your chat and reactions.'))
      return
    }
    // The room lets chat through again once the results are up.
    if (state?.hide?.phase !== 'reveal' && part(id)) {
      root.append(line('Chat and reactions are off while you play hide-and-seek.'))
      return
    }
    const emotes = group('room-reactions')
    for (const [index, item] of reactions.entries())
      emotes.append(button(item, () => send({ type: 'emote', index })))
    const quick = group('room-quick')
    for (const [phrase, text] of phrases.entries())
      quick.append(button(text, () => send({ type: 'chat', phrase })))
    root.append(emotes, quick)
    const form = element('form')
    const input = element('input')
    input.setAttribute('aria-label', 'Message nearby')
    input.maxLength = 100
    input.placeholder = 'Say something…'
    input.value = draft
    input.autocomplete = 'off'
    input.oninput = () => {
      draft = input.value
    }
    const submit = button(host() ? 'Send' : 'Ask host', null, 'room-action')
    submit.type = 'submit'
    form.append(input, submit)
    form.onsubmit = (e) => {
      e.preventDefault()
      if (input.value.trim() && send({ type: 'chat', text: input.value })) input.value = draft = ''
    }
    root.append(
      form,
      line(
        host()
          ? 'Hosts can message nearby visitors directly.'
          : 'The host reviews what you type. Quick replies go straight to nearby visitors.',
      ),
    )
  }
  async function showRoute(stop) {
    const here = pose()
    if (here?.room) return notice('Step outside to start the relay route.')
    if (state.carts.some((c) => c.driver === id || c.passenger === id))
      return notice('Leave the cart before starting directions.')
    planning?.abort()
    const request = (planning = new AbortController())
    const cancel = () => request.abort()
    dialog.addEventListener('close', cancel, { once: true })
    notice('Checking the path…')
    try {
      const [short, door] = stop.name.split(' · ')
      const destination = { ...stop, short, pointLabel: door[0].toUpperCase() + door.slice(1) }
      const path = await navigation.plan(destination, here?.mode === 2, request.signal)
      if (
        !active() ||
        request.signal.aborted ||
        section !== 'Games' ||
        state?.game?.name !== 'relay' ||
        course[state.game.stamps.length] !== stop
      )
        return
      if (!path) return notice('Move onto a clear path and try again.')
      dialog.close()
      navigation.start(path, true)
      relay = destination
    } catch {
      if (!request.signal.aborted) notice('Could not load the campus path.')
    } finally {
      dialog.removeEventListener('close', cancel)
    }
  }
  function play(root) {
    const g = state.game
    if (!g) {
      if (!host()) {
        root.append(line('The host can start a game for everyone.'))
        return
      }
      for (const [game, title, description] of [
        ['lights', 'Ditch Day stack', 'Work the switches together through three house puzzles.'],
        [
          'relay',
          'Campus relay',
          'Find four campus stops. Any teammate can check in on foot or by bike.',
        ],
      ]) {
        const start = button(title, () => send({ type: 'start', game }), 'room-game')
        start.append(element('small', description))
        root.append(start)
      }
      return
    }
    if (g.name === 'lights') {
      const puzzle = puzzles[g.stage]
      root.append(
        line(puzzle.house + ' · ' + (g.stage + 1) + ' of ' + puzzles.length, 'room-intro'),
        line(puzzle.goal),
      )
      const switches = group('room-switches')
      g.values.forEach((v, index) => {
        const value = [v ? '●' : '○', String(v), ['↑', '→', '↓', '←'][v]][g.stage]
        const btn = button(value, () => send({ type: 'press', index }))
        btn.disabled = g.done
        btn.dataset.aligned = String(v === puzzle.target[index])
        btn.setAttribute('aria-label', 'Switch ' + (index + 1) + ' · ' + value)
        switches.append(btn)
      })
      root.append(switches)
      if (g.done) {
        root.append(
          line(
            g.stage + 1 === puzzles.length ? 'All three stacks solved!' : 'Stack solved!',
            'room-subhead',
          ),
        )
        if (host() && g.stage + 1 < puzzles.length)
          root.append(button('Next house', () => send({ type: 'next' }), 'room-action'))
      }
    } else {
      root.append(line('Campus relay · ' + g.stamps.length + ' of ' + course.length, 'room-intro'))
      course.forEach((stop, i) =>
        root.append(
          line(
            (i < g.stamps.length ? '✓ ' : i + 1 + '  ') + stop.name,
            i === g.stamps.length ? 'room-subhead' : '',
          ),
        ),
      )
      if (g.done) root.append(line('All four stops found!', 'room-subhead'))
      else {
        const actions = group('room-controls')
        actions.append(
          button('Check in', () => send({ type: 'check' }), 'room-action'),
          button('Show route', () => showRoute(course[g.stamps.length])),
        )
        root.append(
          actions,
          line(
            'Walk or bike within seven metres of the highlighted stop. Routes are for the simulator.',
          ),
        )
      }
    }
    if (host())
      root.append(button('End game', () => send({ type: 'start', game: null }), 'room-exit'))
  }
  return {
    open,
    refresh,
    badge,
    // The room's world has changed. Redraw only if the list would read
    // differently, so its buttons are not rebuilt under a finger.
    happened() {
      if (section === 'People' && active() && JSON.stringify(activity?.() ?? []) !== listed) refresh()
    },
    seated() {
      // A successful retry can arrive before the old rejection times out.
      // Leave chat, connection progress and unrelated errors untouched.
      const refusal = 'That seat is unavailable.'
      if (bubble.textContent === refusal) bubble.textContent = progress || ''
      const status = active() && $('#room-notice')
      if (status && status.textContent === refusal) status.textContent = ''
    },
    prompt(input) {
      if (!state && !progress) {
        invite = input
        message = input ? '' : 'That invite link is incomplete.'
      }
      open()
    },
    progress(status, code) {
      invite = code
      progress = status
      state = null
      clear()
      // Stays until the connection returns or the visit ends.
      if (active()) open()
      else bubble.textContent = status
    },
    update(next, self, first) {
      const previous = state
      if (
        previous?.game?.name === 'relay' &&
        (next.game?.name !== 'relay' || previous.game.stamps.length !== next.game.stamps.length)
      )
        clearRelay()
      if (
        previous?.players.find((v) => v.id === self)?.alias !==
        next.players.find((v) => v.id === self)?.alias
      )
        aliasDraft = undefined
      state = next
      id = self
      if (progress) bubble.textContent = ''
      progress = ''
      launch.dataset.count = String(state.players.filter((p) => !gone(p)).length)
      prune()
      if (first) {
        if (active()) open()
        else notice('Connected as ' + name(id))
      } else {
        refresh()
        if (!previous?.game && next.game && !active())
          notice(
            'Open your room to play ' +
              (next.game.name === 'relay' ? 'Campus relay' : 'Ditch Day stack'),
          )
      }
      mates.update(state.players.map((p) => ({ ...p, away: gone(p) })), self, name)
    },
    event(msg) {
      if (msg.type === 'review') {
        questions.push(msg.ttl ? { ...msg, expires: Date.now() + msg.ttl } : msg)
        prune()
        refresh()
        notice('A message needs your review in Nearby.')
      } else if (msg.type === 'message' || msg.type === 'emote') {
        const text = msg.text ?? reactions[msg.index]
        chat.push({ text, name: name(msg.id), expires: Date.now() + 60000 })
        prune()
        if (section === 'Nearby' && active()) refresh()
        else notice(name(msg.id) + ' · ' + text)
      } else if (msg.type === 'notice') notice(msg.text)
    },
    end(reason) {
      clear()
      id = state = invite = progress = undefined
      message = reason
      if (active()) {
        if (reason) open()
        else dialog.close()
      } else if (reason) notice(reason)
    },
  }
}
