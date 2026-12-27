// The few DOM habits the match's cards, bar and buttons share.

// A finger lifted this far from the middle of a button has thought better of it.
const slidOff = 60

/**
 * A new element. `class` and `text` set the class and words, `on...` a handler,
 * anything else an attribute. Children may be elements or strings.
 * @param {Document} doc
 * @param {string} tag
 */
export function el(doc, tag, props = {}, ...children) {
  const node = doc.createElement(tag)
  for (const [name, value] of Object.entries(props)) {
    if (name === 'class') node.className = value
    else if (name === 'text') node.textContent = value
    else if (name === 'id') node.id = value
    else if (name.startsWith('on')) node[name] = value
    else node.setAttribute(name, value)
  }
  node.append(...children)
  return node
}

// Screens are updated every frame, so write only what has changed.
export function write(node, text) {
  if (node.textContent !== text) node.textContent = text
}

export function show(node, on) {
  if (node.hidden === on) node.hidden = !on
}

export function attribute(node, name, value) {
  if (node.getAttribute(name) !== value) node.setAttribute(name, value)
}

function off(button, e) {
  const box = button.getBoundingClientRect()
  return Math.hypot(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2) > slidOff
}

/**
 * Act on the pointer rather than the click, so a second finger works while the
 * first is still on the joystick.
 * @param {HTMLElement} button
 * @param {{start?:()=>void, finish?:()=>void, abort?:()=>void}} act  as the
 *   finger lands, lifts on the button, or lifts elsewhere or is lost
 */
export function pressable(button, { start, finish, abort }) {
  let id = null
  const end = (e, act) => {
    if (e.pointerId !== id) return
    id = null
    act?.()
  }
  button.onpointerdown = (e) => {
    e.preventDefault()
    // The newest finger wins, so a lost release can never leave it stuck.
    id = e.pointerId
    button.setPointerCapture(id)
    start?.()
  }
  button.onpointerup = (e) => end(e, off(button, e) ? abort : finish)
  button.onpointercancel = button.onlostpointercapture = (e) => end(e, abort)
  // A screen reader or keyboard activates with a click and no pointer.
  button.onclick = (e) => {
    if (e.detail) return
    start?.()
    finish?.()
  }
  return button
}

/**
 * Keep Enter and Space with the focused button: the game would swallow them.
 * A key still held from play must not press a card that has just appeared.
 * @param {HTMLElement} card
 */
export function keepKeys(card) {
  const presses = (code) => code === 'Space' || code === 'Enter' || code === 'NumpadEnter'
  card.onkeydown = (e) => {
    if (!presses(e.code)) return
    e.stopPropagation()
    if (e.repeat) e.preventDefault()
  }
  card.onkeyup = (e) => {
    if (presses(e.code)) e.stopPropagation()
  }
  return card
}
