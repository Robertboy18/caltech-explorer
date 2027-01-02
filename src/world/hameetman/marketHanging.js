import { painted } from '../../interiors/roomKit'

export function marketHanging(box, panel, random) {
  // D22 at 234–235 s. Project the stepped gallery boards and the artwork
  // from the same pixel coordinates. All prints and textile patterns are
  // illustrative. Use a single transparent atlas over merged relief.
  const w = 7.438,
    h = 2.179,
    y = 1.858,
    z = -9.895
  for (const [left, width, top, bottom] of [
    [9, 755, 13, 550],
    [779, 538, 37, 505],
    [1331, 308, 11, 421],
    [1652, 391, 42, 465],
  ]) {
    const mid = z + w * ((left + width / 2) / 2048 - 0.5)
    const low = y + h * (0.5 - bottom / 600)
    const rise = (h * (bottom - top)) / 600,
      span = (w * width) / 2048
    // A narrow umbra and a softer band of bounced light at the edge.
    box(5.814, low - .018, mid - .008, .019, .043, span, '#ababa6')
    box(5.816, low - .056, mid - .013, .019, .033, span - .014, '#c3c0b9')
    box(5.788, low + rise / 2, mid, 0.076, rise, span, '#fffdf7')
    box(5.787, low + rise / 2, mid - span / 2, 0.072, rise, 0.009, '#b68257')
  }
  const art = painted(2048, 600, (c) => {
    const frames = [
      [35, 135, 166, 150],
      [56, 321, 137, 174],
      [227, 72, 183, 379],
      [436, 137, 141, 155],
      [448, 332, 179, 169],
      [604, 155, 130, 131],
      [652, 315, 106, 117],
      [1678, 93, 77, 435],
      [797, 96, 171, 172],
      [803, 314, 133, 152],
      [1003, 74, 119, 186],
      [1777, 83, 242, 212],
      [1169, 85, 118, 179],
      [1140, 318, 123, 196],
      [1356, 43, 258, 335],
      [1778, 330, 84, 89],
      [1899, 331, 89, 89],
    ]
    function circle(x, y, r, color) {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, y, r, 0, Math.PI * 2)
      c.fill()
    }
    for (const [i, [x, y, w, h]] of frames.entries()) {
      if (i === 7) {
        textile(c, x, y, w, h)
        continue
      }
      if (i === 16) {
        const cx = x + w / 2,
          cy = y + h / 2
        c.save()
        c.translate(cx, cy)
        c.rotate(Math.PI / 4)
        c.translate(-cx, -cy)
      }
      // Room panels use alpha testing. Bake the shade in the board colour.
      c.fillStyle = '#a9a097'
      c.fillRect(x - 3, y + 8, w + 3, h + 1)
      c.fillStyle = '#2c2721'
      c.fillRect(x, y, w, h)
      c.fillStyle = '#eee8d9'
      c.fillRect(x + 4, y + 4, w - 8, h - 8)
      const left = x + 10,
        top = y + 10,
        a = w - 20,
        b = h - 20
      if ([6, 8, 11, 14].includes(i)) {
        c.fillStyle = i === 11 ? '#213c44' : i === 6 ? '#60bdc3' : i === 14 ? '#57bfce' : '#253735'
        c.fillRect(left, top, a, b)
        if (i === 14) bouquet(c, left, top, a, b)
        const pigments =
          i === 11 || i === 8
            ? ['#e59419', '#f5c02c', '#fdea74', '#ffa400']
            : i === 14
              ? ['#bd0831', '#ef2066', '#f8544f', '#faa519']
              : ['#b92351', '#ea346d', '#f58267', '#f04c3c']
        const span = Math.min(a, b)
        const clusters = b > 1.4 * a ? 3 : 2
        for (let j = 0; j < clusters; j++) {
          const cx = left + a * (i === 14 ? 0.32 + 0.36 * (1 - j) : 0.39 + 0.23 * ((i + j) % 2))
          const cy = top + b * (0.34 + (0.32 * j) / (clusters - 1))
          const size = span * (i === 14 ? (j ? 0.305 : 0.21) : j ? 0.23 : 0.33)
          for (let k = 0; k < 17; k++) {
            const angle = k * 2.4 + i
            c.fillStyle = pigments[(k + i) % 4] + 'e6'
            c.beginPath()
            c.ellipse(
              cx + Math.cos(angle) * size * 0.46,
              cy + Math.sin(angle) * size * 0.46,
              size * 0.54,
              size * (0.12 + 0.036 * (k % 4)),
              angle,
              0,
              2 * Math.PI,
            )
            c.fill()
          }
          circle(cx, cy, size * 0.18, '#793c24')
        }
      } else if (i % 3 === 1) {
        // San Gabriel ridges.
        c.fillStyle =
          ['#b3d2d5', '#e1b986', '#b88079', '#8fbbaf', '#f0caac'][Math.floor(i / 3)] || '#93b6d8'
        c.fillRect(left, top, a, b)
        circle(left + a * (i % 2 ? 0.32 : 0.71), top + b * 0.244, Math.min(a, b) * 0.139, '#fff2cf')
        for (let j = 0; j < 5; j++) {
          c.fillStyle = ['#909297', '#737f88', '#526778', '#35545d', '#283735'][j]
          c.beginPath()
          c.moveTo(left, top + b)
          for (let q = 0; q <= 24; q++) {
            const k = q / 24
            c.lineTo(
              left + a * k,
              top +
                b *
                  (0.432 +
                    0.102 * j +
                    0.071 * Math.cos(k * (7 + (i % 3)) + j * 4 + i) +
                    0.047 * random()),
            )
          }
          c.lineTo(left + a, top + b)
          c.fill()
        }
      } else if (i % 3 === 2) {
        c.fillStyle = '#20304a'
        c.fillRect(left, top, a, b)
        for (let j = 0; j < 97; j++) {
          const cx = 0.05 + 0.9 * random()
          circle(
            left + cx * a,
            top + b * (0.045 + 0.91 * random()),
            0.51 + random() * 1.11,
            '#e0eaf1',
          )
        }
        circle(left + 0.48 * a, top + 0.52 * b, Math.min(a, b) * 0.31, '#f1d4b6')
        if (i === 2) {
          c.beginPath()
          c.strokeStyle = '#dc976c'
          c.lineWidth = 5
          c.ellipse(left + 0.48 * a, top + 0.52 * b, a * 0.46, b * 0.051, -0.55, 0, Math.PI)
          c.stroke()
        } else circle(left + 0.594 * a, top + 0.46 * b, Math.min(a, b) * 0.29, '#20304a')
      } else {
        const colors = ['#ae4939', '#f2be62', '#384a55', '#87b2bb', '#785131', '#5c775d', '#e6833f']
        for (let k = 0; k < 23; k++) {
          c.fillStyle = colors[(i + k * 2) % 7] + 'bf'
          c.fillRect(
            left + random() * a * 0.64,
            top + random() * b * 0.54,
            (0.14 + random() * 0.22) * a,
            (0.065 + random() * 0.37) * b,
          )
        }
      }
      if (i === 16) c.restore()
      // The tall piece hangs just below its board. Its card sits to the left.
      const card = i === 13 ? x - 48 : x + w - 39
      const below = i === 13 ? y + h - 46 : y + h + (i === 16 ? 25 : 7)
      c.fillStyle = '#f6efe6'
      c.fillRect(card, below, 38, 18)
      c.fillStyle = '#75695b'
      for (let j = 0; j < 3; j++) c.fillRect(card + 4, below + 4 + j * 4, j === 2 ? 14 : 27, 2)
    }
  })
  panel(5.741, y, z, w, h, art, -Math.PI / 2)
}

function textile(c, x, y, w, h) {
  const hues = [
    '#3b1d32',
    '#66213f',
    '#8f144b',
    '#bb1260',
    '#dd273e',
    '#ec5e23',
    '#efd132',
    '#b8d843',
    '#6ab33b',
    '#269965',
    '#3185a9',
    '#4d4598',
    '#633a82',
    '#472e62',
    '#2b2137',
  ]
  c.fillStyle = '#999290'
  c.fillRect(x - 7, y + 7, w + 3, h + 19)
  hues.forEach((color, i) => {
    c.fillStyle = color
    c.fillRect(x, y + (h * i) / hues.length, w, h / hues.length + 0.5)
  })
  for (let i = 0; i < w; i += 3) {
    c.fillStyle = i % 12 === 0 ? '#f2e6dd37' : '#21183438'
    c.fillRect(x + i, y, 1, h)
    c.fillStyle = '#2b2137'
    c.fillRect(x + i, y + h - 1, 2, 12 + 2 * Math.sin(i * 0.45))
  }
  c.fillStyle = '#22183427'
  for (let i = 4; i < h; i += 7) c.fillRect(x, y + i, w, 1)
  c.fillRect(x + w * 0.72, y, 7, h)
  c.fillStyle = '#b27c4b'
  c.fillRect(x - 6, y - 8, w + 12, 13)
}

function bouquet(c, x, y, w, h) {
  for (let j = 0; j < 22; j++) {
    c.fillStyle = ['#324e23', '#859123', '#094636', '#faca06', '#af1e6b', '#f98212'][j % 6] + 'de'
    const a = j * 2.4
    c.beginPath()
    c.ellipse(
      x + w * (0.51 + 0.32 * Math.sin(a)),
      y + h * (0.54 + 0.33 * Math.cos(3 * a)),
      w * 0.15,
      w * (0.04 + 0.019 * (j % 3)),
      a * 0.9,
      0,
      Math.PI * 2,
    )
    c.fill()
  }
}
