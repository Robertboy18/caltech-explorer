import { response, waterMotion } from './slosh'
import { $, modal, dialog, icon } from '../app/ui'
import { motion } from './sample'
export function quakes(events, load) {
  let active,
    room,
    epoch,
    request = 0
  function stop() {
    request++
    waterMotion.value.fill(0)
    if (active?.panel && $('#amp')) $('#activity').innerHTML = ''
    active = null
  }
  $('#quakes').onclick = () => {
    modal(
      'Earthquake replay',
      '<p>Play a 40-second recording from Pasadena station CI.PAS. Motion is amplified for visibility. The numbers show the original signal. Water uses a simplified sloshing model with estimated basin depths.</p>' +
        (room?.data.quake
          ? '<p>Playing in this room · ' +
            events[room.data.quake.index].title +
            ' · Open the same recording to follow it.</p>'
          : '') +
        events
          .map(
            (q) =>
              `<button class="event"><strong>M${q.mag.toFixed(1)}</strong>${q.title} · ${q.date.slice(0, 4)} ${icon('arrow')}</button>`,
          )
          .join('') +
        '<p>SCEDC · Southern California Seismic Network<br>Distances are measured from the epicenter to the station. Peak acceleration is the three-axis vector maximum after filtering.</p>',
      'quake',
    )
    document.querySelectorAll('.event').forEach(
      (e, i) =>
        (e.onclick = async () => {
          if (room?.data.quake) {
            if (room.data.quake.index === i && active) {
              dialog.close()
              panel()
            }
          } else if (room) {
            room.send('quake', { index: i })
          } else await play(i)
        }),
    )
  }
  function share(next) {
    const event = next?.data.quake
    const previous = room
    room = next
    if (!event) {
      if (epoch != null || (room && !previous)) stop()
      epoch = undefined
    } else if (epoch !== event.start) {
      epoch = event.start
      play(event.index, event)
    }
  }
  async function play(i, event) {
    stop()
    const token = request,
      q = events[i]
    const rows = await load(q.id).catch(() => null)
    if (!rows || token !== request || (!event && !dialog.open)) return
    const mine = !event || (event.id === room?.id && dialog.open && $('.event'))
    if (mine) dialog.close()
    active = {
      q,
      rows,
      t: 0,
      modes: [response(rows, q.rate, 53.6, 15.64, 0.7), response(rows, q.rate, 8, 8, 0.8)],
    }
    if (mine) panel()
  }
  function panel() {
    active.panel = true
    const { q } = active
    const scale = Math.round(1.25 / q.maxD)
    // Closing another visitor's replay only stops following it. The room's
    // host may end it too.
    const theirs = room?.host && room.data.quake && room.data.quake.id !== room.id
    $('#activity').innerHTML =
      `<section><header><h3>M${q.mag.toFixed(1)} · ${q.title}</h3><button id="stop" aria-label="Stop replay">${icon('close')}</button></header>CI.PAS · ${q.km} km · Peak ${q.pga} m/s²<canvas width="600" height="84"></canvas><div class="row"><label for="amp">Amplification</label><output></output></div><input type="range" id="amp" min="1" max="${scale * 2}" value="${scale}">${theirs ? '<button id="stopAll">Stop for everyone</button>' : ''}</section>`
    if (theirs) $('#stopAll').onclick = () => room.send('endQuake')
    $('#stop').onclick = () => {
      if (!room) return stop()
      if (room.data.quake?.id === room.id) room.send('endQuake')
      else {
        active.panel = false
        $('#activity').innerHTML = ''
      }
    }
    $('#amp').oninput = () => ($('#activity output').textContent = $('#amp').value + '×')
    $('#amp').oninput()
  }
  function tick(cam, dt) {
    if (!active) return
    let { q, rows } = active,
      t = room ? Math.max(0, (room.now() - epoch) / 1000) : (active.t += dt)
    if (t >= rows.length / q.rate) return stop()
    let [x, z, y] = motion(rows, t, q.rate),
      gain = Math.round(1.25 / q.maxD)
    const ownGain = active.panel && $('#amp') ? +$('#amp').value : null
    const index = Math.floor(t * q.rate)
    active.modes.forEach((series, j) => {
      for (let i = 0; i < 2; i++) {
        const lo = series[index][i],
          hi = series[index + 1]?.[i] ?? lo
        waterMotion.value[2 * j + i] =
          0.052 *
          Math.tanh(((lo + (hi - lo) * (t * q.rate - index)) * (room ? gain : ownGain)) / 0.052)
      }
    })
    // Shared waves have a common physical scale. Shake amplification is
    // deliberately local to the viewer who opened the instrument panel.
    if (!ownGain) return
    cam.position.x -= x * ownGain
    cam.position.y -= y * ownGain
    cam.position.z += z * ownGain
    let g = $('#activity canvas').getContext('2d')
    if (!active.trace) {
      const layer = document.createElement('canvas')
      layer.width = 600
      layer.height = 84
      active.trace = layer
      const g = layer.getContext('2d')
      for (let i = 3; i < 6; i++) {
        g.beginPath()
        g.strokeStyle = ['#ffa565', '#64dacc', '#a4c0ff'][i - 3]
        rows.forEach((a, j) => g.lineTo((j / rows.length) * 600, 42 + (a[i] * 40) / q.pga))
        g.stroke()
      }
    }
    g.clearRect(0, 0, 600, 84)
    g.drawImage(active.trace, 0, 0)
    g.fillStyle = 'white'
    g.fillRect((600 * t * q.rate) / rows.length, 0, 3, 84)
  }
  return {
    share,
    tick,
    stop() {
      if (!room) return stop()
      if (active?.panel) {
        active.panel = false
        if ($('#amp')) $('#activity').innerHTML = ''
      }
    },
  }
}
