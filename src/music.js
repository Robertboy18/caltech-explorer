import { musicBus } from './audio/mixer/musicBus'
import { rotation } from './audio/soundtrack/rotation'
import { playbackDevice } from './audioOutput'
import { director } from './soundtrack/director'
import { player, busGain } from './soundtrack/player'
import { loadTrack } from './soundtrack/load'
import { timing } from './soundtrack/timing'
import { recordings } from './soundtrack/tracks'
import { theme } from './soundtrack/theme'

/**
 * Play the campus music while the button is on. `sky` describes the time of day
 * being shown and `choice` is a track id or 'auto'. `heard` is told when a
 * track starts (and in how many seconds), `waiting` when a request is loading,
 * `unavailable` when it cannot be had and `hush` when a start is called off.
 */
export function soundtrack(button, {
  sky = () => ({ period: 'day', speed: 1 }),
  choice = () => 'auto',
  heard = () => {},
  waiting = () => {},
  unavailable = () => {},
  hush = () => {},
  games,
  profile = { music: 1 },
  surroundings,
  load = loadTrack,
  history,
  remember,
} = {}) {
  const openOutput = playbackDevice()
  const mixer = musicBus(profile, busGain)
  const selection = rotation(profile, surroundings)
  const plan = director({ tracks: recordings, fallback: theme, history, remember, weight: selection.weight })
  let ctx,
    connecting,
    deck,
    score,
    returning = false,
    timer,
    enabled = false

  const running = () => enabled && !connecting && ctx?.state === 'running'
  const context = () => ({ ...sky(), choice: choice() })

  function obey(commands) {
    for (const command of commands) {
      if (command.type === 'announce') heard(command.id, Math.max(0, command.at - ctx.currentTime))
      else if (command.type === 'waiting') waiting(command.id)
      else if (command.type === 'unavailable') unavailable(command.id)
      else {
        if (command.type === 'cancel' || command.type === 'silence') hush()
        if (returning && command.type === 'start') {
          returning = false
          deck.obey({ ...command, blend: true, pair: true, fadeIn: timing.game.enter })
        } else deck.obey(command)
      }
      if (command.type === 'start') button.classList.remove('loading')
    }
  }
  // Loads finish in their own time; the music may have been switched off since.
  const report = (kind) => (id) => { if (timer) obey(plan[kind](id, ctx.currentTime)) }
  function tick() {
    if (!running()) return
    selection.sample(ctx.currentTime)
    if (!score?.tick()) obey(plan.tick(ctx.currentTime, context()))
  }

  function playback(type) {
    try {
      if (navigator.audioSession) navigator.audioSession.type = type
    } catch {
      // Playback category selection is optional on older WebKit builds.
    }
  }
  // A call or a locked screen stops the audio clock. Scheduled music waits on
  // it, so only the listener switching off stops anything.
  function sync() {
    if (running() && !timer) {
      timer = setInterval(tick, 250)
      button.classList.add('loading')
      selection.sample(ctx.currentTime)
      obey(plan.start(ctx.currentTime, context()))
    } else if (!enabled && timer) {
      clearInterval(timer)
      timer = null
      button.classList.remove('loading')
      returning = false
      score?.stop()
      obey(plan.stop(ctx.currentTime))
    }
    button.classList.toggle('on', !!timer)
    button.setAttribute('aria-pressed', String(!!timer))
  }
  function stop() {
    enabled = false
    selection.reset()
    sync()
    playback('auto')
  }
  function resume() {
    if (!enabled || document.hidden || ctx.state === 'running') return
    ctx.resume().then(sync, () => {
      if (!timer) stop()
    })
  }
  function open() {
    const output = openOutput()
    ctx = output.ctx
    connecting = output.connecting
    connecting?.then((ready) => {
      if (ctx !== output.ctx) return
      connecting = null
      if (ready) sync()
      else stop()
    })
    const bus = mixer.connect(ctx)
    deck = player(ctx, bus, { tracks: [...recordings, theme], load,
      ready: report('ready'), failed: report('failed'), lost: report('lost') })
    if (games) score = games.create(ctx, {
      ...games,
      profile, weight: selection.weight,
      automatic: () => choice() === 'auto',
      createPlayer: (events) => player(ctx, bus, {
        tracks: games.catalog.tracks,
        load: (track, ...args) => load({ folder: 'listen/games', ...track }, ...args),
        ...events,
      }),
      pause: (fade) => {
        returning = false
        button.classList.remove('loading')
        obey(plan.stop(ctx.currentTime).map(command => ({ ...command, pair: true, incomingReady: true, fade })))
      },
      resume: () => {
        hush()
        const commands = plan.start(ctx.currentTime, context(), deck.recoverable)
        returning = commands[0]?.type === 'load'
        obey(commands)
      },
    })
    ctx.onstatechange = sync
  }
  button.onclick = () => {
    if (timer || (enabled && connecting)) return stop()
    playback('playback')
    try {
      if (!ctx || ctx.state === 'closed') open()
      enabled = true
      resume()
      sync()
    } catch {
      stop()
    }
  }
  // An interrupted context may only come back with a touch or a key.
  for (const event of ['pageshow', 'focus', 'pointerdown', 'keydown']) window.addEventListener(event, resume)
  document.addEventListener('visibilitychange', resume)
  window.addEventListener('online', () => plan.retry())
  sync()

  // Other sounds join the music only while it is playing.
  const output = () => (timer && running() ? ctx : undefined)
  output.volume = mixer.volume
  output.narrating = mixer.narrating
  output.retune = () => {
    score?.endTrial()
    tick()
  } // act on a new choice without waiting for the timer
  output.skip = () => { if (running() && !score?.skip()) obey(plan.skip(ctx.currentTime)) }
  return output
}
