// Avery's slate sandstone paving, after Housing's photo of March 17, 2022.
// Estimates from that view: stones about 0.5 m square on a straight grid,
// 3 mm warm dark joints, and earth grey, ochre and moss grey faces.
// Lighting and sheen are not painted here.
//
// The room floor texture resolves about 30 pixels per stone. Vary the
// crop instead of generating a full-resolution texture for each one.
const tints = [
  '#55524a',
  '#4d4b44',
  '#5e5a51',
  '#685e4c',
  '#5f5643',
  '#6a5f4e',
  '#505446',
  '#585b4d',
  '#484c40',
  '#5b5047',
]
const grout = '#302a23'
const joint = 0.003
const atlasSize = 96
const cropSize = 29

// Fixed hashes keep the floor independent of the room's random sequence.
function scatter(i, j, n = 0) {
  const v = Math.sin(i * 12.9898 + j * 78.233 + n * 37.719) * 43758.5453
  return v - Math.floor(v)
}

function lattice(x, y, seed) {
  let v = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1442695041)
  v = Math.imul(v ^ (v >>> 13), 1274126177)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}

const ease = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t

function noise(x, y, seed) {
  const i = Math.floor(x),
    j = Math.floor(y)
  const u = ease(x - i),
    v = ease(y - j)
  return mix(
    mix(lattice(i, j, seed), lattice(i + 1, j, seed), u),
    mix(lattice(i, j + 1, seed), lattice(i + 1, j + 1, seed), u),
    v,
  )
}

// Translucent clouds, two directions of grain and uneven mineral flecks.
function mineral(x, y) {
  const cloud =
    0.55 * noise(x / 43, y / 43, 1) + 0.3 * noise(x / 19, y / 19, 2) + 0.15 * noise(x / 7, y / 7, 3)
  const bedding = noise(x / 61, y / 61, 4)
  const grain =
    mix(noise((x + y) / 23, (x - y) / 3, 5), noise((x - y) / 29, (x + y) / 4, 6), bedding) - 0.5
  const fleck = lattice(x, y, 7)
  const flecked = fleck < 0.1 * noise(x / 31, y / 31, 8)
  const tone = (cloud - 0.5) * 2 + grain * 0.45 + (flecked ? (lattice(x, y, 9) - 0.5) * 1.2 : 0)
  const moss = noise(x / 37, y / 37, 10)
  const colour =
    tone > 0 ? [mix(154, 116, moss), mix(130, 128, moss), mix(88, 100, moss)] : [32, 29, 23]
  return [...colour, Math.min(105, Math.abs(tone) * 150)]
}

function mineralAtlas() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = atlasSize
  const c = canvas.getContext('2d')
  const image = c.createImageData(atlasSize, atlasSize)
  for (let y = 0; y < atlasSize; y++)
    for (let x = 0; x < atlasSize; x++)
      image.data.set(mineral(x * 3, y * 3), 4 * (y * atlasSize + x))
  c.putImageData(image, 0, 0)
  return canvas
}

// A separate crop and mirroring for each stone hides the shared source.
function mottle(c, atlas, i, j, index, x, z, width, depth) {
  const room = atlasSize - cropSize + 1
  // Step by a prime coprime to the 68×68 crop grid. Even neighbouring
  // tiles use different parts of the grain without tracking prior draws.
  const crop = (2017 * index) % (room * room)
  c.save()
  c.translate(x + width / 2, z + depth / 2)
  c.scale(scatter(i, j, 3) < 0.5 ? -1 : 1, scatter(i, j, 4) < 0.5 ? -1 : 1)
  c.drawImage(
    atlas,
    crop % room,
    Math.floor(crop / room),
    cropSize,
    cropSize,
    -width / 2,
    -depth / 2,
    width,
    depth,
  )
  c.restore()
}

export function averyPaving(c, w, d) {
  const columns = Math.round((2 * w) / 0.5),
    rows = Math.round((2 * d) / 0.5)
  const a = (2 * w) / columns,
    b = (2 * d) / rows
  const atlas = c.drawImage ? mineralAtlas() : null
  // Opaque grout also covers the generic slab joints below this paint pass.
  c.fillStyle = grout
  c.fillRect(-w, -d, 2 * w, 2 * d)
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      const x = -w + i * a + joint / 2,
        z = -d + j * b + joint / 2
      c.fillStyle = tints[Math.floor(scatter(i, j) * tints.length)]
      c.fillRect(x, z, a - joint, b - joint)
      if (atlas) mottle(c, atlas, i, j, j * columns + i, x, z, a - joint, b - joint)
    }
}
