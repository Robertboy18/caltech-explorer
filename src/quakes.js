import { response, waterMotion } from './slosh'
import { $, modal, dialog, icon } from './ui'
import { motion } from './sample'
export function quakes(events, load) {
  let active,
    request = 0
  function stop() {
    request++
    waterMotion.value.fill(0)
    if (active) $('#activity').innerHTML = ''
    active = null
  }
  $('#quakes').onclick = () => {
    modal(
      'Earthquake replay',
      '<p>Play a 40-second recording from Pasadena station CI.PAS. Motion is amplified for visibility. The numbers show the original signal. Water uses a simplified sloshing model with estimated basin depths.</p>' +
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
          stop()
          let token = request,
            q = events[i],
            rows = await load(q.id)
          if (token !== request || !dialog.open) return
          dialog.close()
          active = {
            q,
            rows,
            t: 0,
            modes: [
              response(rows, q.rate, 53.6, 15.64, 0.7),
              response(rows, q.rate, 8, 8, 0.8),
            ],
          }
          let scale = Math.round(1.25 / q.maxD)
          $('#activity').innerHTML =
            `<section><header><h3>M${q.mag.toFixed(1)} · ${q.title}</h3><button id="stop" aria-label="Stop replay">${icon('close')}</button></header>CI.PAS · ${q.km} km · Peak ${q.pga} m/s²<canvas width="600" height="84"></canvas><div class="row"><label for="amp">Amplification</label><output></output></div><input type="range" id="amp" min="1" max="${scale * 2}" value="${scale}"></section>`
          $('#stop').onclick = stop
          $('#amp').oninput = () =>
            ($('#activity output').textContent = $('#amp').value + '×')
          $('#amp').oninput()
        }),
    )
  }
  function tick(cam, dt) {
    if (!active) return
    let { q, rows } = active,
      t = (active.t += dt)
    if (t >= rows.length / q.rate) return stop()
    let [x, z, y] = motion(rows, t, q.rate),
      gain = +$('#amp').value
    const index = Math.floor(t * q.rate)
    active.modes.forEach((series, j) => {
      for (let i = 0; i < 2; i++) {
        const lo = series[index][i],
          hi = series[index + 1]?.[i] ?? lo
        waterMotion.value[2 * j + i] =
          0.052 *
          Math.tanh(((lo + (hi - lo) * (t * q.rate - index)) * gain) / 0.052)
      }
    })
    cam.position.x -= x * gain
    cam.position.y -= y * gain
    cam.position.z += z * gain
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
        rows.forEach((a, j) =>
          g.lineTo((j / rows.length) * 600, 42 + (a[i] * 40) / q.pga),
        )
        g.stroke()
      }
    }
    g.clearRect(0, 0, 600, 84)
    g.drawImage(active.trace, 0, 0)
    g.fillStyle = 'white'
    g.fillRect((600 * t * q.rate) / rows.length, 0, 3, 84)
  }
  return { tick, stop }
}
