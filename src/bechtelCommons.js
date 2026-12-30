import { bench, chair, table } from './roomFurniture'
import { sides, steel } from './roomDetails'
import { partition, strip, studyTable, timber } from './bechtelFixtures'

const pi = Math.PI
const birch = '#fff8e8'
const orange = '#bd5032'
const midnight = '#293138'
const pale = '#e6dfd2'

// Bruce Damonte's photographs of the communal lounge and ground-floor
// kitchen show nearly full-height louvered glazing and bare concrete.
function glazedBay(k, window, x, z, width) {
  const f = k.fixture(x, z, 0)
  window(f, 0, width, 0.112)
  for (let i = 0; i < 17; i++)
    f.box(0, 0.236 + i * 0.16, 0.067, width, 0.014, 0.032, '#6c6a61', 'metal')
  f.box(0, 2.976, 0.085, width + 0.155, 0.132, 0.165, steel)
}

function pendant(k, x, z) {
  k.drum(x, 3.023, z, .124, .042, .124, midnight, 'metal')
  k.drum(x, 2.56, z, 0.014, 1.028, 0.014, midnight, 'metal')
  k.drum(x, 2.111, z, 0.086, 0.102, 0.086, midnight, 'metal')
  k.cone(x, 2.015, z, 0.344, 0.149, 0.344, midnight, 'metal')
  k.drum(x, 1.937, z, 0.318, 0.016, 0.318, '#fff4d5', 'light')
}

// The dark tile continues into the open shelf above the cupboards in the
// ZGF kitchen views. Keep the strips in the existing wall material batches.
function chevron(f) {
  for (let i = 0; i < 22; i++) {
    const x = -1.263 + .156 * i, angle = i % 2 ? -.69 : .69
    for (let j = 0; j < 5; j++)
      f.box(x, 1.018 + j * .099, .08, .202, .01, .008, '#3a3b3f', 'matte', 0, 0, angle)
    if (i < 18) for (let j = 0; j < 4; j++)
      f.box(x, 2.283 + j * .083, .08, .202, .009, .008, '#3e4041', 'metal', 0, 0, angle)
  }
}

// Keep the returns within the existing run, including the open ends.
function niche(f) {
  const maple = '#f9dfb1'
  f.box(.37, 2.397, .056, 3.445, .448, .046, '#575659', 'metal')
  f.box(.37, 2.185, .215, 3.447, .034, .401, maple, 'wood')
  f.box(0, 2.755, .301, 4.317, .27, .58, maple, 'wood')
  f.box(0, 2.965, .294, 4.316, .15, .564, midnight)
  for (const s of sides) {
    f.box(-1.753 + s * .194, 2.33, .342, .38, .567, .674, '#e6e8e2')
    f.box(-1.753 + s * .024, 2.21, .692, .044, .089, .034, steel)
    f.drum(.038 + s * .92, 2.615, .333, .081, .012, .081, '#ffefc4', 'light')
  }
  for (const x of [1.478, 2.11])
    f.box(x, 2.404, .213, .037, .434, .4, maple, 'wood')
  for (let i = 0; i < 4; i++)
    f.drum(1.79, 2.218 + i * .032, .233, .242, .032, .242, '#f4f2e7')
  f.drum(-.735, 2.267, .244, .143, .132, .143, '#73694e')
  for (const s of sides)
    f.oval(-.735 + .024 * s, 2.369, .24, .069, .165, .044, '#77853f', 'matte', 0, 0, s * .51)
}

function kitchen(f, ground = false) {
  f.solid(0, 0.342, 4.32, 0.684)
  f.box(0, 1.51, 0.019, 4.326, 3.02, 0.038, timber, 'wood')
  f.box(0, 1.191, 0.056, 4.21, 0.68, 0.046, '#514d48')
  if (ground) {
    chevron(f)
    niche(f)
  }
  f.box(0, 0.429, 0.314, 4.248, 0.856, 0.589, ground ? '#cbc5b9' : '#5c5146')
  f.box(0, 0.897, 0.338, 4.262, 0.082, 0.659, pale)
  f.box(-1.753, 1.021, 0.392, 0.781, 2.038, 0.684, '#e6e8e2', 'metal')
  f.box(-1.753, 1.513, 0.738, 0.781, 0.024, 0.014, steel)
  for (const [y, h] of [[1.184, 0.408], [1.725, 0.279]])
    f.box(-1.492, y, 0.759, 0.032, h, 0.054, '#928882', 'metal')
  for (let i = 0; i < 6; i++) {
    const x = -1.061 + i * 0.576
    const door = i === 2 ? steel : ground ? pale : timber
    f.box(x, 0.476, 0.624, 0.565, 0.752, 0.04, door, ground && i !== 2 ? 'matte' : 'wood')
    f.box(x, 0.783, 0.663, 0.245, 0.023, 0.045, steel, 'metal')
    const upper = ground ? (i < 2 ? '#fffaf3' : '#fae3b7') : (i % 3 ? '#f7f5ed' : timber)
    f.box(x, 1.83, 0.197, 0.566, 0.679, 0.361, upper, 'wood')
    f.box(x + (i % 2 ? -.252 : .252), 1.663, .392, .045, .084, .034, steel)
    if (i % 2 === 0) f.box(x, 1.483, 0.289, 0.508, 0.018, 0.038, '#fff1d0', 'light')
  }
  f.box(0.098, 0.451, 0.657, 0.469, 0.393, 0.031, '#22292c', 'glass')
  f.box(0.098, 0.941, 0.359, 0.64, 0.012, 0.536, midnight, 'metal')
  for (const s of sides) for (const t of sides)
    f.drum(0.098 + s * 0.143, 0.956, 0.359 + t * 0.128, 0.18, 0.018, 0.18, '#52565b', 'metal')
  f.box(1.354, 0.941, 0.382, 0.772, 0.012, 0.404, '#898e8e', 'metal')
  f.box(1.354, 0.952, 0.382, 0.715, 0.012, 0.377, '#535b60', 'metal')
  f.drum(1.354, 1.092, 0.132, 0.045, 0.319, 0.045, '#c0bbb4', 'metal')
  f.box(1.354, 1.239, 0.201, 0.045, 0.042, 0.172, '#c0bbb4', 'metal')
}

// Rectangular steel basin let into the island, with an arched tap on the
// wall side that reaches back over the bowl.
function islandSink(k, x, z, w, d) {
  const top = 1.0815, wall = 0.012, depth = 0.19
  const floor = top - depth
  k.box(x, floor - 0.007, z, w, 0.014, d, '#656d73', 'metal')
  k.drum(x, floor + 0.002, z, 0.082, 0.004, 0.082, '#384047')
  for (const s of sides) {
    k.box(x + s * (w - wall) / 2, top - depth / 2, z, wall, depth, d, '#90989d', 'metal')
    k.box(x, top - depth / 2, z + s * (d - wall) / 2, w - wall * 2, depth, wall, '#a7adae', 'metal')
  }
  const base = x + 0.275, radius = 0.09, spring = 1.3, chrome = '#afb5b6'
  k.drum(base, top + 0.005, z, 0.053, 0.01, 0.053, chrome, 'metal')
  k.drum(base, (top + spring) / 2, z, 0.027, spring - top, 0.027, chrome, 'metal')
  const sweep = pi / 6, r = radius * Math.cos(sweep / 2)
  const segment = 2 * radius * Math.sin(sweep / 2) + 0.006
  for (let i = 0; i < 6; i++) {
    const angle = (i + 0.5) * sweep
    k.drum(base - radius + r * Math.cos(angle), spring + r * Math.sin(angle), z,
      0.023, segment, 0.023, chrome, 'metal', 0, 0, angle)
  }
  k.box(base, top + 0.062, z - 0.04, 0.018, 0.011, 0.068, chrome, 'metal')
  k.drum(base - radius * 2, spring - 0.025, z, 0.026, 0.055, 0.026, chrome, 'metal')
}

// Pale waterfall island. The top is laid in four pieces around the sink.
function island(k) {
  const x = 4.744, z = -1.554, width = 0.91, length = 3.864
  const hole = { x: 4.84, z: -1.48, w: 0.42, d: 0.7 }
  k.solid(x, z, width, length)
  for (const s of sides) {
    const end = z + s * length / 2
    const edge = hole.z + s * hole.d / 2
    k.box(x, 1.03, (end + edge) / 2, width, 0.103, Math.abs(end - edge), pale)
    const side = x + s * width / 2
    const lip = hole.x + s * hole.w / 2
    k.box((side + lip) / 2, 1.03, hole.z, Math.abs(side - lip), 0.103, hole.d, pale)
    k.box(x, 0.48925, z + s * 1.89, width, 0.9785, 0.084, pale)
  }
  // Recess the base under the top on the stool side. Leave the knee
  // space open and box the basin in behind the pale front.
  k.box(4.584, 0.53525, z, 0.034, 0.8865, 3.696, pale)
  k.box(5.14, 0.53525, z, 0.034, 0.8865, 3.696, pale)
  k.box(4.862, 0.083, z, 0.59, 0.018, 3.696, pale)
  k.box(4.862, 0.037, z, 0.474, 0.074, 3.696, '#60534d')
  islandSink(k, hole.x, hole.z, hole.w, hole.d)
}

const bayWall = 2.541, bayThickness = 0.118

function laundry(k, x, eastDepth = 1.95) {
  const f = k.fixture(x, k.d, pi)
  partition(f, 0, 0.975, 0.118, 1.95, k.h)
  for (const s of sides) {
    // The east return faces the study chairs when the fixture is rotated.
    const depth = s < 0 ? eastDepth : 1.95
    partition(f, bayWall * s, depth / 2, bayThickness, depth, k.h)
    f.solid(s * 1.294, 0.429, 2.371, 0.856)
    for (let i = 0; i < 3; i++) {
      const u = s * (0.495 + 0.793 * i)
      f.box(u, 0.515, 0.435, 0.779, 1.031, 0.807, '#d9d8d5', 'metal')
      f.box(u, 0.894, 0.848, 0.711, 0.148, 0.033, '#4b5054')
      f.box(u, 0.894, 0.873, 0.178, 0.067, 0.019, '#6795a7', 'light')
      f.drum(u, 0.478, 0.859, 0.548, 0.068, 0.548, steel, 'metal', 0, pi / 2)
      f.drum(u, 0.478, 0.909, 0.443, 0.047, 0.443, '#172334', 'metal', 0, pi / 2)
    }
    f.box(1.274 * s, 1.086, 0.453, 2.362, 0.084, 0.904, timber, 'wood')
    strip(f, 1.274 * s, 1.388, k.h)
  }
}

function tv(k, x, z, yaw, consoleDock) {
  const f = k.fixture(x, z, yaw)
  f.solid(0, 0.221, 2.46, 0.442)
  f.box(0, 0.324, 0.226, 2.463, 0.647, 0.431, timber, 'wood')
  f.box(0, 1.338, 0.043, 1.715, 0.982, 0.08, '#121616')
  f.box(0, 1.34, 0.092, 1.65, 0.917, 0.025, '#2b363d', 'metal')
  for (let i = 0; i < 5; i++)
    f.box(-0.882 + i * 0.017, 0.67 + i * 0.049, 0.224, 0.32, 0.047, 0.236,
      ['#e0d6bf', '#b04335', '#684331', '#395351', '#395f86'][i])
  if (consoleDock) {
    f.box(0.633, 0.721, 0.263, 0.179, 0.146, 0.062, midnight)
    for (const s of sides) f.rounded(0.633 + 0.103 * s, 0.737, 0.257, 0.036, 0.131, 0.04, s < 0 ? '#3a86ab' : orange)
  }
}

function groundFloor(k, window) {
  glazedBay(k, window, -3.78, -k.d, 6.935)
  glazedBay(k, window, 3.78, -k.d, 6.935)
  partition(k, 0, -2.286, 0.171, 7.421, k.h)
  // Recessed banquette faces the terra-cotta sofas across a hexagonal rug.
  const alcove = k.fixture(-0.112, -2.442, -pi / 2)
  alcove.box(0, 2.501, 0.327, 6.674, 1.099, 0.638, birch, 'wood')
  for (let i = 0; i < 8; i++)
    alcove.box((i - 3.5) * 0.8, 1.026, 0.047, 0.786, 1.966, 0.085, '#3f4040', 'upholstery')
  for (const s of sides)
    alcove.box(s * 3.261, 1, 0.327, 0.151, 2, 0.643, birch, 'wood')
  alcove.box(0, 2.963, .648, 6.674, .158, .029, midnight)
  for (const x of [-2.09, 0, 2.09])
    alcove.drum(x, 1.947, .464, .068, .012, .068, '#ffe7b4', 'light')
  alcove.solid(0, 0.326, 6.66, 0.652)
  alcove.box(0, 0.223, 0.327, 6.356, 0.447, 0.645, birch, 'wood')
  alcove.rounded(0, 0.469, 0.336, 6.358, 0.069, 0.642, '#423e3a', 'upholstery')
  // The kitchen is close in plan but the banquette has a full-height back.
  const approach = [-k.w, -k.d, 0, k.d]
  for (let i = -3; i <= 3; i++)
    k.seats.push({ x: -0.55, y: 1.197, z: -2.442 + i * 0.829, yaw: -pi / 2, approach })
  for (const s of sides) bench(k, -3.389, -1.837 + s * 0.447, 2.342, s < 0 ? pi : 0, orange, 3, false)
  tv(k, -k.w, -2.686, pi / 2, false)
  bench(k, -5.933, -4.806, 0.889, 0.465, '#634459', 1)
  table(k, -4.828, -4.337, 0.864, 0.864, 0.386, '#926544', true)
  table(k, -2.976, -4.15, 0.945, 0.945, 0.413, '#634d46', true)

  // Ground-floor kitchen. Birch frame, two-sided study seat and glass
  // transom separate the open corridor from the long island.
  kitchen(k.fixture(k.w, -1.948, -pi / 2), true)
  const frame = k.fixture(2.195, 1.421, 0)
  frame.solid(0, 0, 4.266, 0.924)
  frame.box(0, 0.229, 0, 4.242, 0.458, 0.919, birch, 'wood')
  for (const s of sides) {
    frame.box(2.024 * s, 1.491, 0, 0.206, 2.981, 0.924, birch, 'wood')
    frame.rounded(0, 0.497, s * 0.275, 3.852, 0.111, 0.544, '#513f37', 'upholstery')
  }
  frame.box(0, 0.705, 0, 3.853, 0.461, 0.143, '#463531', 'upholstery')
  frame.box(-1.498, 1.677, 0.048, 0.845, 1.49, 0.064, '#c95431')
  for (const s of sides)
    frame.box(s * 1.817, 1.439, 0.232, 0.079, 1.957, 0.536, birch, 'wood', s * 0.391)
  frame.box(0, 1.674, 0, 3.853, 1.477, 0.045, '#c8d4d3', 'glass')
  frame.box(0, 2.731, 0, 4.25, 0.624, 0.925, birch, 'wood')
  for (let i = 0; i < 4; i++) k.seats.push({ x: 0.926 + i * 0.84, y: 1.237, z: 1.7, yaw: pi })
  island(k)
  for (let i = 0; i < 4; i++) {
    const z = -2.941 + 0.926 * i
    const stool = k.fixture(3.971, z, pi / 2)
    stool.solid(0, 0, 0.444, 0.45)
    stool.box(0, 0.724, 0, 0.443, 0.073, 0.427, steel, 'wood')
    stool.box(0, 0.946, -0.211, 0.435, 0.429, 0.066, steel, 'wood')
    for (const s of sides) for (const t of sides)
      stool.box(s * 0.182, 0.354, t * 0.173, 0.035, 0.708, 0.038, steel)
    k.seats.push({ x: 3.971, y: 1.442, z, yaw: pi / 2 })
  }
  for (const z of [-2.956, -1.554, -0.152]) pendant(k, 4.733, z)
  k.oval(4.753, 1.125, -0.63, 0.458, 0.142, 0.458, '#f3eee6')
  for (let i = 0; i < 8; i++) {
    const angle = i * pi / 4
    k.oval(4.753 + 0.128 * Math.sin(angle), 1.197, -0.63 + 0.128 * Math.cos(angle),
      0.094, 0.089, 0.093, ['#c9452e', '#ef972c', '#d0d346'][i % 3])
  }
  k.oval(4.753, 1.241, -0.63, 0.109, 0.095, 0.102, '#d29e2d')
  bench(k, 2.117, -5.116, 0.884, 0.873, '#563a52', 1)
  table(k, 3.483, -5.095, 0.838, 0.838, 0.419, '#805632', true)
  bench(k, 4.803, -5.065, 0.884, -0.859, '#593f55', 1)
  bench(k, 0.621, -1.955, 4.81, pi / 2, orange, 3, false)
  for (const z of [-3.023, -0.882]) {
    table(k, 1.593, z, 0.682, 1.006, 0.733, '#f1eae3')
    chair(k, 2.214, z, -pi / 2, '#463228')
  }
  studyTable(k, 4.481, 4.32, 4)
  laundry(k, -4.125)
}

function games(k) {
  const x = -8.945, z = -2.128
  k.solid(x, z, 1.525, 2.74)
  k.box(x, 0.732, z, 1.525, 0.059, 2.74, '#206583')
  k.box(x, 0.766, z, 0.016, 0.012, 2.732, '#f8f8f9')
  k.box(x, 0.84, z, 1.81, 0.153, 0.02, '#424448', 'upholstery')
  k.box(x, 0.921, z, 1.82, 0.011, 0.019, '#e6e5e1')
  for (const s of sides) {
    k.box(x + s * 0.751, 0.764, z, 0.02, 0.009, 2.74, '#f0f0f0')
    k.box(x, 0.764, z + s * 1.358, 1.499, 0.009, 0.021, '#f0f0f0')
    for (const t of sides) k.box(x + s * 0.659, 0.36, z + t * 1.173, 0.058, 0.72, 0.063, steel)
  }
  const pool = k.fixture(-4.84, z, pi / 2)
  pool.solid(0, 0, 2.561, 1.412)
  pool.box(0, 0.639, 0, 2.56, 0.289, 1.412, '#7c4a2f', 'wood')
  pool.box(0, 0.793, 0, 2.357, 0.019, 1.243, '#245f51', 'upholstery')
  for (const s of sides) {
    pool.box(s * 1.226, 0.804, 0, 0.109, 0.079, 1.412, '#8d593b', 'wood')
    pool.box(0, 0.804, s * 0.659, 2.354, 0.079, 0.096, '#8d593b', 'wood')
    for (const t of sides) pool.box(1.01 * t, 0.27, s * 0.511, 0.122, 0.54, 0.124, steel)
    for (const i of [-1, 0, 1]) pool.drum(1.166 * i, 0.846, s * 0.611, 0.107, 0.015, 0.107, '#252424')
  }
  for (let i = 0; i < 6; i++)
    pool.oval(0.749 * Math.sin(i * 2.15), 0.832, 0.42 * Math.cos(i * 2.41), 0.058, 0.058, 0.058,
      ['#e6c241', '#e87b45', '#f8faf9', '#17211f', '#395e8e', '#b93425'][i])
  strip(k, x, z, k.h)
  strip(k, -4.84, z, k.h)
}

function study(k, x) {
  studyTable(k, x, -2.026, 3)
  strip(k, x, -2.026, k.h, 1.964)
  for (const s of sides) {
    partition(k, x + s * 2.123, -k.d / 2, 0.112, k.d, k.h)
    k.box(x + s * 1.384, 1.381, 0, 1.396, 2.762, 0.075, '#bdd2d6', 'glass')
    k.solid(x + s * 1.384, 0, 1.396, 0.075, false)
    k.box(x + s * 0.693, 1.384, 0, 0.063, 2.768, 0.094, steel, 'metal')
  }
  k.box(x, 2.891, 0, 4.248, 0.371, 0.125, steel, 'metal')
}

// Cool cast-in-place slab under warm interior light. Estimate the form
// spacing from the downlight rows, with no separate ceiling material.
function slab(k) {
  k.box(0, k.h - .019, 0, k.w * 2, .038, k.d * 2, '#afc5df')
  for (let x = -k.w + .515; x < k.w; x += 1.45)
    k.box(x, k.h - .038, 0, .015, .006, k.d * 2, '#9ca6b1')
  for (let z = -k.d + 3.133; z < k.d; z += 3.12)
    k.box(0, k.h - .039, z, k.w * 2, .006, .017, '#9da5ae')
  for (let x = -k.w + 1.24; x < k.w; x += 2.9)
    for (let z = -k.d + 1.573; z < k.d; z += 3.12)
      k.drum(x, k.h - 0.043, z, 0.154, 0.015, 0.154, '#fff6de', 'light')
}

export function commons(k, window, level) {
  slab(k)
  if (level === 1) {
    groundFloor(k, window)
  } else if (level === 2) {
    for (const x of [-6.771, 6.771]) glazedBay(k, window, x, -k.d, 7.763)
    glazedBay(k, window, 0, -k.d, 3.482)
    study(k, 0)
    games(k)
    tv(k, k.w, -2.674, -pi / 2, true)
    bench(k, 5.176, -2.136, 2.442, pi / 2, '#285576', 3)
    bench(k, 7.74, -4.778, 2.415, 0, '#316385', 3)
    bench(k, 7.998, -0.744, 0.883, pi, orange, 1)
    table(k, 7.38, -2.686, 1.07, 1.07, 0.45, '#a98769', true)
    for (const s of sides) kitchen(k.fixture(-s * k.w, 3.455, s * pi / 2))
    studyTable(k, -6.605, 3.158, 3)
    const eastTable = k.seats.length, divider = 3.446
    studyTable(k, 6.605, 3.158, 3)
    laundry(k, divider, 1.85)
    // The southwest chair backs onto the east end of the laundry.
    k.seats[eastTable + 1].approach = [-k.w, -k.d, divider + bayWall - bayThickness / 2, k.d]
  } else {
    study(k, 2.838)
    glazedBay(k, window, 2.838, -k.d, 3.517)
    glazedBay(k, window, -2.341, -k.d, 4.976)
    kitchen(k.fixture(-k.w, -1.815, pi / 2))
    studyTable(k, -2.042, -1.927, 3)
    strip(k, -2.042, -1.927, k.h, 1.974)
    studyTable(k, 2.682, 3.056, 3)
    bench(k, -3.336, 4.242, 2.659, pi, '#294f64', 3)
    table(k, -3.336, 2.796, 0.837, 0.837, 0.43, timber, true)
  }
}

export function hexRug(c) {
  // Repeat the gray, orange and charcoal carpet tiles in the lounge photo.
  const colors = ['#333132', '#bfb8b4', '#ea5e33', '#96949a', '#676870']
  const r = 0.593
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    const x = -5.483 + i * 1.5 * r, z = -3.576 + (j + 0.5 * (i % 2)) * r * Math.sqrt(3)
    c.fillStyle = colors[(i * 2 + j * 3 + Math.floor(i / 2)) % colors.length]
    c.beginPath()
    for (let v = 0; v < 6; v++) {
      const a = pi / 3 * v
      c.lineTo(x + r * Math.cos(a), z + r * Math.sin(a))
    }
    c.fill()
  }
}
