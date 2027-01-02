// The tour's card and the room panel's Tour tab.
import { el } from '../../matchPlay/cardDom.js'
import stops from './stops.json' with { type: 'json' }
import './tours.css'

const most = 20
const places = Object.entries(stops).map(([key, stop]) => [key, stop.name, stop.name.toLowerCase()])

const close = (actions) => ({ label: '×', name: 'Hide tour card', small: true, press: actions.dismiss })

// Only what the room would accept from the guide now.
function guiding(view, actions) {
  if (view.paused) return [{ label: 'Resume', primary: true, press: actions.resume }]
  const last = view.index === view.total - 1
  return [
    ...(view.index ? [{ label: 'Back', press: actions.back }] : []),
    last
      ? { label: 'End tour', press: actions.end }
      : { label: 'Next stop', primary: true, press: actions.next },
  ]
}

/** What the card over play says, or null. */
export function tourCard(view, name, actions) {
  if (!view || view.dismissed) return null
  const place = `Stop ${view.index + 1} of ${view.total}`
  if (!view.member)
    return {
      key: `tour-invite-${view.id}-${view.leader}`,
      title: `${name(view.leader)} is leading a tour`,
      lines: [`${place} · ${view.name}`],
      buttons: [{ label: 'Join tour', primary: true, press: actions.join }, close(actions)],
    }
  const buttons = view.leading
    ? guiding(view, actions)
    : view.arrived
      ? []
      : [
          { label: 'Show route', press: actions.show },
          { label: 'Catch up', press: actions.catchUp },
        ]
  return {
    key: `tour-${view.id}-${view.index}-${view.leading}-${view.paused}-${view.arrived}`,
    title: `Tour ${place.toLowerCase()}`,
    lines: [
      view.name,
      view.paused ? 'Paused by the guide' : `${view.here.length} of ${view.members.length} here`,
    ],
    buttons: [...buttons, close(actions)],
  }
}

const button = (doc, text, press, style) =>
  el(doc, 'button', { type: 'button', text, onclick: press, ...(style && { class: style }) })
const line = (doc, text, style) => el(doc, 'p', { text, ...(style && { class: style }) })
const row = (doc, style, ...children) => el(doc, 'div', { class: style }, ...children)

function picker(doc, root, { draft, actions, repaint }) {
  const results = row(doc, 'tour-results')
  const list = () => {
    const query = draft.query.trim().toLowerCase()
    results.replaceChildren(
      ...places
        .filter(([key, , search]) => query && search.includes(query) && !draft.chosen.includes(key))
        .slice(0, 6)
        .map(([key, title]) =>
          button(doc, `Add ${title}`, () => {
            if (draft.chosen.length >= most) return
            draft.chosen = [...draft.chosen, key]
            draft.query = ''
            repaint()
          }),
        ),
    )
  }
  const field = el(doc, 'input', {
    type: 'search',
    'aria-label': 'Find a stop',
    placeholder: 'Building or landmark',
    maxlength: '40',
    autocomplete: 'off',
  })
  field.value = draft.query
  field.oninput = () => {
    draft.query = field.value
    list()
  }
  list()
  root.append(line(doc, 'Or choose your own stops', 'room-subhead'), field, results)
  for (const [i, key] of draft.chosen.entries()) {
    const remove = button(doc, 'Remove', () => {
      draft.chosen = draft.chosen.filter((other) => other !== key)
      repaint()
    })
    // Its own name, so a redraw gives the keyboard back to the same row.
    remove.setAttribute('data-key', `drop-${key}`)
    root.append(row(doc, 'room-controls tour-chosen', line(doc, `${i + 1}  ${stops[key].name}`), remove))
  }
  const count = draft.chosen.length
  const start = button(
    doc,
    `Start tour · ${count} ${count === 1 ? 'stop' : 'stops'}`,
    () => actions.create(draft.chosen),
    'room-action',
  )
  if (!count) start.setAttribute('disabled', '')
  root.append(start)
}

function empty(doc, root, ctx) {
  if (!ctx.isHost) return root.append(line(doc, 'The host can lead a walking tour.'))
  const walk = button(doc, 'Caltech walking tour', () => ctx.actions.create('caltech'), 'room-game')
  walk.append(el(doc, 'small', { text: '21 stops from Caltech’s self-guided guide' }))
  root.append(walk)
  picker(doc, root, ctx)
}

function controls(doc, view, { isHost, actions }) {
  const end = () => button(doc, 'End tour', actions.end)
  if (!view.member)
    return [button(doc, 'Join tour', actions.join, 'room-action'), ...(isHost ? [end()] : [])]
  if (!view.leading)
    return [
      button(doc, 'Show route', actions.show, 'room-action'),
      button(doc, 'Catch up', actions.catchUp),
      button(doc, 'Leave tour', actions.leave),
      ...(isHost ? [end()] : []),
    ]
  // The card's offer, without its own "End tour": the panel always has one.
  const own = guiding(view, actions)
    .filter((b) => b.label !== 'End tour')
    .map((b) => button(doc, b.label, b.press, b.primary ? 'room-action' : undefined))
  if (!view.paused) own.push(button(doc, 'Pause', actions.pause))
  return [...own, end()]
}

/**
 * @param {HTMLElement} root  the panel's body
 * @param {object|null} view  from the tour client
 * @param {{isHost:boolean, self:number, name(id:number):string, draft:{query:string, chosen:string[]},
 *   actions:object, repaint():void}} ctx
 */
export function tourTab(root, view, ctx) {
  const doc = root.ownerDocument
  if (!view) return empty(doc, root, ctx)
  root.append(
    line(doc, `Stop ${view.index + 1} of ${view.total} · ${view.name}`, 'room-intro'),
    line(doc, view.paused ? 'Paused by the guide' : `${view.here.length} of ${view.members.length} here`),
    row(doc, 'room-controls', ...controls(doc, view, ctx)),
  )
  for (const id of view.members) {
    const notes = [id === view.leader && 'Guide', view.here.includes(id) && 'Here'].filter(Boolean)
    const item = row(
      doc,
      'room-player tour-member',
      el(doc, 'div', {}, el(doc, 'strong', { text: ctx.name(id) }), el(doc, 'small', { text: notes.join(' · ') })),
    )
    if ((view.leading || ctx.isHost) && id !== view.leader) {
      const make = button(doc, 'Make guide', () => ctx.actions.lead(id))
      make.setAttribute('data-key', `lead-${id}`)
      item.append(make)
    }
    root.append(item)
  }
  const route = el(doc, 'ol', { class: 'tour-route' })
  for (const [i, stop] of view.stops.entries())
    route.append(el(doc, 'li', { text: stop, ...(i === view.index && { 'aria-current': 'step' }) }))
  root.append(route)
}
