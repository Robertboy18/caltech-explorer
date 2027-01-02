// What a kickaround shows on screen: the score, a goal banner, the charge of a
// held kick and, on touch screens, buttons to kick and pass.
import './kickaround.css'

// A ruling from the room may blink a goal away and back.
const again = 3000
// A finger lifted this far from the middle of a button has thought better of it.
const slidOff = 60
// How the scoreboard begins while the banner is up.
const called = 'Goal! '

function add(parent, tag, id, hidden = true) {
  const node = document.createElement(tag)
  if (id) node.id = id
  node.hidden = hidden
  parent.append(node)
  return node
}

function off(button, event) {
  const box = button.getBoundingClientRect()
  return Math.hypot(event.clientX - box.left - box.width / 2, event.clientY - box.top - box.height / 2) > slidOff
}

function write(score, text) {
  if (!text.startsWith(called)) return void (score.textContent = text)
  const spoken = document.createElement('span')
  spoken.className = 'unseen'
  spoken.textContent = called
  score.replaceChildren(spoken, text.slice(called.length))
}

// Acting on the pointer, not the click, so a second finger works while the
// first is still on the joystick.
function hold(button, start, finish, abort) {
  let id = null
  const end = (event, act) => {
    if (event.pointerId !== id) return
    id = null
    act?.()
  }
  button.onpointerdown = (event) => {
    event.preventDefault()
    // The newest finger wins, so a lost release can never leave it stuck.
    id = event.pointerId
    button.setPointerCapture(id)
    start()
  }
  button.onpointerup = (event) => end(event, off(button, event) ? abort : finish)
  button.onpointercancel = button.onlostpointercapture = (event) => end(event, abort)
  // A screen reader or keyboard activates with a click and no pointer.
  button.onclick = (event) => {
    if (event.detail) return
    start()
    finish?.()
  }
}

/**
 * @param {Element} hud
 * @param {{press():void, release():void, abort():void, pass():void}} act
 * @param {()=>void} scored once for each goal announced
 */
export function kickHud(hud, act, scored) {
  const score = add(hud, 'div', 'score')
  score.setAttribute('role', 'status')

  const banner = add(hud, 'div', 'goalBanner')
  // The scoreboard already announces the goal to a screen reader.
  banner.setAttribute('aria-hidden', 'true')
  const word = add(banner, 'strong', null, false), tally = add(banner, 'span', null, false)
  word.textContent = 'GOAL!'
  let celebrating = null, last = -Infinity

  const meter = add(hud, 'div', 'kickCharge')
  meter.setAttribute('role', 'progressbar')
  meter.setAttribute('aria-label', 'Kick power')
  meter.setAttribute('aria-valuemin', '0')
  meter.setAttribute('aria-valuemax', '100')
  const fill = add(meter, 'i', null, false)

  const pad = add(hud, 'div', 'kickPad')
  for (const [name, start, finish, abort] of [
    ['Pass', act.pass],
    ['Kick', act.press, act.release, act.abort],
  ]) {
    const button = add(pad, 'button', null, false)
    button.textContent = name
    hold(button, start, finish, abort)
  }

  return {
    board: {
      show(text) {
        if (score.hidden !== !text) score.hidden = !text
        if (text && score.textContent !== text) write(score, text)
      },
      goal(text) {
        if (text === celebrating) return
        const fresh = text && !celebrating && performance.now() - last > again
        celebrating = text
        banner.hidden = !text
        if (text) tally.textContent = text
        if (!fresh) return
        last = performance.now()
        scored()
      },
    },
    charge(value) {
      if (meter.hidden !== (value === null)) meter.hidden = value === null
      if (value === null) return
      const percent = String(Math.round(value * 100))
      if (meter.getAttribute('aria-valuenow') === percent) return
      meter.setAttribute('aria-valuenow', percent)
      fill.style.transform = 'scaleX(' + value + ')'
    },
    pad(visible) {
      if (pad.hidden === visible) pad.hidden = !visible
    },
  }
}
