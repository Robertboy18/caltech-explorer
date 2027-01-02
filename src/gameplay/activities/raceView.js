// Starting a race from the Games tab, or joining the one that is open.
import { el } from '../../matchPlay/cardDom.js'
import { courses } from './courses.js'
import './races.css'

const ways = {
  walk: 'On foot',
  bike: 'By bike',
  cart: 'From the wheel of a cart',
  hoops: 'Five shots each at Braun Gym',
}

/**
 * @param {HTMLElement} root  the panel's body
 * @param {object|null} view  the race client's view
 * @param {{isHost:boolean, quiet?:boolean,
 *   actions:{create(course:string):void, join():void, start():void, cancel():void}}} c
 */
export function raceSection(root, view, { isHost, quiet, actions }) {
  const doc = root.ownerDocument
  const button = (text, press, style, detail) =>
    el(doc, 'button', { type: 'button', text, onclick: press, class: style },
      ...(detail ? [el(doc, 'small', { text: detail })] : []))
  root.append(el(doc, 'h3', { class: 'room-races', text: 'Races' }))
  if (!view || view.phase === 'done') {
    for (const [key, course] of Object.entries(courses)) {
      const item = button(course.name, () => actions.create(key), 'room-game', ways[course.mode])
      if (quiet) item.setAttribute('disabled', '')
      root.append(item)
    }
    if (quiet) root.append(el(doc, 'p', { class: 'room-intro', text: 'The host has muted you, so you cannot open a race.' }))
    return
  }
  const kind = view.mode === 'hoops' ? 'shoot-out' : 'race'
  const where = view.phase === 'open' ? `${view.entrants.length} waiting` : 'under way'
  root.append(el(doc, 'p', { class: 'room-intro', text: `${view.name} · ${where}` }))
  if (view.phase === 'open' && !view.in) root.append(button(`Join ${kind}`, actions.join, 'room-action'))
  // A host who is not racing has no card to start it from.
  if (view.phase === 'open' && !view.in && view.canStart)
    root.append(button(`Start ${kind}`, actions.start, 'room-action'))
  if (isHost || (view.hosting && view.phase === 'open'))
    root.append(button(`Cancel ${kind}`, actions.cancel, 'room-exit'))
}
