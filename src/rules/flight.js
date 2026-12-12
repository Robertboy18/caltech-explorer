// Toy presets, not engineering or motor design data. Integrate a vertical flight.
export function launch(power, fins, nozzle) {
  const dt = 0.01,
    m = 1 + 0.1 * fins,
    f = [32, 45, 57][power] * [0.8, 1, 0.94][nozzle]
  let v = 0,
    h = 0,
    lean = 0.11,
    spin = 0.06,
    peak = 0,
    apogee = 0,
    track = []
  for (let i = 0; i < 6000; i++) {
    let t = i * dt,
      thrust = t < [3.7, 2.9, 2.4][power] ? f : 0
    spin +=
      dt * ((0.55 - fins * 0.9) * lean - 0.48 * spin + 0.12 * Math.sin(t * 4))
    lean = Math.max(-1.48, Math.min(1.48, lean + dt * spin))
    let drag =
      (0.004 + 0.001 * fins + 0.009 * Math.abs(Math.sin(lean))) *
      v *
      Math.abs(v)
    v += ((thrust * Math.cos(lean) - drag) / m - 9.80665) * dt
    h += v * dt
    if (h > peak) {
      peak = h
      apogee = t
    }
    track.push({ t, h: Math.max(0, h), v, lean, thrust, drag })
    if (h < 0) break
  }
  return { track, peak, apogee }
}
