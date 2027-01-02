import { icon, dialog } from '../app/ui'
import { stops } from '../map/routes'
import { privateTerrace } from './approaches.js'
import { lengthOf } from './journey.js'
import { indoorTarget } from './indoors.js'

export function estimate(path, metres = lengthOf(path.line)) {
  const onFoot = path.finish ? lengthOf(path.finish) : 0
  const seconds = Math.ceil(metres / (path.bike ? 11 : path.indoor ? 3.05 : 5) + onFoot / 5)
  const eta =
    seconds < 60
      ? seconds + ' s'
      : Math.floor(seconds / 60) + ' min' + (seconds % 60 ? ' ' + (seconds % 60) + ' s' : '')
  return Math.ceil(metres + onFoot) + ' m · ' + eta
}

export function directionsPanel(finder, nav, show, { goal, list, jump }) {
  const controls = document.createElement('div')
  controls.id = 'routeModes'
  controls.setAttribute('role', 'group')
  controls.setAttribute('aria-label', 'Choose how to visit')
  controls.innerHTML =
    '<button>' +
    icon('pin') +
    'Jump</button><button>' +
    icon('walk') +
    'Walk</button><button>' +
    icon('fly') +
    'Fly</button><button>' +
    icon('bike') +
    'Bike</button>'
  const panel = document.createElement('section')
  panel.id = 'routePreview'
  panel.hidden = true
  panel.innerHTML = `
 <button id="changeGoal">← Destinations</button>
 <h3></h3>
 <p role="status"></p>
 <div id="terraceOptions" hidden>
   <button id="routeEntrance" class="primary">Route to Bechtel entrance</button>
   <button id="jumpTerrace">Jump to terrace</button>
 </div>
 <label><input type="checkbox" checked> Show line in the world</label>
 <div><button class="primary" id="startTrip"></button><button id="stopTrip">End route</button></div>`
  const note = finder.querySelector('small')
  const source = note.innerHTML
  const start = panel.querySelector('#startTrip')
  const end = panel.querySelector('#stopTrip')
  const line = panel.querySelector('input')
  const status = panel.querySelector('p')
  const options = panel.querySelector('#terraceOptions')
  const entrance = list.find((item) => stops[item.i] === 'bechtel')
  line.checked = nav.visible
  const fly = 2,
    bike = 3
  let mode = 0,
    place,
    preview,
    controller
  finder.prepend(controls)
  note.before(panel)
  function reset() {
    controller?.abort()
    panel.hidden = true
    finder.classList.remove('route-selected')
    place = preview = undefined
    if (finder.isConnected && dialog.open) show()
  }
  function paint(path) {
    preview = path
    const running = Boolean(path.original)
    const indoor = path.indoor
    const final = indoor ? null : indoorTarget(place.code)
    const extra = path.finish ? ' · Walk the last ' + Math.ceil(lengthOf(path.finish)) + ' m' : ''
    const where = path.goal.name + (final ? ' → ' + final.name : '')
    // A passenger is not given the drive: the place is kept for afterwards.
    const riding = path.drive && document.body.classList.contains('cart-passenger')
    status.textContent = path.flight
      ? path.goal.name + ' · ' + Math.ceil(path.metres) + ' m direct'
      : riding
        ? where + ' · you are riding along'
        : path.drive
        ? where + ' · ' + Math.ceil(path.metres) + ' m drive · walk ' + Math.ceil(path.walk) + ' m'
        : where + ' · ' + estimate(path) + extra
    start.textContent = running
      ? 'Continue'
      : path.flight
        ? 'Start flight'
        : riding
          ? 'Go after the ride'
          : path.drive
          ? 'Start drive'
          : indoor
            ? 'Show indoor path'
            : path.bike
              ? 'Start ride'
              : 'Start walk'
    start.hidden = false
    end.hidden = !nav.running
    panel.querySelector('label').hidden = !!path.flight
    show(path)
  }
  async function select(destination, ready) {
    controller?.abort()
    controller = new AbortController()
    const { signal } = controller
    // A paused hunt in another tab can retire just this preview. Changing
    // the destination or dismissing the map removes the listener as well.
    if (destination.expires?.aborted) return reset()
    destination.expires?.addEventListener('abort', reset, { once: true, signal })
    place = destination
    preview = undefined
    finder.classList.add('route-selected')
    panel.hidden = false
    panel.querySelector('h3').textContent = place.short || place.name
    options.hidden = start.hidden = panel.querySelector('label').hidden = true
    end.hidden = !nav.running
    status.textContent = 'Checking the path…'
    panel.querySelector('#changeGoal').focus({ preventScroll: true })
    if (ready?.paused) {
      status.textContent = ready.cart ? 'Park the cart to continue.' : 'Step outside to continue.'
      return
    }
    if (ready?.search) {
      // Keep End route visible, reuse the in-flight search, and never paint
      // a late result over a new selection or a dismissed map.
      await ready.search
      if (signal.aborted || !finder.isConnected || !dialog.open) return
      const latest = nav.active
      if (latest?.original && latest.place === place) return paint(latest)
      if (!nav.running) return reset()
      status.textContent = 'Move to a clear path to continue.'
      return
    }
    if (ready) return paint(ready)
    try {
      const path = mode === fly ? nav.flight(place) : await nav.plan(place, mode === bike, signal)
      if (signal.aborted || !finder.isConnected || !dialog.open) return
      if (path) paint(path)
      else {
        show()
        status.textContent = nav.unavailable(place, mode === bike, mode === fly)
        if (privateTerrace(place) && entrance) options.hidden = false
      }
    } catch {
      if (signal.aborted) return
      status.textContent = 'Route data unavailable. Try again or jump to the location.'
      show()
    }
  }
  function choose(i) {
    mode = i
    for (const [k, el] of [...controls.children].entries())
      el.setAttribute('aria-pressed', String(k === i))
    note.innerHTML =
      i === fly
        ? 'Simulator routes only · Steer manually around obstacles'
        : i
          ? 'Simulator routes only · Times assume normal speed'
          : source
    if (!i) reset()
    else if (place) select(place)
  }
  for (const [i, el] of [...controls.children].entries()) el.onclick = () => choose(i)
  panel.querySelector('#routeEntrance').onclick = () => select(entrance)
  panel.querySelector('#jumpTerrace').onclick = () => jump(place.i, place)
  panel.querySelector('#changeGoal').onclick = () => {
    reset()
    finder.querySelector('input[type=search]').focus()
  }
  end.onclick = () => {
    nav.stop()
    reset()
  }
  start.onclick = () => {
    if (!preview) return
    dialog.close()
    nav.start(preview, line.checked)
  }
  dialog.addEventListener('close', () => controller?.abort(), { once: true })
  // A clue can request a preview without replacing a trip already in progress.
  const active = !goal && nav.active
  choose(active?.flight ? fly : active?.bike ? bike : active || goal ? 1 : 0)
  if (goal) select(goal)
  else if (active) select(active.place, active)
  return {
    choose(place) {
      if (!mode) return false
      select(place)
      return true
    },
    get route() {
      return preview
    },
  }
}
