import { painted } from './roomKit'
import { bench, table, chair, chandelier } from './roomFurniture'
import { stacks } from './historicRooms'
import { gardenWindow, planks, sides, cream, bronze, walnut, steel, circle } from './roomDetails'

const pi = Math.PI

// The Alumni photograph establishes the proportions of the board, chalk
// rail, desk and shelf line. The workings in chalk are illustrative.
export function feynman(k) {
  const { w, d, h, box } = k
  const chalk = painted(1536, 512, (c, W, H) => {
    c.fillStyle = '#2d3231'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = i % 2 ? '#e9efef09' : '#12141114'
      c.fillRect(k.random() * W, k.random() * H, k.random() * 123, k.random() * 12)
    }
    const notes = [
      [
        'K(b,a) = ∑ φ[x(t)]',
        'φ = A exp(i S / ℏ)',
        'S = ∫ L (ẋ, x, t) dt',
        '     t₁ < t < t₂',
        'L = ½ m ẋ² − V(x)',
        '∂S / ∂x = p',
      ],
      ['e⁻                       e⁻', 'p′ − p = q', '', '', 'q² = q₀² − |q|²', 'p² = m²    (c = 1)'],
      [
        'H ψ = iℏ ∂ψ / ∂t',
        'U(t) = exp(−iHt / ℏ)',
        '⟨ b | U | a ⟩',
        '  = ∑ ⟨ b | U₂ | n ⟩',
        '          × ⟨ n | U₁ | a ⟩',
        'U⁺ U = 1',
      ],
      [
        '∇ · E = ρ / ε₀',
        '∇ × E = −∂B / ∂t',
        '∇ · B = 0',
        '∇ × B = μ₀ J +',
        '           1/c² ∂E / ∂t',
        'c² = 1/(μ₀ ε₀)',
      ],
    ]
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 6; j++) {
        c.save()
        c.translate(38 + i * 383, 65 + j * 73 + k.random() * 14)
        c.rotate((k.random() - 0.5) * 0.078)
        c.font = '34px "Segoe Print", "Comic Sans MS", cursive'
        let u = 0
        for (const ch of notes[i][j]) {
          c.fillStyle = k.random() > 0.5 ? '#e4e7d9cb' : '#ebeee4ed'
          c.fillText(ch, u, 3 * k.random(), 19)
          u += ch === ' ' ? 10 : 17
        }
        c.restore()
      }
    for (let i = 0; i < 180; i++) {
      const a = i / 180
      for (const s of sides)
        circle(c, 566 + s * (70 + Math.abs(a - 0.5) * 112), 162 + a * 154, 1.8, '#eceddcd9')
      circle(c, 496 + a * 140, 239 + 8 * Math.sin(a * 14 * pi), 1.9, '#f1dd98df')
    }
  })
  box(0, 1.975, -d + 0.079, 5.23, 1.804, 0.13, walnut, 'wood')
  k.panel(0, 1.98, -d + 0.15, 5.12, 1.706, chalk)
  for (const y of [1.083, 2.88]) box(0, y, -d + 0.174, 5.32, 0.043, 0.21, '#bdad8e', 'metal')
  box(-0.94, 1.131, -d + 0.2, 0.19, 0.065, 0.068, steel)
  for (let i = 0; i < 5; i++) box(0.21 * i, 1.116, -d + 0.215, 0.067, 0.026, 0.019, cream)
  // A seam between panels and a second work shelf under the paper ledge.
  box(-1.26, 1.975, -d + 0.158, 0.022, 1.69, 0.009, '#282b29')
  box(0, 0.91, -d + 0.196, 5.25, 0.042, 0.37, walnut, 'wood')
  for (const x of [-1.45, 0.92]) {
    box(x, 0.52, -d + 0.27, 2.31, 0.072, 0.54, '#442a21', 'wood')
    for (const side of sides) box(x + side * 1.08, 0.258, -d + 0.27, 0.052, 0.52, 0.513, walnut, 'wood')
    box(x, 0.14, -d + 0.27, 2.24, 0.045, 0.513, walnut, 'wood')
    papers(x - 0.44, 0.164, -d + 0.34, 6)
    papers(x - 0.12, 0.164, -d + 0.34, 3)
    k.solid(x, -d + 0.27, 2.31, 0.54)
  }
  for (const [x, n] of [
    [-2.2, 2],
    [-1.43, 4],
    [-0.87, 1],
    [0.86, 2],
    [1.45, 6],
    [1.79, 4],
  ])
    papers(x, 0.558, -d + 0.33, n)
  stacks(k, 6)(-w + 0.252, -0.16, pi / 2, 4)
  gardenWindow(k, w - 0.1, -0.25, -pi / 2, 3.91, 0.98, 2.68, 4, walnut)
  for (let j = 0; j < 10; j++) box(w - 0.19, 2.7 - j * 0.053, -0.25, 0.11, 0.036, 4.04, '#d8cebf')
  function papers(x, y, z, n) {
    for (let i = 0; i < n; i++)
      box(
        x + k.random() * 0.031,
        y + 0.015 + i * 0.026,
        z,
        0.294,
        0.026,
        0.235,
        i % 6 ? cream : '#ba8647',
        'matte',
        0.32 * k.random() - 0.15,
      )
  }
  for (const x of [-2.08, -1.72, -0.81, -0.45, 0.02, 0.37, 1.31, 1.68, 2.04])
    papers(x, 0.935, -d + 0.23, 1 + Math.floor(k.random() * 3))
  // Telephone, with raised handset and finger holes.
  const z = -d + 0.375
  k.rounded(0.334, 0.641, z, 0.31, 0.165, 0.27, '#171921')
  k.rounded(0.334, 0.795, z - 0.062, 0.359, 0.059, 0.074, '#151518')
  for (const s of sides) k.drum(0.334 + s * 0.132, 0.765, z - 0.066, 0.105, 0.112, 0.105, steel)
  k.drum(0.334, 0.729, z + 0.044, 0.152, 0.023, 0.152, cream)
  for (let i = 0; i < 10; i++)
    k.drum(
      0.334 + 0.053 * Math.sin(0.57 * i),
      0.742,
      z + 0.044 + 0.053 * Math.cos(0.57 * i),
      0.023,
      0.009,
      0.023,
      steel,
    )
  for (let j = 0; j < 30; j++) {
    const t = j / 29
    k.drum(
      0.526 + 0.013 * Math.sin(45 * t),
      0.594 - 0.479 * t,
      z + 0.148 + 0.018 * Math.cos(45 * t),
      0.011,
      0.023,
      0.012,
      '#201f1f',
    )
  }
  table(k, -1.42, -0.43, 1.84, 0.978, 0.775, '#915635')
  box(-2.032, 0.384, -0.456, 0.508, 0.77, 0.82, walnut, 'wood')
  for (let i = 0; i < 3; i++) box(-2.032, 0.19 + 0.21 * i, -0.023, 0.158, 0.035, 0.034, bronze)
  chair(k, -1.16, -1.37, 0.2, '#603a28')
  for (let i = 0; i < 3; i++) papers(-2 + i * 0.49, 0.818, -0.65, 3 + 4 * i)
  papers(-0.79, 0.818, -0.266, 4)
  papers(-1.44, 0.818, -0.213, 2)
  box(-1.3, 0.884, -0.191, 0.16, 0.013, 0.013, '#232323', 'matte', 0.37)
  chair(k, 1.42, 0.87, -1.88, '#855139', true)
  for (const x of sides) box(x, h - 0.06, 0, 0.38, 0.078, 2.21, cream, 'light')
  return {
    spawn: { x: 0.478, z: 1.16, yaw: -0.186, pitch: -0.08 },
    exhibit: {
      x: 0.32,
      z: -2.56,
      radius: 1.85,
      title: 'Feynman at the blackboard',
      text: 'The wavy line on this board represents a photon exchanged between two electrons. The diagram is an illustration. You can hear Feynman himself teach physics in Caltech’s collection of original lecture recordings.',
      source: 'https://www.feynmanlectures.caltech.edu/recordings.html',
      action: 'Explore the lecture recordings',
    },
  }
}

// Present-day restored parlor, not a claim about the suite's 1931 contents.
export function einstein(k) {
  const { box, w, d, h } = k
  for (const s of sides) {
    const f = k.fixture(s * (w - 0.078), 0, (-s * pi) / 2)
    f.box(0, h / 2, 0, d * 2, h, 0.126, walnut, 'wood')
    for (let j = -4; j <= 4; j++) {
      const x = j * 1.094
      for (const y of [0.57, 2.19]) {
        const size = y < 1 ? 0.798 : 2.06
        f.box(x, y, 0.062, 0.935, size, 0.073, '#865236', 'wood')
        f.box(x, y, 0.093, 0.813, size - 0.129, 0.035, '#744329', 'wood')
      }
    }
    for (const y of [0.13, 1.056, h - 0.12]) f.box(0, y, 0.122, d * 2, 0.11, 0.17, walnut, 'wood')
    box(2.97 * s, 1.73, -d + 0.11, 1.54, 3.46, 0.23, walnut, 'wood')
  }
  gardenWindow(k, 0, -d + 0.05, 0, 4.47, 0.08, 3.13, 8, walnut, 5)
  for (const s of sides) {
    for (let j = 0; j < 12; j++)
      k.drum(s * (2.16 + j * 0.085), 1.59, -d + 0.323, 0.129, 3.17, 0.169, j % 2 ? '#bea173' : '#dfcda5')
    const x = s * 2.76
    table(k, x, -2.76, 0.796, 0.796, 0.693, walnut, true)
    k.drum(x, 0.822, -2.76, 0.099, 0.26, 0.099, bronze, 'metal')
    k.oval(x, 1, -2.76, 0.271, 0.35, 0.271, '#719398')
    k.cone(x, 1.318, -2.76, 0.49, 0.383, 0.49, '#ffe3ab', 'light')
    bench(k, s * 2.92, -0.68, 2.44, (-s * pi) / 2, '#e9d9bb', 3)
    for (const a of sides)
      k.rounded(
        x,
        0.689,
        -0.68 + a * 0.81,
        0.21,
        0.465,
        0.447,
        a === s ? '#b37d51' : '#506763',
        'matte',
        0.19,
        0.085,
        -s * 0.17,
      )
  }
  table(k, -1.43, -0.75, 1.34, 1.59, 0.492, walnut)
  // A nod to Einstein's violin playing.
  k.rounded(-1.45, 0.565, -0.61, 0.41, 0.076, 0.984, '#412d2a')
  for (const s of sides)
    k.oval(-1.45, 0.64, -0.48 + 0.13 * s, 0.238 + s * 0.025, 0.081, 0.259, '#ad562c')
  k.box(-1.45, 0.664, -0.778, 0.055, 0.038, 0.472, '#372722')
  for (let j = 0; j < 4; j++) box(-1.466 + j * 0.011, 0.686, -0.638, 0.003, 0.003, 0.656, cream)
  box(-1.281, 0.62, -0.615, 0.012, 0.012, 0.76, bronze)
  table(k, 2.96, 2.64, 0.932, 2.21, 0.797, walnut)
  chair(k, 2.02, 2.64, pi / 2, '#81432c', true)
  box(2.94, 0.845, 2.64, 0.36, 0.018, 0.43, cream)
  box(2.95, 0.861, 2.711, 0.029, 0.029, 0.226, steel, 'matte', 0.37)
  stacks(k, 6, true)(-w + 0.45, 2.52, pi / 2, 3)
  chandelier(k, 0, 0, h, 2.69, 0.566)
  return {
    spawn: { x: -0.39, z: 3.47, yaw: 0.086, pitch: -0.104, portraitYaw: -0.216 },
    exhibit: {
      x: -1.45,
      z: -0.61,
      radius: 1.78,
      title: 'Einstein and the violin',
      text: 'Einstein played violin and piano. For his fiftieth birthday in 1929, Paul Dessau wrote him a piece for violin and keyboard. The instrument on the table recalls that story. Its placement here is imagined.',
      source: 'https://www.caltech.edu/about/news/einstein-beach-and-caltech-41017',
      action: 'Read about Caltech’s exhibition',
    },
    paint(c) {
      planks(k, c)
      for (const [i, color] of ['#622e2b', '#d5b179', '#703830', '#ddd0ae', '#903e33'].entries()) {
        c.fillStyle = color
        c.fillRect(-2.41 + 0.09 * i, -2.84 + 0.09 * i, 4.82 - 0.18 * i, 4.84 - 0.18 * i)
      }
      for (let j = -4; j <= 4; j++)
        for (let i = -4; i <= 4; i++) {
          c.save()
          c.translate(0.436 * i, 0.436 * j - 0.44)
          c.rotate(pi / 4)
          c.fillStyle = '#d69e66'
          c.fillRect(-0.118, -0.118, 0.236, 0.236)
          c.fillStyle = (i + j) % 2 ? '#803b2d' : '#445458'
          c.fillRect(-0.09, -0.09, 0.18, 0.18)
          c.restore()
        }
    },
  }
}
