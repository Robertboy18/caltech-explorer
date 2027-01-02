import { painted } from '../../interiors/roomKit'
import { bench, table, chair } from '../../interiors/roomFurniture'
import { sides, cream, bronze, walnut, steel } from '../../interiors/roomDetails'

const pi = Math.PI

// The Alumni photograph establishes the proportions of the board, chalk
// rail, desk and shelf line. Leave the unseen side walls unadorned.
export function feynman(k) {
  const { d, box } = k
  const chalk = painted(1536, 512, (c, W, H) => {
    c.fillStyle = '#2d3231'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 4800; i++) {
      c.fillStyle = i % 2 ? '#e9efef09' : '#12141114'
      c.fillRect(k.random() * W, k.random() * H, k.random() * 123, k.random() * 12)
    }
    // The portrait shows sparse, partly erased groups of marks to the
    // right of the panel joint. Do not invent legible equations.
    for (const [x, y, n] of [
      [440, 100, 4],
      [595, 144, 7],
      [577, 188, 3],
      [562, 246, 4],
      [684, 263, 5],
      [768, 115, 7],
      [776, 151, 6],
      [773, 184, 4],
      [749, 266, 7],
      [739, 326, 6],
      [729, 381, 5],
    ]) {
      for (let j = 0; j < n; j++) {
        c.save()
        c.translate(x + j * 13, y + 7 * k.random())
        c.rotate(k.random() - 0.48)
        c.fillStyle = '#e3e5d882'
        c.fillRect(0, 0, 2, 10 + 11 * k.random())
        c.fillRect(-3, 3, 9, 1.5)
        c.rotate(k.random() * 1.8)
        c.fillRect(3, 1, 1.6, 14)
        c.restore()
      }
    }
    for (const y of [88, 135, 176, 215]) c.fillRect(716, y, 191, 1.2)
    c.fillRect(716, 88, 1.4, 127)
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
  table(k, 1.61, -0.43, 1.84, 0.978, 0.775, '#63432e')
  chair(k, 1.23, -1.37, -0.14, '#795c48')
  for (let i = 0; i < 3; i++) papers(2 - i * 0.49, 0.818, -0.65, 3 + 2 * i)
  papers(0.94, 0.818, -0.266, 4)
  papers(1.44, 0.818, -0.213, 2)
  return {
    spawn: { x: 0.064, z: 0.395, yaw: 0.075, pitch: -0.036 },
    exhibit: {
      x: 0.32,
      z: -2.56,
      radius: 1.85,
      title: 'Feynman at the blackboard',
      text: 'The 1974 office photograph shows the blackboard, chalk rail, piles of papers and a telephone. Listen to Feynman teach physics in Caltech’s original lecture recordings.',
      source: 'https://www.feynmanlectures.caltech.edu/recordings.html',
      action: 'Explore the lecture recordings',
    },
  }
}

// Athenaeum parlor photograph 100004353, looking toward the bedroom.
// Only the slice of the bedroom visible in the opening is represented.
export function einstein(k) {
  const { box, w, d, h } = k
  const oak = '#995c34',
    dark = '#532f21',
    leather = '#633825'
  function paneling(f, width, count) {
    f.box(0, h / 2, 0, width, h, 0.085, walnut, 'wood')
    for (let i = 0; i < count; i++) {
      const x = ((i - (count - 1) / 2) * width) / count
      for (const [y, size] of [
        [0.46, 0.66],
        [1.93, 2.04],
      ]) {
        f.box(x, y, 0.05, width / count - 0.06, size, 0.047, oak, 'wood')
        f.box(x, y, 0.079, width / count - 0.126, size - 0.081, 0.031, '#88502e', 'wood')
      }
    }
    for (const y of [0.09, 0.85, h - 0.08]) f.box(0, y, 0.1, width, 0.092, 0.085, walnut, 'wood')
  }
  for (const s of sides) paneling(k.fixture(s * (w - 0.04), 0, (-s * pi) / 2), 2 * d, 7)
  paneling(k.fixture(0, d - 0.043, pi), 2 * w, 5)
  paneling(k.fixture(-1.1, -d + 0.055, 0), 3.06, 3)
  paneling(k.fixture(2.085, -d + 0.055, 0), 1.09, 1)
  box(0.985, 2.672, -d + 0.056, 1.11, 0.9, 0.125, oak, 'wood')
  for (const s of sides) box(0.985 + s * 0.556, 1.14, -d + 0.16, 0.115, 2.28, 0.146, walnut, 'wood')
  box(0.985, 2.256, -d + 0.16, 1.24, 0.132, 0.146, walnut, 'wood')
  box(0.985, 1.1, -d - 0.02, 1.18, 2.23, 0.02, dark)
  for (let i = 0; i < 19; i++) {
    const x = 0.49 + i * 0.055
    k.drum(x, 1.42, -d + 0.012, 0.082, 1.31, 0.087, i % 2 ? '#703820' : '#934631')
    box(x, 2.052, -d + 0.064, 0.055, 0.254, 0.05, '#ecdbba')
  }
  box(0.985, 0.365, -d + 0.066, 1.06, 0.44, 0.116, '#e3dfd8')
  box(0.985, 0.63, -d + 0.072, 1.06, 0.151, 0.113, '#30666f')
  box(0.985, 0.78, -d + 0.077, 1.06, 0.163, 0.105, cream)
  for (const s of sides) k.rounded(0.985 + s * 0.241, 0.974, -d + 0.05, 0.467, 0.284, 0.107, cream)
  // Paneled entry and the brass plaque.
  box(0, 1.069, d - 0.183, 1.165, 2.138, 0.08, dark, 'wood')
  for (const s of sides)
    for (const y of [0.52, 1.578]) box(s * 0.263, y, d - 0.242, 0.469, 0.899, 0.055, walnut, 'wood')
  k.panel(
    0,
    1.531,
    d - 0.28,
    0.436,
    0.11,
    painted(512, 128, (c) => {
      c.fillStyle = '#d3a765'
      c.fillRect(0, 0, 512, 128)
      c.fillStyle = '#30241f'
      c.font = 'italic 71px Georgia'
      c.fillText('Einstein Suite', 36, 83)
    }),
    pi,
  )
  k.oval(-0.463, 1.03, d - 0.304, 0.086, 0.086, 0.106, bronze, 'metal')
  const couch = k.fixture(-1.966, 0.031, pi / 2)
  bench(k, -1.966, 0.031, 2.44, pi / 2, leather, 3)
  for (let i = -8; i <= 8; i++)
    for (let j = 0; j < 3; j++)
      couch.oval(i * 0.12 + (j % 2) * 0.06, 0.596 + 0.108 * j, -0.197, 0.039, 0.03, 0.027, dark)
  for (const s of sides) {
    couch.drum(s * 1.124, 0.733, 0, 0.216, 0.854, 0.216, leather, 'matte', 0, pi / 2)
    couch.rounded(s * 0.866, 0.729, -0.018, 0.414, 0.449, 0.18, '#dac69e', 'matte', 0, -0.17, -s * 0.24)
    for (let i = -3; i <= 3; i++)
      couch.box(
        s * 0.866 + i * 0.049,
        0.739 - s * i * 0.012,
        0.073,
        0.022,
        0.39,
        0.009,
        '#323b38',
        'matte',
        0,
        -0.17,
        -s * 0.24,
      )
  }
  // Framed artwork is kept at the scale and palette of the wall photograph.
  couch.box(0, 1.914, -0.414, 1.257, 1.435, 0.08, bronze, 'metal')
  couch.box(0, 1.914, -0.364, 1.145, 1.315, 0.047, dark)
  couch.box(0, 1.914, -0.331, 1.049, 1.219, 0.031, '#555744')
  // Keep the oval proportions and leave a walkable gap at the middle cushion.
  const coffeeX = -0.56, coffeeZ = 0.055
  const coffee = k.fixture(coffeeX, coffeeZ, 0)
  const width = 0.6, depth = 1.16
  for (const s of sides)
    for (const t of sides)
      coffee.box(
        s * 0.15,
        0.225,
        t * 0.335,
        0.047,
        0.45,
        0.047,
        dark,
        'wood',
        0,
        t * 0.115,
        -s * 0.086,
      )
  coffee.drum(0, 0.471, 0, width, 0.064, depth, '#824629', 'wood')
  coffee.drum(0, 0.148, 0, 0.406, 0.049, 0.866, walnut, 'wood')
  coffee.solid(0, 0, width, depth)
  coffee.drum(0, 0.586, 0, 0.147, 0.157, 0.147, '#646f50')
  for (let i = 0; i < 22; i++)
    coffee.oval(
      0.116 * Math.sin(i * 2.4),
      0.696 + k.random() * 0.105,
      0.11 * Math.cos(i * 2.4),
      0.105,
      0.1,
      0.103,
      i % 2 ? '#b32853' : '#db416b',
    )
  table(k, -1.124, -2.944, 1.397, 0.657, 0.775, dark)
  chair(k, -1.195, -2.22, pi, dark, true)
  box(-1.124, 0.669, -2.944, 1.293, 0.154, 0.58, walnut, 'wood')
  k.oval(-0.67, 1.023, -3.05, 0.157, 0.243, 0.157, '#374150')
  k.cone(-0.67, 1.267, -3.05, 0.353, 0.276, 0.353, '#ffe3ab', 'light')
  for (const s of sides) {
    k.drum(-1.32 + s * 0.124, 2.258, -d + 0.241, 0.036, 0.184, 0.036, '#fff0ba', 'light')
    box(-1.32 + s * 0.124, 2.085, -d + 0.24, 0.037, 0.205, 0.037, bronze, 'metal')
    for (const z of [-2.28, 1.98])
      k.drum(s * 1.16, h - 0.017, z, 0.136, 0.025, 0.136, '#fef6df', 'light')
  }
  box(-1.32, 1.524, -d + 0.191, 0.691, 0.553, 0.067, cream)
  box(-1.32, 1.524, -d + 0.229, 0.55, 0.39, 0.014, '#475253')
  chair(k, 1.922, -2.68, -pi / 2, '#8c5e44', true)
  return {
    customDoor: true,
    spawn: { x: 0.536, z: 2.864, yaw: -0.339, pitch: -0.148, portraitYaw: -0.47 },
    exhibit: {
      x: coffeeX,
      z: coffeeZ,
      radius: 1.48,
      title: 'Einstein and the violin',
      text: 'Einstein played violin and piano. For his fiftieth birthday in 1929, Paul Dessau wrote him a piece for violin and keyboard.',
      source: 'https://www.caltech.edu/about/news/einstein-beach-and-caltech-41017',
      action: 'Read about Caltech’s exhibition',
    },
    paint(c) {
      for (const s of [0, 1]) {
        c.save()
        c.rotate((s * pi) / 2)
        for (let i = -7; i <= 7; i++) {
          for (const [u, size, tint] of [
            [0, 0.145, '#815b5240'],
            [-0.073, 0.016, '#814939'],
            [0.069, 0.012, '#945f4b'],
            [0.29, 0.021, '#70635c88'],
            [0.32, 0.009, '#634c48'],
          ]) {
            c.fillStyle = tint
            c.fillRect(i * 0.584 + u, -4, size, 8)
          }
        }
        c.restore()
      }
    },
  }
}
