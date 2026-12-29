import { canopy, canopyCrop } from './suiteFinishes'
import { painted } from './roomKit'
import { armchair } from './bechtelChair'
import { bench, table, chair } from './roomFurniture'
import { sides, steel } from './roomDetails'

export const timber = '#edbc86'
export const plaster = '#eae6dc'
const frame = '#242524'
const pi = Math.PI

// Shared across a single visit. Use an impression of the tree canopy through
// the glass, not a guessed campus sight line or an image of a private room.
export function daylight(k, suites = false) {
  const broad = k.h > 3
  const sky = painted(broad || suites ? 768 : 384, 320, (c, w, h) => {
    if (suites) return canopy(c,w,h,k.random)
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#cbe5f8')
    g.addColorStop(0.65, '#fff6da')
    g.addColorStop(1, '#aba082')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    // Soft canopy in the bedroom windows, a courtyard impression through
    // the larger commons windows. Use a wider canvas to avoid stretched leaves.
    if (broad) {
      c.fillStyle = '#ddd2bf'
      c.fillRect(0, 0, w, 268)
      for (let j = 0; j < 3; j++) {
        c.fillStyle = '#b9ad9e'
        c.fillRect(0, 86 * j - 11, w, 3)
        for (let i = 0; i < 8; i++) {
          const x = i * 102 + 25, y = 2 + 86 * j
          c.fillStyle = '#9e9589'
          c.fillRect(x, y, 49, 57)
          c.fillStyle = '#6f7672'
          c.fillRect(x + 1, y, 47, 54)
          c.fillStyle = j === 2 ? '#929987' : '#b2c8c6'
          for (const offset of [4, 26]) c.fillRect(x + offset, y + 7, 19, 45)
          for (let l = 0; l < 4; l++) {
            c.fillStyle = '#817e77'
            c.fillRect(x - 1, y + 4 * l, 50, 2)
          }
        }
      }
      c.fillStyle = '#c6bdad'
      c.fillRect(0, 268, w, 52)
      c.fillStyle = '#a6ad7d'
      c.fillRect(0, 264, w, 19)
    }
    for (const u of [0.161, 0.64, 0.93]) {
      const x = u * w
      c.fillStyle = '#79684e'
      c.fillRect(x, 134, 7, broad ? 143 : 186)
      for (let i = 0; i < 510; i++) {
        const a = k.random() * 2 * pi, r = Math.sqrt(k.random())
        c.beginPath()
        c.arc(x + 105 * r * Math.sin(a), 116 + 107 * r * Math.cos(a), 1 + 10 * k.random(), 0, 2 * pi)
        c.fillStyle = ['#7f944d77', '#55683788', '#d8d88270', '#4d643377'][i % 4]
        c.fill()
      }
    }
    c.fillStyle = '#fff9eb24'
    c.fillRect(0, 0, w, h)
  })
  return (f, x, width, sill = 0.86, suite = false, paired = false) => {
    const bedroom = !broad && !suite
    const head = broad ? 2.44 : k.h - 0.06
    const height = head - sill, y = sill + height / 2
    const pane = f.panel(x, y, 0.048, width, height, sky)
    if (!broad) canopyCrop(pane, k.dayPanes.length, width, height)
    k.dayPanes.push(pane)
    f.box(x, y, 0.09, width, height, 0.018, '#b7ced9', 'glass')
    f.box(x, sill, 0.11, width + 0.14, 0.055, 0.22, '#c7bcae')
    const bays = Math.ceil(width / (suite ? 1.02 : 1.3))
    for (let i = 0; i <= bays; i++)
      f.box(x + width * (i / bays - 0.5), y, 0.094, paired && i === bays/2 ? .126 : .064, height, 0.096, steel, 'metal')
    if (bedroom) {
      // ZGF's furnished bedroom and the view through the lounge doors
      // show a shaded transom and a second meeting rail at eye level.
      for (const v of [sill, 1.75, 2.31, head])
        f.box(x, v, 0.112, width, 0.064, 0.084, steel, 'metal')
      for (let i = 1; i <= 3; i++)
        f.box(x, head - 0.1175 * i, 0.071, width, 0.027, 0.036, '#525459', 'metal')
      return
    }
    for (const v of [sill, suite ? 2.196 : 2.04, head])
      f.box(x, v, 0.098, width, 0.052, 0.089, steel, 'metal')
    if (suite) {
      // The four-light lounge in ZGF's photos has two pairs, each
      // with the smaller opening sash on its right.
      for (let i=0; i<4; i++)
        f.box(x, head-.119*(i+1), .071, width, .026, .036, '#525459', 'metal')
      const pane = width / bays
      for (const i of [paired ? 1 : 0, bays - 1]) {
        const u = x + pane * (i + 0.5 - bays/2)
        f.box(u, 1.746, .124, pane-.05, .084, .067, steel,'metal')
        f.box(u, 1.702, .161, .146, .025, .048, frame,'metal')
      }
      return
    }
    for (let i = 0; i < 3; i++)
      f.box(x, 2.46 - i * 0.048, 0.14, width + 0.1, 0.038, 0.05, '#d1c9b9')
  }
}

export function partition(f, x, z, width, depth, h) {
  f.solid(x, z, width, depth)
  f.box(x, h / 2, z, width, h, depth, plaster)
  f.box(x, 0.053, z, width + 0.014, 0.106, depth + 0.014, '#645e56')
}

export function strip(f, x, z, h, length = 1.18) {
  f.box(x, h - 0.045, z, length + 0.05, 0.09, 0.184, '#c4c0b7', 'metal')
  f.box(x, h - 0.094, z, length, 0.014, 0.146, '#fff6e3', 'light')
}

export function door(f, x, z, width) {
  f.box(x, 1.082, z, width, 2.164, 0.085, steel)
  f.box(x, 1.06, z + 0.05, width - 0.085, 2.12, 0.044, timber, 'wood')
  f.box(x + width / 2 - 0.135, 0.99, z + 0.09, 0.065, 0.23, 0.056, frame, 'metal')
  f.box(x + width / 2 - 0.198, 0.99, z + 0.13, 0.15, 0.03, 0.035, '#bec1bb', 'metal')
}

// The maple desk, cork back, two underbed chests, tall black rail and dark
// mattress are visible in the Facilities photo of a student bedroom.
export function bed(f) {
  f.solid(0, 0, 2.07, 0.96)
  f.rounded(0, 1.09, 0, 2.01, 0.205, 0.904, '#282c38', 'leather')
  for (const s of sides) {
    f.box(0, 0.924, 0.451 * s, 2, 0.147, 0.043, timber, 'wood')
    f.box(s * 0.42, 0.409, 0.012, 0.817, 0.818, 0.768, '#b77c44', 'wood')
    for (let i = 0; i < 3; i++) {
      const y = 0.17 + 0.256 * i
      f.box(s * 0.42, y, 0.411, 0.802, 0.247, 0.04, timber, 'wood')
      f.box(s * 0.42, y + 0.022, 0.432, 0.153, 0.052, 0.013, '#575150', 'metal')
    }
    for (const t of sides) f.box(s * 1.009, 0.525, t * 0.442, 0.06, 1.05, 0.062, frame, 'metal')
    for (const y of [0.12, 0.53, 0.91]) f.box(s * 1.009, y, 0, 0.055, 0.059, 0.9, frame, 'metal')
  }
}

export function desk(k, x, z, yaw) {
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0, 1.18, 0.62)
  // Facilities B13 shows a thin top and apron, with the cork inset
  // between a low lip and a deeper rail beneath the shelf.
  f.box(0, 0.745, 0, 1.18, 0.064, 0.61, timber, 'wood')
  f.box(0, 0.68, 0.269, 1.102, 0.066, 0.046, timber, 'wood')
  f.box(0, 0.806, -0.265, 1.106, 0.058, 0.057, timber, 'wood')
  f.box(0, 1.01, -0.273, 1.106, 0.35, 0.035, '#776252', 'upholstery')
  f.box(0, 1.238, -0.265, 1.106, 0.106, 0.057, timber, 'wood')
  f.box(0, 1.313, -0.194, 1.18, 0.044, 0.224, timber, 'wood')
  for (const s of sides) {
    for (const t of sides) f.box(0.569 * s, 0.357, t * 0.267, 0.036, 0.714, 0.033, frame, 'metal')
    f.box(0.569 * s, 0.024, 0, 0.036, 0.048, 0.565, frame, 'metal')
    f.box(0.569 * s, 1.03, -0.195, 0.032, 0.562, 0.223, timber, 'wood')
  }
  taskChair(f)
  k.seats.push({ x: x + 0.76 * Math.sin(yaw), y: 1.2, z: z + 0.76 * Math.cos(yaw), yaw: -yaw })
}

// Office chair facing the desk. Angled side panels and a raised rim give the
// mesh back its curve using the desk's existing box batches.
function taskChair(f) {
  f.solid(0, 0.76, 0.52, 0.46)
  f.rounded(0, 0.468, 0.76, 0.49, 0.09, 0.47, frame, 'upholstery')
  const lean = 0.137, wrap = 0.4
  f.box(0, 0.746, 0.969, 0.295, 0.44, 0.018, '#373737', 'upholstery', 0, lean)
  for (const s of sides) {
    f.box(0.181 * s, 0.746, 0.95, 0.1, 0.44, 0.018, '#373737', 'upholstery', wrap * s, lean)
    f.box(0.227 * s, 0.746, 0.93, 0.022, 0.468, 0.032, frame, 'metal', wrap * s, lean)
  }
  // Top and bottom rim, following the lean and the wrap.
  for (const t of sides) {
    const y = 0.746 + 0.22 * t
    f.box(0, y, 0.969 + 0.03 * t, 0.284, 0.024, 0.032, frame, 'metal', 0, lean)
    for (const s of sides)
      f.box(s * (0.181 + 0.012 * t), y, 0.95 + 0.028 * t, 0.12, 0.024, 0.032, frame, 'metal', wrap * s, lean)
  }
  f.drum(0, 0.26, 0.76, 0.066, 0.394, 0.066, frame, 'metal')
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * pi / 5, u = Math.sin(a), v = Math.cos(a)
    f.box(0.141 * u, 0.067, 0.76 + 0.141 * v, 0.041, 0.047, 0.297, frame, 'metal', a)
    // Casters reach the floor under the spoke tips.
    f.box(0.265 * u, 0.025, 0.76 + 0.265 * v, 0.036, 0.05, 0.058, '#151615', 'metal', a)
  }
}

export function wardrobe(f, x, z) {
  f.solid(x, z, 0.79, 0.61)
  f.box(x, 1.062, z, 0.79, 2.124, 0.604, '#a57349', 'wood')
  for (const s of sides) {
    f.box(x + 0.195 * s, 1.067, z - 0.32, 0.385, 2.077, 0.042, timber, 'wood')
    f.box(x + 0.049 * s, 1.072, z - 0.369, 0.023, 0.233, 0.051, steel, 'metal')
  }
}

export function lounge(k, x, z, side = 1) {
  // Keep a walkable aisle to both sides of the wider table.
  bench(k, x + side * 1.54, z, 2.32, -side * pi / 2, '#48627c', 3)
  coffeeTable(k, x, z + 0.23)
  for (const s of sides) armchair(k, x - side * 1.50, z + s * 0.948, 0.861, side * (pi / 2 + s * 0.31))
}

// Low walnut round on two splayed trestles, after the ZGF suite lounge photos.
// About a third of the 2.52 m bedroom spacing across.
export function coffeeTable(k, x, z) {
  const walnut = '#8a5d3d', dark = '#4a3426'
  k.solid(x, z, 0.82, 0.82, false)
  k.contact(x, z, 0.82, 0.82, 0.17)
  k.drum(x, 0.3925, z, 0.82, 0.045, 0.82, walnut, 'wood')
  for (const s of sides) {
    const u = x + s * 0.22
    k.box(u, 0.352, z, 0.052, 0.036, 0.48, dark, 'wood')
    k.box(u, 0.023, z, 0.052, 0.046, 0.56, dark, 'wood')
    for (const t of sides) k.box(u, 0.19, z + t * 0.19, 0.046, 0.31, 0.046, dark, 'wood', 0, -t * 0.24)
  }
  k.box(x, 0.17, z - 0.19, 0.44, 0.046, 0.042, dark, 'wood')
}

export function studyTable(k, x, z, rows) {
  table(k, x, z, rows * 0.72, 0.85, 0.75, '#f5d5a4')
  for (let i = 0; i < rows; i++)
    for (const s of sides) chair(k, x + (i - (rows - 1) / 2) * 0.72, z + s * 0.71, s < 0 ? 0 : pi, '#52636b')
}

export function pantry(f) {
  const charcoal = '#46494b'
  f.solid(0, 0.342, 1.8, 0.684)
  f.box(0, 0.451, 0.325, 1.8, 0.891, 0.65, '#343638')
  f.box(0, 0.91, 0.342, 1.84, 0.042, 0.687, '#dcd8ce')
  f.box(-0.519, 0.454, 0.67, 0.604, 0.858, 0.051, '#c1c3c5', 'metal')
  f.box(-0.467, 0.78, 0.704, 0.497, 0.032, 0.043, frame)
  f.box(0.475, 1.12, 0.334, 0.6, 0.379, 0.455, steel, 'metal')
  f.box(0.42, 1.128, 0.571, 0.425, 0.27, 0.022, '#171e23')
  f.box(0.718, 1.217, 0.571, 0.074, 0.044, 0.021, '#86b5bc', 'light')
  // Closed cupboard fronts beside the fridge.
  for (const x of [-0.013, 0.349, 0.711]) {
    f.box(x, 0.47, 0.66, 0.35, 0.82, 0.022, charcoal)
    f.box(x, 0.8, 0.686, 0.18, 0.022, 0.03, steel, 'metal')
  }
  openShelves(f)
}

// Two open levels on a charcoal back, with blond ply edges showing.
function openShelves(f) {
  const blond = '#e3c697'
  f.box(0, 1.481, 0.015, 1.8, 1.1, 0.03, '#35383a')
  for (const s of sides) f.box(0.884 * s, 1.737, 0.165, 0.032, 0.59, 0.27, blond, 'wood')
  for (const y of [1.54, 1.88]) {
    f.box(0, y, 0.159, 1.736, 0.032, 0.258, '#46494b')
    f.box(0, y, 0.297, 1.736, 0.036, 0.018, blond, 'wood')
  }
  // A few jars and stacked dishes, resting on the two shelves.
  for (const [x, y, w, h, color] of [
    [-0.64, 1.646, 0.11, 0.18, '#b9c5bd'],
    [-0.49, 1.621, 0.09, 0.13, '#c8a97c'],
    [0.38, 1.581, 0.21, 0.05, '#e9e5dc'],
    [0.62, 1.961, 0.1, 0.13, '#d8d4ca'],
  ]) f.drum(x, y, 0.16, w, h, w, color)
}
