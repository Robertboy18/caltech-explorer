import { sprintStart, sprintStep, sprintTap, sprintPoint, sprintBeat } from '../rules/sprint'

export const dashPanel = `
  <div class="split-time">
    <b id="dash-distance">0 m</b>
    <span id="dash-feedback" role="status">Ready</span>
    <time id="dash-time">0.00 s</time>
  </div>
  <div class="rhythm" aria-hidden="true"><i></i></div>
  <button id="dash-tap" class="primary wide">Wait for Go</button>`

export function dash(area, p) {
  const state = sprintStart()
  const feedback = area.querySelector('#dash-feedback')
  const distance = area.querySelector('#dash-distance')
  const timer = area.querySelector('#dash-time')
  const tap = area.querySelector('#dash-tap')
  const marker = area.querySelector('.rhythm i')
  let cue,
    lastMetre,
    elapsed = 0
  function prompt(message, action) {
    if (cue !== message) feedback.textContent = cue = message
    if (tap.textContent !== action) tap.textContent = action
  }
  function press() {
    const outcome = sprintTap(state)
    if (outcome === 'early')
      return 'False start. Wait for Go, then tap as the dot reaches the middle.'
    if (outcome === 'on') prompt('On beat', 'Stride')
    if (outcome === 'off') prompt('Off beat', 'Stride')
  }
  function frame(dt, shared) {
    if (shared) {
      Object.assign(state, shared)
      if (state.cue && state.time - state.last <= 0.78)
        prompt(state.cue === 'on' ? 'On beat' : 'Off beat', 'Stride')
    } else sprintStep(state, dt)
    Object.assign(p, sprintPoint(state.distance))
    const metre = Math.floor(state.distance)
    if (metre !== lastMetre) {
      lastMetre = metre
      distance.textContent = metre + ' m'
    }
    const t = state.time
    timer.textContent = Math.max(0, t).toFixed(2) + ' s'
    marker.style.left = 100 * sprintBeat(t) + '%'
    if (state.finish) {
      prompt('Finish', '100 m')
      elapsed += dt
      if (elapsed > 0.52) {
        const time = state.finish.toFixed(2) + ' s'
        const title = state.finish < 13 ? 'Under 13 seconds!' : 'Across the line'
        return title + ' · ' + time + ' · ' + state.hits + ' on beat'
      }
    } else if (t < 0) {
      prompt(t < -1 ? 'Ready' : 'Set', 'Wait · ' + Math.ceil(-t))
    } else if (!Number.isFinite(state.last)) prompt('Go!', 'Stride')
    else if (t - state.last > 0.78) prompt('Coasting', 'Stride')
  }
  frame(0)
  return {
    press, frame,
    get time() {
      return state.time
    },
  }
}
