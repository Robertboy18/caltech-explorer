import { RepeatWrapping } from 'three'
import { painted } from '../roomKit'

// Three different bays share a canvas. Scale the UVs of each run, keeping
// the map reusable for unequal lengths and its seams under the uprights.
function spines(k, rows, old, colors) {
  const palette = colors ?? (old
    ? ['#803d26', '#543427', '#815526', '#41251e', '#a4613b', '#673421']
    : ['#943734', '#2d3846', '#79664b', '#e4cca6', '#486662', '#31435e', '#45352d'])
  const bay = 384
  const map = painted(3 * bay, rows * 90, (c, width, height) => {
    c.fillStyle = '#201613'
    c.fillRect(0, 0, width, height)
    for (let j = 0; j < 3; j++) {
      for (let i = 0; i < rows; i++) {
        const end = (j + 1) * bay
        for (let x = j * bay; x < end;) {
          const t = 10 + k.random() * 18,
            w = Math.min(end - x, t),
            h = (old ? 72 : 50) + k.random() * (old ? 12 : 33)
          const y = (i + 1) * 90 - h
          c.fillStyle = palette[Math.floor(k.random() * palette.length)]
          if (w > 3) {
            c.fillRect(x, y, w - 1, h)
            c.fillStyle = '#ffffff19'
            c.fillRect(x + 1, y, 2, h)
            c.fillStyle = old ? '#d1a369' : '#e8d8b4'
            for (const dy of old ? [5, 9, 21, h - 9, h - 6] : [h - 16, h - 12])
              c.fillRect(x + 1, y + dy, w - 3, 1.6)
          }
          x += t
        }
      }
    }
  })
  map.wrapS = RepeatWrapping
  return map
}

export function stacks(k, rows, old = false, colors, style = {}) {
  const height = rows * 0.38 + 0.1
  const wood = style.wood ?? (old ? '#67412a' : '#9b6241')
  const map = style.map ?? spines(k, rows, old, colors)
  const count = style.bays ?? 3
  let start = 0
  return (x, z, yaw, n) => {
    const { box, panel, solid } = k.fixture(x, z, yaw)
    solid(0, 0, n, 0.39)
    box(0, height / 2, 0, n, height, 0.38, wood, 'wood')
    const face = panel(0, height / 2, 0.197, n, height - 0.1, map)
    face.material.color.setScalar(style.brightness ?? (old ? 0.61 : 0.71))
    const uv = face.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (start + uv.getX(i) * n) / count)
    if (style.map) start = (start + n) % count
    for (let j = 0; j <= n; j++)
      box(j - n / 2, height / 2, 0.195, 0.06, height, 0.112, wood, 'wood')
    for (let j = 0; j <= rows; j++)
      box(0, 0.05 + j * 0.38, 0.204, n, 0.042, 0.088, wood)
    box(0, height, 0.04, n + 0.07, 0.08, 0.56, wood, 'wood')
    style.trim?.(box, height, n)
  }
}
