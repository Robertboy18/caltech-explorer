import { painted } from '../../interiors/roomKit'

// The Browne photos published by IRC Design in June 2026 show the oven
// across the hot island. Face proportions follow the close-up. Bay estimated.
// Bake the mosaic, hearth and split logs together at 1 cm per texel.
function ovenFace(g, w, h) {
  g.fillStyle = '#d2bd9c'
  g.fillRect(0, 0, w, h)
  const tile = ['#b3a088', '#c9b59e', '#bda88f', '#c3b194']
  for (let y = 0; y < h; y += 6)
    for (const edge of [0, 114])
      for (let i = 0; i < 5; i++) {
        g.fillStyle = tile[(y / 6 + i * i + edge) % tile.length]
        g.fillRect(edge + 6 * i, y, 5.5, 5.5)
      }
  g.fillStyle = '#1b181b'
  g.fillRect(30, 0, 84, h)
  const copper = g.createLinearGradient(56, 17, 62, 49)
  copper.addColorStop(0, '#522d16')
  copper.addColorStop(1, '#db9051')
  g.fillStyle = copper
  g.beginPath()
  g.moveTo(56, 16)
  g.lineTo(88, 16)
  g.lineTo(109, 49)
  g.lineTo(35, 49)
  g.fill()

  const coals = g.createRadialGradient(47, 69, 1, 47, 69, 60)
  coals.addColorStop(0, '#fff4ab')
  coals.addColorStop(0.22, '#ff550d')
  coals.addColorStop(1, '#701b09')
  g.fillStyle = coals
  g.beginPath()
  g.arc(72, 84, 35, Math.PI, 2 * Math.PI)
  g.fill()
  g.fillStyle = '#7c280e'
  g.fillRect(40, 72, 64, 1)
  g.fillRect(65, 54, 1, 18)
  g.fillRect(86, 73, 1, 11)
  g.fillStyle = '#ff993b'
  for (let i = 0; i < 9; i++) g.fillRect(40 + i * 2, 75 + ((i * 7) % 5), 3, 2)

  const logs = ['#694731', '#87603c', '#a87d55', '#493023', '#966943']
  for (let j = 0; j < 11; j++)
    for (let i = 0; i < 8; i++) {
      g.fillStyle = logs[(i + 2 * j) % logs.length]
      g.beginPath()
      g.ellipse(37 + i * 10 + (j % 2), 104 + j * 9, 5, 4, i + j, 0, 2 * Math.PI)
      g.fill()
    }
}

export function browneOven({ box, panel, drum }) {
  // All parts sit within the closed kitchen, under the existing hood.
  box(0, 1.15, -0.984, 1.968, 2.3, 1.752, '#b6a18a')
  box(0, 1.02, -0.064, 1.44, 2.04, 0.116, '#312925')
  for (const side of [-1, 1]) {
    box(side * 0.83, 1.15, -0.11, 0.315, 2.3, 0.18, '#bca68f', 'matte', side * 0.65)
    box(side * 0.42, 1.02, 0.007, 0.018, 2.04, 0.031, '#312823', 'metal')
  }
  const face = painted(144, 204, ovenFace)
  face.name = 'Browne wood-fired oven'
  panel(0, 1.02, 0, 1.44, 2.04, face)
  box(0, 2.127, 0.047, 1.09, 0.367, 0.17, '#a8a49a', 'metal')
  drum(0.27, 1.85, 0.012, 0.072, 0.022, 0.072, '#e3d3b1', 'metal', 0, Math.PI / 2)
  box(0, 1.545, 0.029, 0.74, 0.016, 0.078, '#be7e40', 'metal')
  box(0, 1.129, 0.055, 0.83, 0.119, 0.139, '#a16a3c', 'metal')
  for (const y of [0.043, 0.77, 1.199])
    box(0, y, 0.063, 0.862, 0.021, 0.156, '#2d2420', 'metal')
}
