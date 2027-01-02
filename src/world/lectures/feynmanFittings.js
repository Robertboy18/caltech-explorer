import { LatheGeometry, Vector2 } from 'three'
import { localDateTime } from '../../engine/astro'
import { painted } from '../../interiors/roomKit'

const ivory = '#fff2d9'
const walnut = '#81422b'
const ebony = '#291f21'
const sides = [-1, 1]
const pi = Math.PI

// One instanced opal bowl for the intersections of the principal beams.
// The finer quarter panels are woodwork, not extra rows of luminaires.
export function ceiling(k) {
  const { box, drum, w, d, h } = k
  const dx = (w * 2) / 5,
    dz = (d * 2) / 6
  // A shallow saucer with stepped rings on a thin stem. The shape follows a
  // June 2010 tour (L_xP1LLYjAQ at 19 s), before the 2011 renovation, whose
  // album also shows luminous bowls. The profile is [radius, height from the
  // rim]; its sizes and the drop below the beams are estimates.
  const arc = [
    [0, -0.15], [0.065, -0.146], [0.1, -0.118], [0.18, -0.11], [0.2, -0.08], [0.28, -0.068],
    [0.3, -0.042], [0.37, -0.028], [0.38, 0], [0.33, 0.014], [0, 0.02],
  ]
  const bowl = k.profile(
    'Opal bowl',
    'light',
    new LatheGeometry(
      arc.map((p) => new Vector2(...p)),
      16,
    ),
  )
  for (let i = 0; i <= 10; i++) {
    const x = -w + (dx * i) / 2,
      main = !(i % 2)
    box(x, h - 0.057, 0, main ? 0.189 : 0.052, main ? 0.23 : 0.088, 2 * d, ivory)
    if (main) box(x, h - 0.078, 0, 0.299, 0.129, 2 * d, '#f5e5c5')
  }
  for (let j = 0; j <= 12; j++) {
    const z = -d + (dz * j) / 2,
      main = !(j % 2)
    box(0, h - 0.056, z, 2 * w, main ? 0.218 : 0.08, main ? 0.189 : 0.052, ivory)
    if (!main) continue
    box(0, h - 0.077, z, 2 * w, 0.12, 0.295, '#f5e5c5')
    if (j === 0 || j === 12) continue
    for (let i = 1; i < 5; i++) {
      const x = -w + dx * i, rim = h - 0.6, top = h - 0.185
      drum(x, top, z, 0.15, 0.05, 0.15, '#f1e6cc')
      drum(x, (top + rim) / 2, z, 0.024, top - rim, 0.024, '#a89470', 'metal')
      bowl(x, rim, z, '#fff6da')
      // Faint bands mark the rim and the step seen from the seats.
      drum(x, rim + 0.002, z, 0.778, 0.018, 0.778, '#d8c294', 'metal')
      drum(x, rim - 0.074, z, 0.566, 0.012, 0.566, '#fdf0cc', 'metal')
    }
  }
  for (const x of [-3.78, 0, 3.78]) {
    const z = -d + 2
    box(x, h - 0.73, z, 0.039, 1.46, 0.039, '#faf1df')
    box(x, h - 1.51, z, 0.626, 0.207, 0.422, '#242a34')
    box(x, h - 1.391, z, 0.61, 0.045, 0.408, '#555864')
    drum(x + 0.117, h - 1.51, z - 0.218, 0.136, 0.086, 0.136, ebony, 'matte', 0, pi / 2)
  }
}

function galleryClock({ box, drum, panel, d, h }) {
  box(0, h - 0.931, d - 0.07, 0.267, 0.239, 0.152, ebony)
  drum(0, h - 0.931, d - 0.173, 0.594, 0.124, 0.594, '#726e61', 'matte', 0, pi / 2)
  const map = painted(192, 192, () => {})
  panel(0, h - 0.931, d - 0.238, 0.527, 0.527, map, pi).name = 'East Bridge · dial'
  let last
  return {
    update(minute) {
      if (last === minute || !Number.isFinite(minute)) return
      last = minute
      const [hour, min] = localDateTime(minute * 60000)
        .slice(-5)
        .split(':')
        .map(Number)
      const c = map.image.getContext('2d')
      c.save()
      c.translate(96, 96)
      c.fillStyle = '#262a32'
      c.beginPath()
      c.arc(0, 0, 92, 0, 2 * pi)
      c.fill()
      c.fillStyle = '#fffbed'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 23px Arial'
      for (let i = 1; i <= 12; i++)
        c.fillText(String(i), 69 * Math.sin((i * pi) / 6), -69 * Math.cos((i * pi) / 6))
      c.save()
      c.rotate(((hour + min / 60) * pi) / 6)
      c.fillRect(-4, -45, 8, 53)
      c.restore()
      c.rotate((min * pi) / 30)
      c.fillRect(-2, -70, 4, 80)
      c.restore()
      map.needsUpdate = true
    },
  }
}

// The panel rail climbs with the rake, then flattens over the landing.
// Narrow repeated strips make up each sloped-edge panel without a new mesh.
export function sideWalls(k) {
  const { box, d, h, w } = k
  const ends = [-d, -2.7, 5.77, d]
  const levels = [2.914, 2.914, 5.493, 5.493]
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const length = ends[i + 1] - ends[i],
        rise = levels[i + 1] - levels[i]
      const angle = -Math.atan2(rise, length)
      const x = s * (w - 0.087)
      // Break the moulding at the upper stair instead of carrying it
      // across the door's raised panels and illuminated sign.
      const from = ends[i]
      const to = s === 1 && i === 1 ? 4.404 : ends[i + 1]
      const middle = (from + to) / 2
      const y = levels[i] + (rise * (middle - from)) / length
      const span = (to - from) / Math.cos(angle)
      box(x, y, middle, 0.15, 0.248, span, '#935538', 'wood', 0, angle)
      for (const edge of sides)
        box(
          x,
          y + 0.124 * edge,
          middle - 0.124 * edge * Math.sin(angle),
          0.195,
          0.035,
          span,
          '#52312a',
          'wood',
          0,
          angle,
        )
      const panels = [2, 4, 1][i]
      const width = length / panels
      for (let j = 0; j < panels; j++) {
        const sections = rise ? 10 : 1
        const dz = (width - 0.214) / sections
        for (let a = 0; a < sections; a++) {
          const v = ends[i] + j * width + 0.107 + (a + 0.5) * dz
          const base = levels[i] + ((v - ends[i]) / length) * rise + 0.137
          box(s * w, (base + h - 0.265) / 2, v, 0.08, h - 0.265 - base, dz, '#eadab9')
        }
        const base = levels[i] + (j / panels) * rise + 0.135
        const u = ends[i] + j * width
        box(s * (w - 0.041), (base + h) / 2, u, 0.101, h - base, 0.152, ivory)
        for (const t of sides)
          box(s * (w - 0.054), (base + h) / 2, u + t * 0.074, 0.093, h - base, 0.03, '#fff6e6')
      }
    }
    box(s * (w - 0.055), h - 0.184, 0, 0.173, 0.164, 2 * d, ivory)
    box(s * (w - 0.053), 3.755, -d + 0.62, 0.147, 0.634, 0.231, ebony)
    box(s * (w - 0.18), 3.755, -d + 0.62, 0.286, 1.026, 0.462, '#232329')
  }
  box(0, 5.493, d - 0.064, 2 * w, 0.278, 0.132, walnut, 'wood')
  for (const y of [5.355, 5.633]) box(0, y, d - 0.076, 2 * w, 0.039, 0.164, ebony, 'wood')
  for (let i = -2; i <= 2; i++) box(i * 2.67, 6.13, d - 0.031, 2.456, 0.736, 0.066, '#e9d6b4')
  box(0, h - 0.184, d - 0.055, 2 * w, 0.165, 0.172, ivory)
  return galleryClock(k)
}

// Three tracks and two rows. The centre blind hides the upper slate.
// The 2026 event shows chalk low on the left. An original illustrative
// sketch projects uniform circular motion onto a cosine, all in one map.
function chalk({ panel, box, random, d }) {
  const map = painted(1536, 512, (c, w, h) => {
    c.fillStyle = '#34333a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 850; i++) {
      c.fillStyle = i % 7 ? '#ffffff06' : '#090c1619'
      c.fillRect(w * random(), h * random(), 8 + random() * 131, 0.7 + random() * 11)
    }
    for (let i = 0; i < 350; i++) {
      c.fillStyle = '#fbf6ec1f'
      c.fillRect(w * random(), h * random(), 1 + random() * 10, 0.98)
    }
    c.strokeStyle = '#dfded489'
    c.fillStyle = '#eeeaddb2'
    c.lineWidth = 2
    c.font = 'italic 24px Georgia'
    c.beginPath()
    c.arc(147, 380, 74, 0, 2 * pi)
    c.moveTo(177, 380)
    c.arc(147, 380, 30, 0, -pi / 3, true)
    c.moveTo(147, 380)
    c.lineTo(184, 316)
    c.lineTo(184, 380)
    c.moveTo(147, 293)
    c.lineTo(147, 465)
    c.moveTo(52, 380)
    c.lineTo(239, 380)
    c.moveTo(279, 294)
    c.lineTo(279, 465)
    c.moveTo(268, 380)
    c.lineTo(468, 380)
    c.moveTo(279, 306)
    for (let i = 1; i <= 96; i++) c.lineTo(279 + 1.875 * i, 380 - 74 * Math.cos((i * pi) / 48))
    c.stroke()
    c.fillText('θ', 182, 364)
    c.fillText('R', 142, 332)
    c.fillText('x', 253, 316)
    c.fillText('θ', 463, 401)
    c.font = 'italic 34px Georgia'
    c.fillText('x = R cos θ', 648, 363)
    c.fillText('y = R sin θ', 649, 421)
  })
  panel(0, 2.64, -d + 0.097, 6.81, 2.412, map)
  box(0, 2.637, -d + 0.043, 6.985, 2.549, 0.08, '#1e202a')
  for (const x of [-3.415, -1.138, 1.138, 3.415]) {
    box(x, 2.919, -d + 0.113, 0.057, 3.087, 0.064, '#181820')
  }
  for (const y of [1.419, 2.63, 3.848]) box(0, y, -d + 0.112, 6.877, 0.056, 0.051, '#1c1b22')
  box(0, 3.562, -d + 0.192, 2.214, 1.789, 0.042, '#fff7e8')
  box(0, 2.669, -d + 0.223, 2.225, 0.049, 0.088, '#c8beb2')
  box(0, 4.451, -d + 0.117, 7.095, 0.179, 0.242, ivory)
  // The long casing projects beyond both ends of the track header.
  box(0, 4.971, -d + 0.161, 9.634, 0.414, 0.339, '#fcf4df')
  box(0, 4.759, -d + 0.201, 9.464, 0.014, 0.113, '#5c544b')
  box(0, 1.348, -d + 0.151, 6.953, 0.074, 0.22, '#d2ccc2')
  for (const x of [-2.9, -2.374, 0.452, 1.227, 2.817]) {
    box(x, 1.414, -d + 0.205, 0.121, 0.048, 0.058, x > 0 ? '#dbc996' : ivory)
  }
}

function bench({ box, solid }, x, z) {
  box(x, 0.522, z, 4.272, 1.044, 0.824, ivory)
  box(x, 1.057, z, 4.349, 0.087, 0.911, '#d99d58', 'wood')
  box(x, 0.518, z + 0.419, 4.143, 1.02, 0.064, '#6c3a20', 'wood')
  for (let i = -3.5; i <= 3.5; i++)
    for (const y of [0.298, 0.759]) {
      box(x + i * 0.512, y, z + 0.46, 0.474, 0.421, 0.038, '#ae6037', 'wood')
    }
  box(x, 0.049, z + 0.431, 4.205, 0.097, 0.094, walnut, 'wood')
  box(x, 1.104, z, 0.585, 0.012, 0.358, '#df9e5b', 'wood')
  for (const s of sides) box(x + s * 0.216, 1.113, z, 0.043, 0.014, 0.074, ebony)
  solid(x, z, 4.35, 0.965, true, 0, 1.12)
}

export function demonstrationWall(k) {
  const { box, solid, d, w } = k
  chalk(k)
  for (const s of sides) {
    const x = s * 4.172
    box(x, 1.047, -d + 0.063, 1.154, 2.093, 0.11, ebony)
    box(x, 1.01, -d + 0.132, 0.992, 2.02, 0.043, walnut, 'wood')
    for (const r of sides)
      for (let j = 0; j < 4; j++) {
        box(x + r * 0.228, 0.275 + j * 0.49, -d + 0.158, 0.375, 0.397, 0.036, '#5c2e1c', 'wood')
      }
    box(x + s * 0.38, 1.035, -d + 0.19, 0.108, 0.044, 0.067, '#c6a15e', 'metal')
    const yaw = -0.219 * s
    box(s * 5.63, 2.586, -d + 0.207, 0.128, 0.397, 0.438, '#464445', 'metal')
    box(s * 5.63, 2.586, -d + 0.43, 1.582, 0.941, 0.11, '#353335', 'matte', yaw)
    box(s * 5.609, 2.586, -d + 0.501, 1.53, 0.891, 0.06, '#10101a', 'matte', yaw)
    bench(k, s * 2.625, -d + 1.517)
  }
  // The glazed display faces the room. A narrow side door separates
  // it from the exit. Cabinet contents are indistinct in the photos.
  const x = w - 0.826
  box(x, 0.974, -d + 0.081, 1.357, 1.948, 0.11, walnut, 'wood')
  box(x, 0.974, -d + 0.159, 1.235, 1.824, 0.058, '#514338')
  for (const y of [0.081, 0.493, 0.965, 1.434, 1.892])
    box(x, y, -d + 0.25, 1.338, 0.059, 0.217, walnut, 'wood')
  box(x, 0.974, -d + 0.352, 1.306, 1.862, 0.012, '#b7cdcf', 'glass')
  for (const dx of [-0.646, 0, 0.646]) box(x + dx, 0.974, -d + 0.366, 0.051, 1.946, 0.071, walnut, 'wood')
  solid(x, -d + 0.201, 1.356, 0.401, true, 0, 1.95)
  box(w - 0.06, 1.039, -d + 0.868, 0.139, 2.078, 0.896, ebony)
  box(w - 0.136, 0.99, -d + 0.868, 0.054, 1.98, 0.794, walnut, 'wood')
  box(w - 0.187, 0.994, -d + 1.18, 0.095, 0.067, 0.077, '#dcbb84', 'metal')
  // Opposite cabinet and a pale diagram on the blue plaque visible
  // above the left demonstration door in Caltech's May 2026 view.
  box(-x, 1.01, -d + 0.074, 1.516, 1.061, 0.157, walnut, 'wood')
  for (const s of sides) {
    box(-x + s * 0.359, 1.01, -d + 0.166, 0.655, 0.961, 0.061, '#824528', 'wood')
    box(s * 4.961, 1.165, -d + 0.07, 0.093, 0.143, 0.154, '#393439', 'metal')
    k.drum(s * 4.961, 1.165, -d + 0.173, 0.139, 0.395, 0.139, '#ae3528')
    k.drum(s * 4.961, 1.391, -d + 0.173, 0.086, 0.083, 0.086, ebony)
  }
  const plaque = painted(192, 176, (c) => {
    c.fillStyle = '#283d55'
    c.beginPath()
    for (let i = 0; i < 6; i++) c.lineTo(96 + 95 * Math.cos((i * pi) / 3), 88 + 95 * Math.sin((i * pi) / 3))
    c.fill()
    c.strokeStyle = '#ddd9c7'
    c.lineWidth = 2
    c.beginPath()
    for (let i = 0; i < 128; i++)
      c.lineTo(16 + i * 1.25, 88 + Math.sin((i * pi) / 64) ** 3 * 28 + 3 * Math.cos(i))
    c.stroke()
  })
  k.panel(-4.172, 2.567, -d + 0.006, 0.804, 0.737, plaque)
  // Short AV cart to the lecturer's right.
  for (const y of [0.134, 0.913]) box(-w + 0.496, y, -d + 0.933, 0.603, 0.062, 0.739, '#323039')
  for (const s of sides)
    for (const t of sides)
      box(-w + 0.496 + 0.254 * s, 0.456, -d + 0.933 + 0.325 * t, 0.038, 0.912, 0.038, '#24232a')
  box(-w + 0.496, 1.0525, -d + 0.933, 0.501, 0.217, 0.422, '#474341')
  solid(-w + 0.496, -d + 0.933, 0.61, 0.763, true, 0, 1.18)
}
