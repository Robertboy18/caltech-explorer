import { $, icon, modal, dialog } from './ui'
import { cart, patrol, craft } from './exhibits'
import { scoreboard, wired } from './rules/score'
import { puzzles, press, solved } from './rules/stack'
import { relay, patrols, spots } from './rules/relay'
import { launch } from './rules/flight'
import { freeThrow, meter, made } from './rules/hoops'
import { sunrise, clock } from './astro'
import { dashPanel, dash } from './activities/sprint'
import { huntSession } from './activities/huntSession'
const wiki = 'https://en.wikipedia.org/wiki/'
const games = [
  [
    'Fleming cannon',
    'Find the cart before sunrise',
    'MIT students took the Fleming cannon to Cambridge in 2006. A group from Fleming brought it back.',
    'California_Institute_of_Technology',
  ],
  [
    'Rose Bowl ’84',
    'Wire the scoreboard',
    'In 1984, Caltech students changed the Rose Bowl scoreboard to show a 38–9 lead over MIT.',
    'Great_Rose_Bowl_Hoax',
  ],
  [
    'Ditch Day',
    'Solve three house stacks',
    'On Ditch Day, seniors leave elaborate challenges called stacks for younger students.',
    'California_Institute_of_Technology',
  ],
  [
    'GALCIT rocket test',
    'Launch a virtual rocket',
    'A GALCIT group tested a rocket in the Arroyo Seco on October 31, 1936. JPL traces its origins to that experiment.',
    'Jet_Propulsion_Laboratory',
  ],
  [
    'Quantum Hoops',
    'Shoot five baskets at Braun Gym',
    'The 2007 documentary Quantum Hoops follows Caltech basketball through the final week of the 2006 season.',
    'Quantum_Hoops',
  ],
  [
    'Fox Stanton · 100 m',
    'Find your rhythm in lane four',
    'South Field has a 400 m track. Caltech reopened it in 2018 with a new orange surface.',
    'https://www.caltech.edu/about/news/fox-stanton-track-reopens-south-field-83285',
  ],
  ['Michelson lab', 'Try a tabletop experiment from LIGO'],
  ['Campus hunts', 'Find eight details on two self-guided walks'],
]
function story(i) {
  const [, , text, source] = games[i]
  const href = source.startsWith('https://') ? source : wiki + source
  return `<p>${text} <a href="${href}" target="_blank" rel="noopener">Source ↗</a></p>`
}
export function gamesUI({ p, guide, scene, ground, sky, replay, rooms, outdoors, stopFor }) {
  let run, court, crate, guards, rocket
  const hunts = huntSession({p, guide, menu, stopFor, outdoors: () => !run && outdoors()})
  const open = (i) => [hunt, score, stack, lab, basket, sprint, bench, hunts.open][i]()
  const area = $('#activity')
  function menu() {
    stop()
    modal(
      'Campus games',
      games
        .map(
          ([name, desc], i) =>
            `<button class="game"><b>0${i + 1}</b><div>${name}<small>${desc}</small></div>${icon('arrow')}</button>`,
        )
        .join(''),
      'games',
    )
    document
      .querySelectorAll('.game')
      .forEach((a, i) => (a.onclick = () => open(i)))
  }
  $('#games').onclick = () => hunts.active ? hunts.open() : menu()
  function stop() {
    if (!run) return
    if (run.kind === 0) sky.set(...run.saved)
    if (run.kind === 4) court = undefined

    for (let g of [crate, ...(guards || []), rocket?.g])
      if (g) g.visible = false
    document.body.classList.remove('playing', 'arena')
    area.innerHTML = ''
    run = null
  }
  function result(message) {
    const i = run.kind
    stop()
    modal(
      games[i][0],
      '<h3>' +
        message +
        '</h3><button class="primary" id="again">Play again</button><button id="more">Other games</button>',
      'games',
    )
    $('#again').onclick = () => open(i)
    $('#more').onclick = menu
  }
  function intro(i, html, cta, onstart) {
    modal(
      games[i][0],
      story(i) +
        html +
        '<button class="primary" id="start">' +
        cta +
        '</button>',
      'games',
    )
    $('#start').onclick = () => {
      replay.stop()
      dialog.close()
      run = { kind: i, t: 0 }
      document.body.classList.add('playing')
      onstart()
      $('#end').onclick = stop
    }
  }
  function panel(i, html) {
    area.innerHTML = `<section><header><h3>${games[i][0]}</h3><button aria-label="End game" id="end">${icon('close')}</button></header>${html}</section>`
  }
  function repaintBank(paint, index) {
    const top = dialog.scrollTop
    paint()
    dialog.scrollTop = top
    dialog.querySelectorAll('.bank button')[index].focus({ preventScroll: true })
  }
  function score() {
    let bits = [0, 0]
    function paint() {
      let [a, b] = scoreboard(...bits)
      modal(
        games[1][0],
        story(1) +
          `<div class="board">CALTECH ${a}<br>MIT ${b}</div><p>Target <b>CALTECH 38 MIT 9</b>. Connect weights in row A to set Caltech’s score. MIT gets each weight connected on exactly one row (XOR).</p>` +
          bits
            .map(
              (v, j) =>
                '<div class="bank">' +
                (j ? 'B' : 'A') +
                [32, 16, 8, 4, 2, 1]
                  .map(
                    (n) =>
                      `<button data-row="${j}" data-n="${n}" aria-label="Row ${j ? 'B' : 'A'} · ${n}" aria-pressed="${!!(n & v)}" class="${n & v ? 'selected' : ''}">${n}</button>`,
                  )
                  .join('') +
                '</div>',
            )
            .join('') +
          (wired(...bits)
            ? '<button id="win" class="primary">Scoreboard rewired! · More games</button>'
            : ''),
        'games',
      )
      document.querySelectorAll('.bank button').forEach(
        (el, index) =>
          (el.onclick = () => {
            bits[el.dataset.row] ^= +el.dataset.n
            repaintBank(paint, index)
          }),
      )
      if ($('#win')) $('#win').onclick = menu
    }
    paint()
  }
  function stack() {
    let stage = 0,
      a = puzzles[0].initial
    function paint() {
      const { house, goal, stop } = puzzles[stage]
      const done = solved(stage, a)
      modal(
        'Ditch Day · ' + house,
        story(2) +
          '<small>Stack ' +
          (stage + 1) +
          ' of 3</small><p>' +
          goal +
          '</p><div class="bank">' +
          a
            .map(
              (v, index) =>
                `<button aria-label="${index + 1} · ${stage === 0 ? (v ? 'on' : 'off') : stage === 2 ? ['north', 'east', 'south', 'west'][v] : v}" class="` +
                (stage === 0 && v ? 'selected' : '') +
                '">' +
                (stage === 2 ? '↑→↓←'[v] : stage === 0 ? (v ? '●' : '○') : v) +
                '</button>',
            )
            .join('') +
          '</div><button id="next" class="primary">' +
          (done
            ? stage === 2
              ? 'All houses unlocked! · More games'
              : 'Unlocked · Next house'
            : 'Reset stack') +
          '</button>',
        'games',
      )
      document.querySelectorAll('.bank button').forEach(
        (el, i) =>
          (el.onclick = () => {
            a = press(stage, a, i)
            repaintBank(paint, i)
          }),
      )
      $('#next').onclick = () => {
        if (done) stage++
        if (stage === 3) return menu()
        a = puzzles[stage].initial
        guide.go(puzzles[stage].stop)
        paint()
      }
    }
    guide.go(11)
    paint()
  }
  function hunt() {
    intro(
      0,
      '<p>Search east along Olive Walk for the red cart. Walk close to collect it, then roll it east to Fleming at 177 m east of campus center. Avoid red patrol rings. You have two simulated hours at 60× speed.</p>',
      'Begin search',
      () => {
        guide.go(4)
        Object.assign(p, { x: 35, z: 93, yaw: Math.PI / 2, pitch: 0 })
        let dawn = sunrise(sky.get()[0])
        Object.assign(run, {
          spot: Math.floor(Math.random() * 3),
          saved: sky.get(),
          dawn,
        })
        sky.set(dawn - 7200000, 60)
        crate ??= cart(scene)
        guards ??= [0, 1, 2].map(() => patrol(scene))
        for (let g of [crate, ...guards]) g.visible = true
        panel(0, '<p id="mission"></p>Sunrise · ' + clock(dawn) + ' · 60×')
      },
    )
  }
  function lab() {
    let fields = [
      ['Propellant', 'Puff', 'Pulse', 'Flash'],
      ['Fins', 'None', 'Compact', 'Wide'],
      ['Nozzle', 'A', 'B', 'C'],
    ]
    intro(
      3,
      '<p>Beat 120 m with fictional presets. Watch thrust, air resistance and stability change the flight.</p>' +
        fields
          .map(
            ([label, ...items]) =>
              '<label class="row">' +
              label +
              '<select>' +
              items.map((x) => '<option>' + x + '</option>').join('') +
              '</select></label>',
          )
          .join(''),
      'Launch',
      () => {
        rooms.leave()
        run.sim = launch(
          ...[...document.querySelectorAll('dialog select')].map(
            (s) => s.selectedIndex,
          ),
        )
        rocket ??= craft(scene)
        rocket.g.visible = true
        document.body.classList.add('arena')
        panel(3, '<p id="telemetry"></p>')
      },
    )
  }
  function basket() {
    intro(
      4,
      '<p>Release a free throw when the moving marker enters the orange zone. Make three of five shots to win.</p>',
      rooms.inGym ? 'Shoot five baskets' : 'Enter Braun Gym',
      () => {
        if (!rooms.inGym) guide.go(10)
        court = rooms.enter()
        court.cam.position.set(0, 1.75, 6.52)
        court.cam.lookAt(0, 2.75, 0)
        document.body.classList.add('arena')
        Object.assign(run, { count: 0, points: 0 })
        panel(
          4,
          '<div id="stats" role="status">0 / 5 shots</div><div class="meter"><b></b></div><button class="primary wide" id="throw">Shoot<span> · Space</span></button>',
        )
        $('#throw').onclick = shoot
      },
    )
  }
  async function bench() {
    modal(games[6][0], '<p id="bench-loading">Setting up the mirrors…</p>', 'games')
    const opening = $('#bench-loading')
    try {
      const { optics } = await import('./activities/optics')
      if (dialog.open && opening.isConnected) optics(menu)
    } catch (error) {
      console.warn('Optics bench unavailable', error)
      if (opening.isConnected) opening.textContent = 'The lab could not open. Reload and try again.'
    }
  }
  function sprint() {
    intro(
      5,
      '<p>Wait for <b>Go!</b>, then tap Stride or press Space each time the dot crosses the orange stripe. Keep a steady rhythm of two taps per second to beat 13 seconds.</p>',
      'Take your mark',
      () => {
        // Leave the previous visit in history. Following that same link
        // again or pressing Back must be able to end the race.
        if (location.hash !== '#sprint') history.pushState(null, '', '#sprint')
        guide.go(29)
        document.body.classList.add('arena')
        panel(5, dashPanel)
        run.dash = dash(area, p)
        const key = $('#dash-tap')
        key.onpointerdown = e => {
          if (e.isPrimary && e.button === 0) shoot()
        }
        key.onclick = e => {
          if (!e.detail) shoot()
        }
      },
    )
  }
  function shoot() {
    if (run?.dash) {
      const message = run.dash.press()
      if (message) result(message)
      return
    }
    if (run?.kind === 4 && !run.ball) {
      const power = meter(run.t)
      run.ball = { power, t: 0, sample: freeThrow(power), swish: made(power) }
      $('#stats').textContent = 'Shot ' + (run.count + 1) + ' of 5 · ' + run.points + ' made'
      $('#throw').disabled = true
    }
  }
  function tick(dt, cam, renderer) {
    if (!run) return
    const t = (run.t += dt)
    if (run.kind === 0) {
      const a = relay(
        { ...run, elapsed: t, until: run.dawn - sky.get()[0] },
        p.x,
        p.z,
      )
      if (a.result) return result(a.result)
      Object.assign(run, a)
      let [x, z] = a.carrying
        ? [p.x + Math.sin(p.yaw) * 2.6, p.z - Math.cos(p.yaw) * 2.6]
        : spots[run.spot]
      crate.position.set(x, ground(x, z), z)
      crate.children.at(-1).visible = !a.carrying
      patrols(t).forEach(([x, z], i) =>
        guards[i].position.set(x, ground(x, z), z),
      )
      $('#mission').textContent =
        (a.carrying
          ? 'Rolling east to Fleming'
          : a.signal + ' · Find the cart') +
        ' · ' +
        Math.round(a.d) +
        ' m'
    }
    if (run.kind === 3) {
      let { track, peak } = run.sim,
        q = track[Math.floor(t * 100)]
      if (!q)
        return result(
          (peak >= 120 ? 'Target reached! ' : 'Try another preset. ') +
            'Peak ' +
            peak.toFixed(1) +
            ' m',
        )
      let y = ground(-24, -82) + q.h
      rocket.g.position.set(-24, y, -82)
      rocket.g.rotation.z = q.lean
      rocket.fire.visible = q.thrust > 0
      cam.position.set(-24, ground(-24, -82) + 2 + q.h * 0.78, -68 + q.h * 0.06)
      cam.lookAt(-24, y + 2, -82)
      $('#telemetry').innerHTML =
        `Altitude · ${q.h.toFixed(1)} m<br>Velocity · ${q.v.toFixed(1)} m/s<br>Thrust · ${q.thrust.toFixed(1)} N<br>Drag · ${Math.abs(q.drag).toFixed(1)} N`
    }
    if (run.kind === 4) {
      let b = run.ball
      $('.meter b').style.left = 100 * (b ? b.power : meter(t)) + '%'
      if (b) {
        b.t += dt
        court.ball.position.set(...b.sample(b.t))
        court.ball.rotation.x = b.t * 8
        if (b.t > 1.3) {
          run.count++
          run.points += Number(b.swish)
          $('#stats').textContent =
            (b.swish ? 'Swish!' : 'Miss') +
            ' · ' +
            run.points +
            ' made in ' +
            run.count +
            (run.count === 1 ? ' shot' : ' shots')
          run.ball = null
          $('#throw').disabled = false
          if (run.count === 5)
            return result(
              (run.points >= 3 ? 'Victory! ' : 'Keep practicing. ') +
                run.points +
                ' of 5 baskets',
            )
        }
      } else court.ball.position.set(0, 1.76, 5)
      court.prepare(renderer.domElement.dataset.quality, run.points, run.count, b?.swish)
      court.cam.aspect = cam.aspect
      court.cam.updateProjectionMatrix()
      renderer.render(court.scene, court.cam)
      return true
    }
  }
  return {
    tick,
    open,
    hunts,
    stride(dt) {
      const message = run.dash.frame(dt)
      if (message) result(message)
    },
    shoot,
    stop,
    get running() {
      return run
    },
    get frozen() {
      return run && run.kind !== 0
    },
  }
}
