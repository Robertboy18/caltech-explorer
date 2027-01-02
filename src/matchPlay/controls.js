// Presses into actions (spec section 7): Space or Shoot held and released, F
// pass or call, R lob, Q tackle, C slide, and the touch buttons, which act on
// the pointer so that they work while another finger holds the joystick. A
// slide has a key of its own: a miss is costly, and sprinting must not turn a
// tackle into one.
// Movement is main.js's; this module only asks for actions.
import { TICK, TIMES } from '../match/config.js'
import { el, pressable, show as showIf, write } from './cardDom.js'
import './match.css'

// How long a kick is held for full power.
const full = TIMES.charge * TICK
// A loose ball this near is about to be struck, not called for.
const arriving = 2.5
// A held kick survives these: it can be charged through the last of a countdown.
const charging = ['countdown', 'restart', 'live']

/**
 * @param {object} options
 * @param {Element|undefined} options.root  the #hud element
 * @param {(action:{kind:'shot'|'pass'|'lob'|'tackle'|'slide'|'call',
 *   power?:number, yaw:number})=>boolean} options.act  ask the host; true if
 *   accepted or buffered. power is 0..1 over TIMES.charge (0.7 s)
 * @param {()=>number} options.aim  campus yaw to send now: the way the player
 *   is running, else facing
 * @param {{clock?:()=>number}} [parts]  milliseconds, for the charge
 */
export function matchControls({ root, act, aim }, { clock = () => performance.now() } = {}) {
  let since = null, pad = null, buttons = null
  // Whether the ball is mine, whether a pass would be struck, and a throw-in.
  let holding = false, passing = false, throwing = false

  const send = (kind, power = 0) => act({ kind, yaw: aim(), power })
  const charge = () => (since === null ? null : Math.max(0, Math.min(1, (clock() - since) / full)))
  const cancel = () => {
    since = null
  }
  const press = () => {
    since ??= clock()
  }
  function release() {
    if (since === null) return
    const power = charge()
    cancel()
    send('shot', power)
  }
  const pass = () => send(passing ? 'pass' : 'call')
  const tackle = () => send('tackle')
  const slide = () => send('slide')

  function labels() {
    if (!buttons) return
    write(buttons.pass, passing ? 'Pass' : 'Call')
    write(buttons.lob, holding ? 'Lob' : 'Tackle')
    write(buttons.shoot, throwing ? 'Throw' : 'Shoot')
    showIf(buttons.slide, !holding)
  }

  function show() {
    if (pad || !root) return
    const doc = root.ownerDocument
    const button = (name, actions) =>
      pressable(el(doc, 'button', { type: 'button', class: `match-${name}` }), actions)
    buttons = {
      pass: button('pass', { start: pass }),
      lob: button('lob', { start: () => (holding ? send('lob') : tackle()) }),
      shoot: button('shoot', { start: press, finish: release, abort: cancel }),
      slide: button('slide', { start: slide }),
    }
    write(buttons.slide, 'Slide')
    pad = el(doc, 'div', { id: 'matchPad', role: 'group', 'aria-label': 'Match actions' },
      buttons.pass, buttons.lob, buttons.shoot, buttons.slide)
    root.append(pad)
    labels()
  }

  return {
    /**
     * A keydown of Space, KeyF, KeyR, KeyQ or KeyC during a match that is not paused.
     * @param {string} code  @param {boolean} repeat
     */
    down(code, repeat) {
      if (repeat) return
      if (code === 'Space') press()
      else if (code === 'KeyF') pass()
      else if (code === 'KeyR') send('lob')
      else if (code === 'KeyQ') tackle()
      else if (code === 'KeyC') slide()
    },
    /** Its keyup. @param {string} code */
    up(code) {
      if (code === 'Space') release()
    },
    /**
     * Once a frame: labels depend on whether I have the ball, and a charge is
     * dropped when the match pauses.
     * @param {import('./viewState.js').ViewState} view
     */
    tick(view) {
      const me = view.players[view.me]
      const taking = Boolean(view.restart?.mine)
      holding = Boolean(me) && (taking || view.owner === view.me)
      passing = holding || (Boolean(me) && view.owner < 0 &&
        Math.hypot(view.ball.u - me.u, view.ball.v - me.v) < arriving)
      throwing = taking && view.restart.kind === 'throwin'
      if (view.paused || !charging.includes(view.phase)) cancel()
      // Out of the way of the menu and full time cards.
      if (pad) showIf(pad, !view.paused && view.phase !== 'fulltime')
      labels()
    },
    /** How charged a held kick is, 0..1, or null. It slows the runner.
     * @returns {number|null} */
    charge,
    /** Let go of anything held without kicking. */
    cancel,
    /** Show the touch buttons: a match has started. */
    show,
    hide() {
      cancel()
      pad?.remove()
      pad = buttons = null
    },
  }
}
