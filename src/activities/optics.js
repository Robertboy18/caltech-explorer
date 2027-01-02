import { $, modal } from '../app/ui'
import { bench, checkpoint, wavelengths, wave } from '../rules/optics'
import './optics.css'

// Top view of a teaching bench. A mirror motion of hundreds of nanometres
// is magnified here. The graph and power meter use the actual displacement.
const diagram = `
<svg id="beam-bench" viewBox="0 0 380 244" role="img" aria-labelledby="optic-title optic-desc">
  <title id="optic-title">Michelson interferometer</title>
  <desc id="optic-desc">A laser splits into two arms. Both beams reflect back and combine at the detector. The white trace is their combined electric field.</desc>
  <defs>
    <pattern id="bolt-holes" width="13" height="13" patternUnits="userSpaceOnUse">
      <circle cx="6.5" cy="6.5" r="1.25" fill="#06111e" stroke="#557287" stroke-width=".35"/>
    </pattern>
    <linearGradient id="polished" x1="0" y1="0" x2="0" y2="100%">
      <stop stop-color="#a4b5bf"/><stop offset=".4" stop-color="#546978"/><stop offset="1" stop-color="#2c404f"/>
    </linearGradient>
    <linearGradient id="glass-coating" x1="0" y1="0" x2="100%" y2="100%">
      <stop stop-color="#f1fffe"/><stop offset="1" stop-color="#88c3d6" stop-opacity=".28"/>
    </linearGradient>
    <radialGradient id="laser-spot">
      <stop stop-color="white"/><stop offset=".24" stop-color="currentColor"/>
      <stop offset="1" stop-color="currentColor" stop-opacity="0"/>
    </radialGradient>
    <g id="optical-mirror">
      <rect x="-25" y="-15" width="50" height="26" rx="6" fill="#041222" stroke="#42596a"/>
      <rect x="-20" y="-12" width="40" height="11" rx="3" fill="url(#polished)"/>
      <path d="M-17 0H17" stroke="#c3f5ff" stroke-width="3"/>
      <circle cx="-16" cy="-7" r="1.7"/><circle cx="16" cy="-7" r="1.7"/>
    </g>
  </defs>
  <rect width="380" height="244" rx="13" fill="#0a1c2b"/>
  <rect width="380" height="244" rx="13" fill="url(#bolt-holes)"/>
  <text x="108" y="29" text-anchor="end">Fixed</text>
  <use href="#optical-mirror" x="148" y="25"/>
  <rect x="14" y="101" width="60" height="29" rx="5" fill="#051525" stroke="#344c60"/>
  <rect x="18" y="107" width="56" height="17" rx="4" fill="url(#polished)"/>
  <path d="M24 105V126 M29 105V126 M34 105V126" stroke="#263947" stroke-width="2"/>
  <rect x="72" y="109" width="9" height="13" rx="2" fill="#091321" stroke="#a5bfce"/>
  <text x="15" y="89">Laser</text>
  <rect x="257" y="97" width="88" height="37" rx="4" fill="#06131e" stroke="#3e5265"/>
  <path d="M261 103H341M261 128H341" stroke="#a2b4c3" stroke-width="2"/>
  <path d="M269 74H325m-5-4 5 4-5 4m-46-8-5 4 5 4" stroke="#ff9d62" stroke-width="1.5" fill="none"/>
  <text x="297" y="60" text-anchor="middle">Moving mirror</text>
  <g id="mirror-slide"><use href="#optical-mirror" transform="rotate(90)"/></g>
  <g fill="none" stroke="currentColor">
    <path id="split-path" d="M81 115.5H148V25M148 115.5H269"/>
    <use href="#split-path" stroke-opacity=".25" stroke-width="7"/>
    <use href="#split-path" stroke-width="2.4" stroke-opacity=".92"/>
  </g>
  <g id="detector-beam">
    <path d="M148 115.5V209" stroke="currentColor" stroke-width="8" opacity=".17"/>
    <path d="M148 115.5V209" stroke="currentColor" stroke-width="2.4"/>
  </g>
  <g transform="translate(148,115.5) rotate(45)">
    <rect x="-3" y="-20" width="6" height="40" rx="1" fill="url(#glass-coating)" stroke="#b1e5ee"/>
  </g>
  <g fill="url(#laser-spot)">
    <circle cx="81" cy="115.5" r="7"/><circle cx="148" cy="25" r="8"/>
    <circle cx="148" cy="115.5" r="11"/><circle id="moving-spot" cy="115.5" r="8"/>
  </g>
  <text x="164" y="93">Splitter</text>
  <rect x="122" y="201" width="52" height="27" rx="6" fill="#122939" stroke="#678190"/>
  <rect x="130" y="207" width="36" height="12" rx="3" fill="#010813"/>
  <circle id="beam-spot" cx="148" cy="211" r="14" fill="url(#laser-spot)"/>
  <text x="17" y="190">Detector</text>
  <text x="16" y="218" id="beam-power">0.0%</text>
  <rect x="198" y="151" width="171" height="80" rx="8" fill="#061523" stroke="#2b4458"/>
  <text x="209" y="170">Returning waves</text>
  <path d="M207 198H360" stroke="#708090" stroke-width=".7"/>
  <g fill="none" stroke-width="1.5" stroke-linecap="round">
    <path id="fixed-wave" stroke="#66bfe2"/>
    <path id="moving-wave" stroke="#ff9e5a" stroke-dasharray="3 3"/>
    <path id="combined-wave" stroke="white" stroke-width="2.25"/>
  </g>
</svg>`

function plot(state) {
  const curves = { reference: [], moving: [], output: [] }
  for (let i = 0; i <= 100; i++) {
    const point = wave(state, (2 * i) / 100)
    for (const k in curves)
      curves[k].push(
        (i ? 'L' : 'M') + (207 + i * 1.53).toFixed(1) + ' ' + (198 - 20 * point[k]).toFixed(1),
      )
  }
  $('#fixed-wave').setAttribute('d', curves.reference.join(''))
  $('#moving-wave').setAttribute('d', curves.moving.join(''))
  $('#combined-wave').setAttribute('d', curves.output.join(''))
}

export function optics(back, room) {
  modal(
    'Michelson lab',
    `
  <div id="optics">
    <div>${diagram}
      <div class="wave-key"><span>Fixed</span><span>Moving</span><span>Combined</span></div>
    </div>
    <div class="bench-controls">
      <label class="row">Laser
        <select id="laser-line">${wavelengths.map((l) => `<option value="${l.nm}">${l.name} · ${l.nm} nm</option>`).join('')}</select>
      </label>
      <label class="row" for="travel">Move the mirror <output id="arm-travel" for="travel"></output></label>
      <div class="bench-slide">
        <button id="back-nm" aria-label="Subtract one nanometre">−</button>
        <input id="travel" type="range" min="0" max="400" value="0">
        <button id="next-nm" aria-label="Add one nanometre">+</button>
      </div>
      <div class="bench-target">
        <div aria-live="polite"><small id="lab-step"></small><b id="lab-task"></b></div>
        <button id="lab-check" class="primary">Check</button>
      </div>
      <p id="lab-answer" role="status"></p>
      <details id="lab-notes">
        <summary>How does LIGO use this?</summary>
        <p>The splitter sends light to both mirrors. When the returning waves cancel at the detector, its spot goes dark. The light goes back toward the laser.</p>
        <p>The mirror moves once, but light travels the extra distance twice. Move it a quarter wavelength for a bright spot, then another quarter for darkness.</p>
        <p>This <a href="https://dcc.ligo-wa.caltech.edu/LIGO-G2502341/public" target="_blank" rel="noopener">tabletop demo</a> magnifies mirror motion. <a href="https://www.ligo.caltech.edu/page/ligos-ifo" target="_blank" rel="noopener">LIGO</a> uses extra mirrors to extend the light path. A passing gravitational wave changes the relative arm lengths and the light reaching the detector.</p>
      </details>
      <button id="lab-menu">Other games</button>
    </div>
  </div>`,
    'games',
  )
  const beam = $('#beam-bench'),
    line = $('#laser-line'),
    slider = $('#travel')
  const readout = $('#arm-travel'),
    meter = $('#beam-power'),
    answer = $('#lab-answer'),
    check = $('#lab-check')
  let stage = 0,
    state
  function draw() {
    const travel = slider.valueAsNumber
    const laser = wavelengths[line.selectedIndex]
    state = bench(laser.nm, travel)
    readout.textContent = travel + ' nm'
    meter.textContent = (100 * state.power).toFixed(1) + '%'
    slider.setAttribute('aria-valuetext', travel + ' nanometres, detector ' + meter.textContent)
    $('#back-nm').disabled = travel === 0
    $('#next-nm').disabled = travel === 400
    const x = 269 + travel * 0.14
    beam.style.color = laser.color
    $('#split-path').setAttribute('d', 'M81 115.5H148V25M148 115.5H' + x)
    $('#moving-spot').setAttribute('cx', x)
    $('#mirror-slide').setAttribute('transform', 'translate(' + x + ',115.5)')
    $('#beam-spot').style.opacity = $('#detector-beam').style.opacity = Math.sqrt(state.power)
    plot(state)
    answer.textContent = ''
  }
  function target() {
    $('#lab-step').textContent = ['1 of 2', '2 of 2', 'Complete'][stage]
    $('#lab-task').textContent = [
      'Find the first bright peak.',
      'Keep going to the next dark spot.',
      'You found both fringes. Keep exploring.',
    ][stage]
    check.textContent = stage === 2 ? 'Reset' : 'Check'
  }
  let pending
  function publish(check = false) {
    if (!room || !slider.isConnected) return
    clearTimeout(pending)
    room.send('optics', { line: line.selectedIndex, travel: slider.valueAsNumber, check })
  }
  function follow({ line: index, travel, stage: step }) {
    line.selectedIndex = index
    slider.value = travel
    stage = step
    target()
    draw()
  }
  if (room) {
    follow(room.initial)
    room.watch(slider, 'optics', follow)
  }
  slider.oninput = () => {
    draw()
    if (room) {
      clearTimeout(pending)
      pending = setTimeout(() => publish(), 120)
    }
  }
  slider.onchange = () => publish()
  line.onchange = () => {
    stage = 0
    target()
    draw()
    publish()
  }
  $('#back-nm').onclick = () => {
    slider.stepDown()
    draw()
    publish()
  }
  $('#next-nm').onclick = () => {
    slider.stepUp()
    draw()
    publish()
  }
  check.onclick = () => {
    if (room && (stage === 2 || checkpoint(stage, state))) return publish(true)
    if (stage === 2) {
      stage = 0
      slider.value = 0
      draw()
    } else if (checkpoint(stage, state)) stage++
    else {
      const d = (state.nm * (stage + 1)) / 4
      const direction = d > state.travel ? 'Increase' : 'Decrease'
      answer.textContent =
        direction + ' the travel. Aim for ' + (stage ? 'half' : 'a quarter of') + ' the wavelength.'
    }
    target()
  }
  $('#lab-menu').onclick = back
  target()
  draw()
}
