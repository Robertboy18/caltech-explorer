import { diningBack } from '../hameetman/marketFurniture'

const pi = Math.PI,
  sides = [-1, 1],
  frame = '#857f77',
  graphite = '#272326'

// The dining photograph in the 2023 walking tour shows tables with rounded
// corners, square patterned seat pads and wood shells on twin steel uprights.
export function diningFurniture(kit) {
  const { box, rounded, drum, solid, contact, seats } = kit
  const patrons = [],
    chairs = []
  const shell = kit.profile('Dining chair', 'wood', diningBack())
  function chair(x, z, angle, occupied, round = false) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    function piece(shape, u, y, v, w, h, d, color, finish, tilt = 0) {
      shape(x + u * c + v * s, y, z - u * s + v * c, w, h, d, color, finish, angle, tilt)
    }
    solid(x, z, 0.49, 0.515, false)
    chairs.push([x, z, angle])
    // The 2025 and May 2026 entrance views show open, stained-wood backs
    // in the west room. Keep the older curved shells along the north glass.
    if (z > 1) {
      const stain = '#794033'
      piece(rounded, 0, 0.446, 0, 0.474, 0.068, 0.473, '#bea08a', 'upholstery')
      piece(rounded, 0, 0.402, 0, 0.459, 0.032, 0.465, stain, 'wood')
      for (const r of sides) {
        piece(box, 0.188 * r, 0.205, -0.189, 0.034, 0.41, 0.033, stain, 'wood')
        piece(box, 0.188 * r, 0.425, 0.214, 0.03, 0.85, 0.024, stain, 'wood', 0.06)
        piece(box, 0.188 * r, 0.182, 0, 0.023, 0.026, 0.409, stain, 'wood')
      }
      piece(box, 0, 0.182, 0.2, 0.38, 0.027, 0.023, stain, 'wood')
      piece(box, 0, 0.811, 0.237, 0.427, 0.092, 0.026, stain, 'wood', 0.06)
      for (let i = -2; i <= 2; i++)
        piece(box, i * 0.062, 0.621, 0.226, 0.024, 0.3, 0.016, stain, 'wood', 0.06)
    } else {
      piece(rounded, 0, 0.446, 0, 0.474, 0.068, 0.473, '#988b84', 'fabric')
      piece(rounded, 0, 0.402, 0, 0.459, 0.032, 0.465, '#89543b', 'wood')
      shell(x, 0, z, '#c5843f', angle)
      for (const r of sides) {
        piece(box, 0.188 * r, 0.205, -0.189, 0.025, 0.41, 0.028, frame, 'metal')
        piece(box, 0.188 * r, 0.397, 0.223, 0.029, 0.793, 0.03, frame, 'metal', 0.069)
        piece(box, 0.188 * r, 0.363, -0.003, 0.028, 0.031, 0.441, frame, 'metal')
        piece(drum, 0.191 * r, 0.716, 0.254, 0.025, 0.019, 0.025, '#b7b4ab', 'metal', pi / 2)
      }
      piece(box, 0, 0.177, 0.218, 0.389, 0.021, 0.027, frame, 'metal')
    }
    if (occupied) {
      // Compressed cushion, tabletop, foot bar and hand reach in metres.
      patrons.push([x, z, pi + angle, 0.461, round ? 0.778 : 0.7665, null, round ? 0.426 : 0.477])
    } else seats.push({ x, z, y: 1.237, yaw: -angle, pitch: -0.24 })
  }
  function table(x, z, alongX, group) {
    const w = alongX ? 1.68 : 1.024,
      d = alongX ? 1.024 : 1.68
    solid(x, z, w, d)
    rounded(x, 0.741, z, w, 0.051, d, alongX ? '#ffd9c9' : '#ffffff', 'laminate')
    rounded(x, 0.718, z, w + 0.012, 0.032, d + 0.012, graphite)
    for (const side of sides) {
      const a = x + (alongX ? 0.451 * side : 0),
        b = z + (alongX ? 0 : 0.451 * side)
      drum(a, 0.358, b, 0.089, 0.69, 0.089, '#322e2b', 'metal')
      drum(a, 0.03, b, 0.506, 0.06, 0.506, graphite)
      contact(a, b, 0.49, 0.49, 0.69)
      for (const j of sides) {
        const dx = alongX ? 0.39 * j : 0.967 * side,
          dz = alongX ? 0.967 * side : 0.396 * j
        const busy = (group === 1 && side === -1) || (group % 3 === 0 && j * side < 0)
        chair(x + dx, z + dz, alongX ? (side === 1 ? 0 : pi) : (side * pi) / 2, busy)
        if (busy) {
          const u = x + dx * (alongX ? 1 : 0.246),
            v = z + dz * (alongX ? 0.246 : 1)
          box(u, 0.7795, v, alongX ? 0.442 : 0.334, 0.026, alongX ? 0.334 : 0.442, '#785e4d')
          drum(u, 0.803, v, 0.264, 0.021, 0.264, group % 2 ? '#efe9d8' : '#f6b63f')
          drum(u, 0.83, v, 0.166, 0.033, 0.166, group % 2 ? '#ae5e36' : '#ac8c42')
          box(u + 0.032, 0.863, v + 0.03, 0.103, 0.033, 0.064, '#97a949', 'matte', 0.553)
          const px = u + (alongX ? 0.287 : 0.043),
            pz = v + (alongX ? 0.009 : 0.287)
          drum(px, 0.8645, pz, 0.083, 0.189, 0.083, '#a98556')
          drum(px, 0.8645, pz, 0.089, 0.196, 0.089, '#9fc4dc', 'glass')
          drum(px + 0.02, 0.994, pz, 0.007, 0.143, 0.007, '#eeeeee', 'matte', 0, 0, -0.245)
        }
      }
    }
  }
  for (const [i, x] of [-6.48, -3.165, 3.231, 6.565].entries()) table(x, 2.965, true, i)
  // The freestanding tables leave a lane behind the north porch and along
  // the glass. Movable chair positions remain estimates.
  for (const [i, z] of [-3.981, -9.01, -12.134, -15.266, -18.448].entries())
    table(-13.398, z, false, i + 4)
  for (const [i, z] of [-9.734, -13.061, -16.541, -20.137].entries()) {
    const x = -10.52
    drum(x, 0.747, z, 1.211, 0.062, 1.211, '#ffffff', 'laminate')
    drum(x, 0.701, z, 1.162, 0.041, 1.162, graphite)
    drum(x, 0.354, z, 0.108, 0.708, 0.108, graphite, 'metal')
    drum(x, 0.0275, z, 0.567, 0.055, 0.567, graphite)
    solid(x, z, 1.214, 1.214)
    for (const s of sides) {
      const busy = i === 1 || (i === 2 && s < 0)
      chair(x, z + s * 0.891, s === 1 ? 0 : pi, busy, true)
      if (busy) {
        drum(x, 0.789, z + s * 0.298, 0.261, 0.022, 0.261, '#f7bf48')
        drum(x - 0.041, 0.814, z + s * 0.263, 0.131, 0.028, 0.135, '#cd8a52')
        drum(x + 0.237, 0.8725, z + s * 0.247, 0.082, 0.189, 0.082, '#ece4d2')
      }
    }
  }
  partition(kit)
  return { patrons, chairs }
}

function partition({ box, solid, fixture }) {
  const wood = '#bc894e'
  for (const [start, length, n] of [
    [-0.364, 4.86, 3],
    [-7.661, 12.662, 7],
  ]) {
    const z = start - length / 2
    solid(-9.335, z, 0.439, length)
    box(-9.335, 0.593, z, 0.355, 1.186, length, '#a09876')
    box(-9.335, 1.19, z, 0.471, 0.059, length + 0.035, wood, 'wood')
    for (let j = 0; j < n; j++) {
      const v = start - ((j + 0.5) * length) / n
      // Vertical patterns in the panels remain legible from either side.
      box(-9.357, 2.361, v, 0.094, 2.308, 0.719, '#ffffff', 'screen')
      for (const y of [1.263, 3.477]) box(-9.357, y, v, 0.119, 0.043, 0.747, wood, 'wood')
      box(-9.342, 1.255, v, 0.221, 0.055, 0.81, '#f8cc77', 'light')
    }
  }
  for (const [x, z] of [
    [9.01, 1.24],
    [9.01, -1.16],
    [9.01, 4.53],
    [-9.048, 3.28],
  ]) {
    const s = Math.sign(x)
    box(x, 1.934, z, 0.082, 0.296, 0.301, '#49362a')
    box(x - s * 0.055, 1.934, z, 0.098, 0.211, 0.204, '#ffdfa1', 'light')
    for (const u of [-1, 1])
      box(x - s * 0.054, 1.934, z + u * 0.099, 0.105, 0.257, 0.019, '#b1845e')
  }
  // Return beside the north doors. The older dining photo shows a pair
  // of small framed pieces and a light on warm plaster by the green pier.
  const end = fixture(-11.518, 0.637, pi)
  end.box(-1.985, 1.762, 0, 0.582, 3.525, 0.106, '#89833e')
  end.box(1.953, 1.084, 0.075, 0.117, 0.13, 0.054, '#76452e')
  end.box(-0.029, 0.116, 0.006, 4.534, 0.237, 0.103, '#97683d', 'wood')
  for (const [i, u] of [
    [0, -0.207],
    [1, 1.133],
  ]) {
    const h = i ? 0.721 : 1.084
    const center = i ? 1.819 : 1.666
    end.box(u, center, 0.038, 0.843, h, 0.086, '#482d21', 'wood')
    end.box(u, center, 0.086, 0.739, h - 0.098, 0.014, '#e1d6be')
    for (let j = 0; j < 5; j++)
      end.box(
        u - 0.227 + 0.113 * j,
        center,
        0.098,
        0.114,
        h - 0.201 - (j % 2) * 0.192,
        0.011,
        ['#41523a', '#98914c', '#81594c', '#6b7c74', '#38505a'][(i + j * 2) % 5],
      )
  }
  end.box(1.895, 1.591, 0.057, 0.315, 0.387, 0.134, '#5c3728')
  end.box(1.895, 1.591, 0.14, 0.228, 0.284, 0.081, '#ffd765', 'light')
  // Framed motifs and the green accent at the end of the partition.
  box(-9.344, 1.792, -20.837, 0.446, 3.589, 0.679, '#808148')
  box(-12.901, 0.29, -22.24, 6.82, 0.579, 0.208, '#844e37', 'wood')
  for (let j = 0; j < 3; j++) {
    const x = -14.963 + j * 2.112
    box(x, 1.733, -22.213, 1.287, 0.966, 0.114, '#513221')
    box(x, 1.733, -22.142, 1.179, 0.872, 0.042, '#efdcba')
    for (let i = 0; i < 8; i++) {
      box(
        x - 0.434 + i * 0.124,
        1.73,
        -22.112,
        0.123,
        0.433 + 0.167 * Math.sin(i * 2 + j),
        0.03,
        ['#496358', '#c38a45', '#93442d', '#4e4137'][(i + j) % 4],
      )
    }
  }
  // Gold piers under the shallow cove. The three prints are original
  // hillside studies, sized relative to the sconces and chair backs.
  box(8.906, 3.501, 1.88, 0.386, 0.085, 8.04, '#ffe4af', 'light')
  box(8.685, 3.495, 1.88, 0.065, 0.117, 8.06, '#ddbe86')
  for (const z of [-1.16, 1.24, 4.53])
    box(9.076, 1.746, z, 0.058, 3.49, 0.913, '#ca843c')
  for (const [i, z] of [-3.116, 0.03, 2.922].entries()) {
    box(9.048, 1.834, z, 0.1, 0.826, 0.899, '#422c21', 'wood')
    box(8.998, 1.834, z, 0.018, 0.741, 0.817, '#f8edd8')
    box(8.987, 1.837, z, 0.008, 0.524, 0.625, ['#89abba', '#edb78b', '#81a3a7'][i])
    for (let j = 0; j < 9; j++) {
      const h = 0.248 + 0.109 * Math.sin(j * 0.82 + i * 2.2)
      box(8.98, 1.575 + h / 2, z + (j - 4) * 0.069, 0.009, h, 0.069, j % 3 ? '#546957' : '#456264')
    }
    box(8.972, 1.66, z, 0.01, 0.12, 0.621, ['#995033', '#8b705a', '#c88843'][i])
  }
}
