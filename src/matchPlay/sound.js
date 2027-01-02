// Synthesized match sounds through playbackDevice() (audioOutput.js): kicks,
// post, net, whistle and crowd, from view.events. Mute is kept in localStorage.
// The audio session is left as it is, so a phone on silent stays silent.
// navigator.vibrate where present.
import { playbackDevice } from '../audio/audioOutput.js'
import { synth } from './soundSynth.js'

export const MUTE_KEY = 'caltech.matchMuted'

// What each kind of event plays. `e.power` is a kick's charge, or the speed of
// a bounce; `mine` whether my team gained by it.
const cues = {
  shot: (play, e) => play.kick(0.5 + 0.5 * e.power),
  pass: (play) => play.kick(0.35),
  lob: (play) => play.kick(0.5),
  throw: (play) => play.touch(0.4),
  trap: (play) => play.touch(0),
  steal: (play) => play.touch(0.6),
  block: (play) => play.touch(1),
  catch: (play) => play.touch(0.7),
  tackle: (play) => play.touch(0.4),
  slide: (play) => play.slide(),
  save: (play) => (play.touch(1), play.ooh()),
  call: (play) => play.call(),
  bounce: (play, e) => play.touch(Math.min(1, e.power / 12)),
  post: (play, e) => play.post(Math.min(1, e.power / 20)),
  kickoff: (play) => play.whistle(),
  throwin: (play) => play.peep(),
  corner: (play) => play.peep(),
  goalkick: (play) => play.peep(),
  drop: (play) => play.peep(),
  card: (play, e) => play.card(e.power > 1),
  whistle: (play) => play.whistle(),
  halftime: (play) => play.whistle(2),
  fulltime: (play) => play.whistle(3),
  goal: (play, e, mine) => (play.net(), play.whistle(2), play.cheer(mine ? 1 : 0.55)),
}
const strikes = ['shot', 'pass', 'lob', 'throw']
// The referee stops play for these: one whistle, however many come together.
const calls = ['foul', 'offside', 'freekick', 'penalty', 'card']

function browserStorage() {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

/**
 * @param {object} [parts]  stand-ins for the browser: `open` as playbackDevice
 *   returns, `storage` for the mute and `vibrate`
 */
export function matchSound({
  open = playbackDevice(), storage = browserStorage(),
  vibrate = (pattern) => globalThis.navigator?.vibrate?.(pattern),
} = {}) {
  let ctx = null, master = null, play = null, waking = false
  // The match being heard, its newest event and its last countdown beep.
  let id = null, heard = 0, beeped = 0
  let muted = false
  try {
    muted = storage.getItem(MUTE_KEY) === '1'
  } catch { /* Sound on until told otherwise. */ }

  // Outside a press the browser may leave a resume waiting for one, so inside a
  // press ask again whatever is still waiting.
  function wake(pressed = false) {
    if ((waking && !pressed) || !ctx || ctx.state === 'running' || ctx.state === 'closed') return
    waking = true
    const settled = () => (waking = false)
    ctx.resume().then(settled, settled)
  }

  // Made inside the press that asks for it, or the browser keeps it silent.
  function create() {
    try {
      const output = open()
      ctx = output.ctx
      output.connecting?.then((ready) => {
        if (!ready && ctx === output.ctx) ctx = master = play = null
      })
    } catch {
      ctx = null
    }
  }

  function unlock() {
    if (!ctx || ctx.state === 'closed') {
      master = play = null
      create()
    }
    wake(true)
  }

  /** The noises, joined to the device through one gain that stop() cuts. */
  function voices() {
    if (!ctx || muted) return null
    wake()
    if (!play) {
      master = ctx.createGain()
      master.gain.value = 1
      master.connect(ctx.destination)
      play = synth(ctx, master)
    }
    return play
  }

  function hush() {
    master?.disconnect()
    master = play = null
  }

  function counting(view) {
    if (view.phase !== 'countdown') return void (beeped = 0)
    const left = Math.ceil((view.until - view.tick) / 60)
    if (left === beeped || left < 1) return
    beeped = left
    voices()?.beep()
  }

  function sounded(event, view) {
    const me = view.players[view.me]
    if (!muted && (event.kind === 'goal' || event.kind === 'post')) vibrate([60, 40, 120])
    else if (!muted && event.slot === view.me && me && strikes.includes(event.kind)) vibrate(15)
    const noises = voices()
    if (noises) cues[event.kind]?.(noises, event, event.team === me?.team)
  }

  return {
    /** Create the audio context. Called inside the press that starts a match. */
    unlock,
    /**
     * Play what is new. Called every frame. What a first or resumed view
     * already holds is not replayed.
     * @param {import('./viewState.js').ViewState} view
     */
    update(view) {
      const fresh = view.id !== id
      const news = fresh ? [] : view.events.filter((e) => e.n > heard)
      id = view.id
      heard = view.events.at(-1)?.n ?? 0
      counting(view)
      for (const event of news) sounded(event, view)
      if (news.some((event) => calls.includes(event.kind))) voices()?.whistle()
    },
    get muted() {
      return muted
    },
    /** @param {boolean} on  called from a press, so it may also unlock */
    setMuted(on) {
      muted = Boolean(on)
      try {
        storage.setItem(MUTE_KEY, muted ? '1' : '0')
      } catch { /* Muted for this visit only. */ }
      if (muted) hush()
      else unlock()
    },
    /** Silence: the match has ended. */
    stop() {
      hush()
      id = null
      beeped = 0
      ctx?.suspend?.().catch(() => {})
    },
  }
}
