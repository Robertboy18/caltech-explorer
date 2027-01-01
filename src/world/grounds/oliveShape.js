// The campus olives, after DTFS36IaRQ8 at 398 and 478 s and LDFTIZ-_b8c at
// 1136 s: a short twisted bole, a few crooked limbs and a broad, see-through
// crown of small grey sprays. Shapes are in tree heights and are estimates.
// Every trunk ends at the same tips, so one crown and its baked light serve all.
const A = [.25,.61,.05], B = [-.1,.66,.22], C = [-.1,.57,-.24], D = [.14,.74,-.17],
  E = [-.28,.56,0], F = [.14,.54,.21], G = [0,.8,.02]
export const oliveTips = [A,B,C,D,E,F,G]

// A path is a run of [x, y, z, radius]. The bole comes first.
const at = (p, r) => [...p.slice(0, 3), r]
function lowCrotch() {
  const bole = [[0,-.024,0,.046],[.006,.05,-.004,.036],[-.004,.105,.005,.031],[.004,.15,.002,.029]]
  const east = [[.008,.1,0,.025],[.056,.21,.012,.022],[.08,.35,.05,.018],[.185,.46,.03,.012],at(A,.005)]
  const west = [[-.008,.11,.008,.023],[-.052,.22,.04,.02],[-.04,.36,.095,.016],[-.11,.5,.12,.011],at(B,.005)]
  const north = [[0,.09,-.01,.02],[-.02,.2,-.065,.017],[-.075,.31,-.105,.013],[-.06,.44,-.19,.009],at(C,.004)]
  return [bole, east, west, north,
    [at(east[2],.012),[.075,.44,.13,.009],at(F,.004)],
    [at(east[2],.013),[.065,.49,-.035,.01],[.12,.62,-.085,.007],at(D,.003)],
    [at(west[2],.012),[-.15,.41,.06,.009],[-.2,.52,.03,.007],at(E,.003)],
    [at(west[3],.009),[-.035,.6,.085,.007],[-.035,.72,.055,.005],at(G,.003)]]
}
// Two heavy stems part just above the roots, as beside the Olive Walk.
function splitBase() {
  const bole = [[0,-.024,0,.048],[-.004,.035,.002,.037],[.003,.075,-.003,.032]]
  const east = [[.006,.055,0,.025],[.035,.16,-.022,.023],[.075,.28,-.07,.02],[.065,.42,-.08,.015],
    [.12,.57,-.13,.01],at(D,.004)]
  const west = [[-.006,.05,.006,.024],[-.035,.15,.022,.022],[-.095,.27,.018,.019],[-.085,.41,.08,.014],
    [-.135,.54,.15,.009],at(B,.004)]
  return [bole, east, west,
    [at(east[2],.015),[.165,.39,-.02,.012],[.17,.5,.05,.009],at(A,.004)],
    [at(east[3],.011),[.005,.47,-.17,.008],at(C,.004)],
    [at(west[2],.013),[-.19,.36,-.025,.01],[-.2,.49,.015,.007],at(E,.003)],
    [at(west[3],.01),[.01,.46,.1,.008],at(F,.003)],
    [at(west[3],.01),[-.025,.55,.03,.008],[-.05,.68,.05,.005],at(G,.003)]]
}
// A taller, corkscrewed bole carrying its limbs higher.
function twistedBole() {
  const bole = [[0,-.024,0,.047],[-.009,.055,.004,.037],[.012,.12,-.005,.031],[-.008,.19,.003,.029],
    [.002,.245,0,.027]]
  const east = [[0,.19,0,.025],[.075,.29,.018,.021],[.12,.41,-.02,.016],[.2,.5,.01,.011],at(A,.005)]
  const west = [[-.002,.2,.004,.023],[-.055,.31,.022,.019],[-.12,.4,.1,.014],[-.08,.53,.17,.009],at(B,.004)]
  const north = [[0,.21,-.004,.021],[.022,.33,-.08,.016],[-.05,.44,-.13,.012],[-.05,.52,-.21,.008],at(C,.004)]
  return [bole, east, west, north,
    [at(east[2],.012),[.085,.53,-.095,.009],[.14,.63,-.1,.006],at(D,.003)],
    [at(east[1],.012),[.065,.39,.11,.009],at(F,.004)],
    [at(west[1],.012),[-.17,.38,-.015,.009],[-.205,.49,-.05,.007],at(E,.003)],
    [at(west[2],.011),[-.055,.55,.07,.008],[-.05,.69,.035,.005],at(G,.003)]]
}

export const olivePaths = [lowCrotch(), splitBase(), twistedBole()]
// The same runs as [start, end, radius, radius] sections, for the contacts.
export const oliveTrunks = olivePaths.map(paths => paths.flatMap(path =>
  path.slice(1).map((end, i) => [path[i].slice(0, 3), end.slice(0, 3), path[i][3], end[3]])))

export const oliveVariant = (x, z) =>
  Math.floor(Math.abs(x * 7.31 + z * 3.17)) % olivePaths.length

// One continuous tube through a path. Each ring turns with the limb and is
// shared by the sections on both sides, so no joint can open. Two slow
// harmonics which wind with height make the fluted, twisted bark outline.
export function limb(b, path, sides, tones, ridge) {
  let across = [1, 0, 0]
  const rings = path.map(([x, y, z, r], i) => {
    const prev = path[Math.max(0, i - 1)], next = path[Math.min(path.length - 1, i + 1)]
    const along = unit([next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]])
    const lean = dot(across, along)
    across = unit(across.map((v, k) => v - along[k] * lean))
    const over = cross(along, across)
    return Array.from({ length: sides }, (_, j) => {
      const a = j * 2 * Math.PI / sides
      const f = r * (1 + ridge * (Math.sin(3 * a + 23 * y) + .6 * Math.sin(2 * a - 37 * y + 1.7)))
      const c = Math.cos(a) * f, s = Math.sin(a) * f
      return [x + across[0] * c + over[0] * s, y + across[1] * c + over[1] * s,
        z + across[2] * c + over[2] * s]
    })
  })
  for (let i = 1; i < rings.length; i++)
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides
      b.quad(rings[i - 1][j], rings[i - 1][k], rings[i][k], rings[i][j], tones[j % tones.length])
    }
  return rings.at(-1)
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = v => {
  const l = Math.hypot(...v) || 1
  return v.map(x => x / l)
}

// Small cards around each limb end, more to close the gaps between
// neighbouring ends, a domed top and a hanging fringe. Returns 113 cards as
// [centre x, y, z, width, height, heading, tilt, hangs].
export function oliveCards(rand) {
  const cards = []
  const add = (x, y, z, heading, tilt, hangs = false) =>
    cards.push([x, y, z, .15 + .07 * rand(), .17 + .08 * rand(), heading, tilt, hangs])
  oliveTips.forEach(([x, y, z], tip) => {
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4 + tip * 1.3, r = j ? .04 + .055 * rand() : 0
      add(x + r * Math.sin(a), y + .095 * (rand() - .42), z + r * Math.cos(a),
        a + .9 * rand() - .45, .15 + 1.2 * rand())
    }
  })
  const ring = oliveTips.slice(0, 6).sort((a, b) => Math.atan2(a[0], a[2]) - Math.atan2(b[0], b[2]))
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % ring.length]
    for (const t of [.34, .66]) {
      const x = p[0] + (q[0] - p[0]) * t, z = p[2] + (q[2] - p[2]) * t
      add(x * 1.05, p[1] + (q[1] - p[1]) * t + .05 * (rand() - .4), z * 1.05,
        Math.atan2(x, z) + rand() - .5, .35 + rand())
    }
  })
  // The middle of the crown and its rounded top.
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4, r = .07 + .012 * i
    add(r * Math.sin(a), .62 + .014 * (i % 5), r * Math.cos(a), a + rand(), .7 + .7 * rand())
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + .5 * rand(), r = .12 + .08 * rand()
    add(r * Math.sin(a), .76 + .07 * rand(), r * Math.cos(a), a, .6 + .6 * rand())
  }
  for (let i = 0; i < 18; i++) {
    const a = i * Math.PI / 9 + .3 * (rand() - .5), r = .25 + .11 * rand()
    add(r * Math.sin(a), .43 + .07 * rand(), r * Math.cos(a), a + .5 * (rand() - .5),
      .15 + .45 * rand(), true)
  }
  return cards
}

// Narrow grey leaves in pairs along thin shoots, with sky between them.
export function oliveSpray(c, random) {
  // Silver-green, as in the footage. Paler tips read as frost.
  const pigment = ['#323b2c','#414b37','#525d44','#636e52','#747e62','#868e73','#979e84']
  function leaf(x, y, heading) {
    const long = 6 + random() * 5, short = 1.7 + random() * 1.1
    const u = x + Math.sin(heading) * long, v = y - Math.cos(heading) * long
    if (Math.min(u, 512 - u, v, 512 - v) <= long + 1) return
    // Younger leaves toward the far end of the card catch the light.
    const tone = Math.floor(1.4 + 3.2 * random() + (300 - v) / 120)
    c.fillStyle = pigment[Math.max(0, Math.min(6, tone))]
    c.beginPath()
    c.ellipse(u, v, long, short, heading - Math.PI / 2, 0, 6.29)
    c.fill()
  }
  function shoot(x, y, heading, length, width, forks) {
    for (let i = 1; i * 11 < length; i++) {
      heading += .2 * (random() - .5)
      const X = x + 11 * Math.sin(heading), Y = y - 11 * Math.cos(heading)
      if (X < 12 || X > 500 || Y < 12) return
      c.lineWidth = width
      c.strokeStyle = '#716f5b'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
      x = X
      y = Y
      // The shoots meet at the foot, so leave their first lengths bare.
      if (i > 4 || !forks)
        for (const side of [-1, 1]) leaf(x, y, heading + side * (.45 + .7 * random()))
      if (forks && i % 5 === 2)
        shoot(x, y, heading + (i % 10 === 2 ? 1 : -1) * (.6 + .5 * random()),
          50 + 90 * random(), 1.3, false)
    }
  }
  for (let i = 0; i < 11; i++)
    shoot(256 + 90 * (random() - .5), 500, .22 * (i - 5) + .2 * (random() - .5),
      310 + 220 * random(), 2.2, true)
  return c.canvas
}
