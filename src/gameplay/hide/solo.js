// Practice hide-and-seek against computer players, in this browser alone.
import { el } from '../../matchPlay/cardDom.js'
import { areaFor, areas } from '../../rules/hide.js'
import { sightOf } from '../../rules/hideSight.js'
import { crouch } from './crouch.js'
import { hide } from './index.js'

// Fetched only when practice starts, so that opening the campus costs nothing.
// The sight survey is not small.
const figuresAndRounds = () =>
  Promise.all([import('../../together/peers.js'), import('./cpu.js')])
async function files() {
  const [spots, sight] = await Promise.all([
    import('../../../rooms/hideSpots.json'),
    import('../../../rooms/hideSight.json'),
  ])
  return { spots: spots.default, sight: sight.default }
}

/**
 * @param {{ scene: object, ground: Function, p: object, cam: object,
 *   blocked: (x: number, z: number) => boolean, place: (pose: object) => void,
 *   modal: Function, height?: () => number, data?: object }} api
 *   `height` is where the visitor's feet are, if not on the ground.
 *   `data` stands in for the loaded spots and sight files.
 */
export function soloHide(api) {
  let match = null,
    figures = [],
    figure,
    last = 0,
    wanted = 0,
    chosen = areas[0].id
  const source = { round, tag: () => match?.tag(feet()), tick }

  function feet() {
    const { x, z, yaw } = api.p
    return { x, z, y: api.height?.() ?? api.ground(x, z), yaw: crouch.body ?? yaw, crouch: crouch.on }
  }
  function facing() {
    const m = api.cam.matrixWorld.elements
    return Math.atan2(m[2], m[0])
  }
  function round() {
    const now = match?.round(facing())
    if (!now) return null
    const { area, role } = now
    return {
      ...now,
      quit: stop,
      ...(now.phase === 'reveal' && {
        again: () => start(area.id, role === 'seeker' ? 'seeker' : 'hider'),
      }),
    }
  }

  function draw(dt, now) {
    match.bots.forEach((bot, i) => {
      const v = {
        room: '', x: bot.x, y: bot.y, z: bot.z, yaw: bot.yaw, pitch: 0, mode: 0,
        sitting: false, crouch: bot.crouch,
      }
      figures[i] ??= figure()
      figures[i].draw({ look: (i + 1) % 8 }, v, now, undefined, bot.travel, dt, api.scene)
    })
  }

  function tick() {
    if (!match) return
    const now = performance.now()
    // A pause, for a menu or a hidden tab, is not made up afterwards.
    const dt = Math.min(0.2, Math.max(0, (now - last) / 1000))
    last = now
    // A menu holds the game: nobody should be caught while reading Settings.
    if (document.querySelector('dialog[open]')) return
    match.step(dt, feet())
    if (match.over) return stop()
    draw(dt, now)
  }

  function stop() {
    wanted++
    if (!match) return
    match = null
    for (const made of figures) made.dispose()
    figures = []
    hide.release(source)
    crouch.set(false)
  }

  async function begin(areaId, role) {
    stop()
    const turn = ++wanted
    const [[{ peer }, { practice }], data] = await Promise.all([
      figuresAndRounds(),
      api.data ?? files(),
    ])
    // Quit, or started again, while the files were on their way.
    if (turn !== wanted) return
    figure = peer
    const entry = data.spots.areas[areaId]
    const next = practice({
      area: areaFor(areaId),
      role,
      blocked: api.blocked,
      ground: api.ground,
      sees: sightOf(data.sight),
      spots: entry.spots,
      base: entry.base,
      gather: entry.gather,
    })
    document.querySelector('dialog[open]')?.close()
    const { x, z, yaw } = next.start
    api.place({ room: '', x, z, y: api.ground(x, z), yaw, pitch: 0, mode: 0, sitting: false })
    crouch.set(false)
    match = next
    chosen = areaId
    last = performance.now()
    hide.use(source)
    draw(0, last)
  }

  const start = (areaId, role) =>
    begin(areaId, role).catch((error) => {
      console.warn('Hide-and-seek practice could not start', error)
      api.modal('Hide-and-seek', '<p>Practice could not start. Reload and try again.</p>', 'games')
    })

  function setup() {
    if (hide.role() && !match) {
      api.modal('Hide-and-seek', '<p>Leave the room’s round before practising.</p>', 'games')
      return
    }
    stop()
    api.modal('Hide-and-seek', '<div id="hideSetup"></div>', 'games')
    const root = document.querySelector('#hideSetup')
    const doc = root.ownerDocument
    const select = el(doc, 'select', { 'aria-label': 'Area' },
      ...areas.map((a) => el(doc, 'option', { value: a.id, text: a.name })))
    select.value = chosen
    const side = (role, text, detail) =>
      el(doc, 'button', { type: 'button', class: 'game wide', onclick: () => start(select.value, role) },
        el(doc, 'div', { text }, el(doc, 'small', { text: detail })))
    root.append(
      el(doc, 'p', { text: 'Practice against computer beavers. Choose an area and a side.' }),
      el(doc, 'label', { class: 'row', text: 'Area' }, select),
      side('seeker', 'You seek', 'Count for 30 seconds, then find three to five hiders'),
      side('hider', 'You hide', 'Take 30 seconds to hide from one seeker'),
    )
  }

  return { setup, stop, begin }
}
