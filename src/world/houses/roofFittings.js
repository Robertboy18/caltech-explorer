// Rooftop pieces in the drone footage (P_-DLp0cdXI at 218 s): capped white
// chimneys, goose-neck vents and small hatches over the South Houses, and
// large raised hatches over the North Houses. Places and sizes are estimates.
export const roofFittings = {
  chimney: '#ebe4d6', vent: '#c6c1b6', hatch: '#5b4b4c', skylight: '#6f5d5a',
}

const inside = ([l, t, r, d], x, z, margin) =>
  x > l - margin && x < r + margin && z > t - margin && z < d + margin

// A place on one run, `s` of the way along its ridge and `off` metres down the
// slope. Skip crossings, where another roof would cut through the fitting.
function spot(runs, i, rise, tries, off) {
  const [l, t, r, d] = runs[i]
  const across = r - l > d - t
  const half = Math.min(r - l, d - t) / 2 + .31
  for (const s of tries) {
    const x = across ? l + s * (r - l) : (l + r) / 2 + off
    const z = across ? (t + d) / 2 + off : t + s * (d - t)
    if (runs.some((run, j) => j !== i && inside(run, x, z, 1.5))) continue
    const pitch = Math.atan2(rise, half) * Math.sign(off)
    return {
      x, z, across, lift: rise * (1 - Math.abs(off) / half),
      // The tilt about the ridge, as the roll and tip arguments of Batch.box.
      roll: across ? 0 : -pitch, tip: across ? pitch : 0,
    }
  }
}

// `stretch` lengthens the shaft of one standing low on a hip.
export function chimney(b, { x, z }, y, stretch = 0) {
  const white = roofFittings.chimney, peak = [x, y + 1.62 + stretch, z]
  b.box(x, y + .5 + stretch / 2, z, .66, 1.3 + stretch, .66, white)
  for (const [w, d] of [[.7, .22], [.22, .7]]) b.box(x, y + .84 + stretch, z, w, .28, d, '#4a423d')
  b.box(x, y + 1.19 + stretch, z, .84, .09, .84, '#ded5c3')
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    .map(([u, v]) => [x + .37 * u, y + 1.23 + stretch, z + .37 * v])
  corner.forEach((from, k) => b.quad(from, corner[(k + 1) % 4], peak, peak, white, .93))
}

export function vent(b, { x, z }, y) {
  b.box(x, y + .2, z, .22, .52, .22, roofFittings.vent)
  b.box(x, y + .49, z + .11, .3, .17, .42, '#b1aca2')
}

// A flat lid on a pale flashing, lying with the slope.
function lid(b, { x, z, across, roll, tip }, y, long, short, color) {
  const [w, d] = across ? [long, short] : [short, long]
  b.box(x, y + .01, z, w + .24, .09, d + .24, '#c9c0b4', 0, roll, tip)
  b.box(x, y + .1, z, w, .24, d, color, 0, roll, tip)
}

export function fittings(b, runs, eaves, rises, north) {
  runs.forEach(([l, t, r, d], i) => {
    const length = Math.max(r - l, d - t), y = eaves + .009 * i
    const at = (tries, off) => spot(runs, i, rises[i], tries, off)
    const place = (draw, where) => where && draw(b, where, y + where.lift)
    if (north) {
      const side = i % 2 ? -2.3 : 2.3
      for (const s of [[.32, .22, .12, .45], [.68, .78, .88]]) {
        const where = length >= 24 && at(s, side)
        if (where) lid(b, where, y + where.lift, 2.3, 1.5, roofFittings.skylight)
      }
      place(vent, at([.5, .4, .6], -side * .6))
      return
    }
    if (length >= 18) place(chimney, at([.3, .18, .42, .7, .84], .9))
    place(vent, at([.68, .56, .8, .2, .9], -1.6))
    const where = length >= 24 && i % 2 === 0 && at([.52, .4, .62, .1, .9], 2.1)
    if (where) lid(b, where, y + where.lift, 1, .8, roofFittings.hatch)
  })
}
