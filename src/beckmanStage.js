import * as T from 'three'
import { painted } from './roomKit'
import {
  stage,
  orchestra,
  balcony,
  seatPoint,
  seatBlocks,
  heightAt,
  halfWidth,
  balconyEdge as fascia,
} from './beckmanPlan'

// Each strip shares vertices across the entire curve. Baked colors approximate
// the fixed house lights and leave the gold folds legible on small displays.
function surface(cols, rows, sample) {
  const positions = [],
    colors = [],
    uv = [],
    indices = []
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, color, u, v] = sample(i / cols, j / rows, i, j)
      positions.push(x, y, z)
      colors.push(...color)
      uv.push(u ?? i / cols, v ?? j / rows)
      if (i && j) {
        const p = j * (cols + 1) + i
        indices.push(p - cols - 2, p - 1, p, p - cols - 2, p, p - cols - 1)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}

const lip = stage.projector
export function auditoriumShell() {
  const canopy = surface(240, 6, (u, v) => {
    const angle = u * 2 * Math.PI
    const fold = 24 * angle
    const r = 0.56 + v * 13.76
    const pleat = Math.cos(fold)
    // The fabric clears the projecting booth instead of covering its windows.
    const booth = T.MathUtils.smoothstep(Math.cos(angle), 0.91, 0.969)
    const y = 10.23 + 3.72 * (1 - Math.sqrt(v)) + (0.155 * pleat + booth) * v
    const spot = 0.83 + 0.17 * Math.cos(4 * angle - 1.24) + 0.08 * Math.sin(7 * angle)
    const glow = (0.59 + 0.27 * Math.sin(fold + 0.25) + 0.11 * pleat) * spot * (0.68 + 0.42 * v)
    return [
      r * Math.sin(angle),
      y,
      r * Math.cos(angle),
      [1.31 * glow, 0.97 * glow, 0.47 * glow],
      u * 112,
      v * 28,
    ]
  })
  // Continuous curved gallery front, projector slot, underside and first tier.
  const profile = [
    [15.12, 4.96, [0.14, 0.128, 0.16]],
    [0.19, 4.96, [0.39, 0.375, 0.35]],
    [0, 5.055, [0.19, 0.18, 0.165]],
    [0, 5.076, [0.009, 0.007, 0.012]],
    [0, 5.278, [0.009, 0.007, 0.012]],
    [0, 5.287, [0.67, 0.65, 0.57]],
    [0, 6.235, [0.97, 0.884, 0.767]],
    [0.26, 6.235, [0.73, 0.59, 0.41]],
    [0.26, 6.06, [0.16, 0.11, 0.09]],
    [1.72, 6.06, [0.15, 0.11, 0.09]],
    [8.34, 8.17, [0.14, 0.12, 0.1]],
  ]
  const gallery = surface(64, profile.length - 1, (u, v, i, j) => {
    const x = (u - 0.5) * 2 * (halfWidth - 0.05)
    const [d, h, c] = profile[j]
    const z = j === 0 ? 15.99 : fascia(x) + d
    return [x, h - 0.58, z, c]
  })
  return { canopy, gallery }
}

function house({ assembly, box, drum, panel, w, d }) {
  const { canopy, gallery } = auditoriumShell()
  // A small mipmapped tile represents the metal mesh. At distance the
  // perforations merge into one highlight rather than a field of points.
  const gold = painted(64, 64, (c) => {
    c.fillStyle = '#ffeccf'
    c.fillRect(0, 0, 64, 64)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const x = i * 8 + 2 + (j % 2) * 3
        c.fillStyle = '#a48362'
        c.fillRect(x, 8 * j + 3, 3, 4)
        c.fillStyle = '#fffced'
        c.fillRect(x, 8 * j + 2, 3, 1)
      }
  })
  gold.wrapS = gold.wrapT = T.RepeatWrapping
  for (const [name, geometry, map] of [
    ['Gold canopy', canopy, gold],
    ['Balcony', gallery, null],
  ]) {
    const mesh = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, map }),
    )
    mesh.name = name
    assembly.add(mesh)
  }
  drum(0, 13.73, 0, 1.19, 0.46, 1.19, '#373334')
  drum(0, 13.46, 0, 0.71, 0.102, 0.71, '#fff2cc', 'light')
  // Recessed lighting rig and cream perimeter cove.
  for (let i = 0; i < 88; i++) {
    const a = (2 * Math.PI * i) / 88
    const x = Math.sin(a),
      z = Math.cos(a)
    if (z > 0.952) continue // The central booth interrupts the cove at the rear.
    box(14.28 * x, 10.15, 14.28 * z, 1.061, 0.396, 0.36, '#241d20', 'matte', a)
    box(14.49 * x, 9.74, 14.49 * z, 1.09, 0.51, 0.64, '#ffefd9', 'light', a)
    if (i % 3 === 0) {
      drum(14.15 * x, 10.053, 14.15 * z, 0.304, 0.297, 0.304, '#393638')
      drum(14.15 * x, 9.89, 14.15 * z, 0.192, 0.028, 0.192, '#fffade', 'light')
    }
  }
  const pattern = painted(1024, 384, (c) => {
    const shade = c.createLinearGradient(0, 0, 0, 384)
    for (const [at, color] of [
      [0, '#ffe2b0'],
      [0.22, '#fff3d7'],
      [0.42, '#e9ddc8'],
      [0.64, '#aca69e'],
      [1, '#7a7880'],
    ])
      shade.addColorStop(at, color)
    c.fillStyle = shade
    c.fillRect(0, 0, 1024, 384)
    for (let i = 0; i < 86; i++)
      for (let j = 0; j < 55; j++) {
        const x = i * 12 + (j % 2) * 6,
          y = j * 7
        c.fillStyle = '#705c4f'
        c.fillRect(x - 1, y - 2, 2, 4)
        c.fillRect(x - 2, y - 1, 4, 2)
      }
  })
  panel(0, 2.29, d - 0.036, 2 * w, 4.58, pattern, Math.PI).material.color.setScalar(0.47)
  for (const s of [-1, 1]) {
    panel(s * (w - 0.035), 5, 0, d * 2, 10, pattern, (-s * Math.PI) / 2)
    box(s * (w - 0.09), 9.67, 0, 0.24, 0.34, 2 * d, '#ffe7b9', 'light')
    for (let i = 0; i < 6; i++) {
      const z = -10.72 + i * 3.32
      box(s * (w - 0.23), 8.22, z, 0.42, 0.18, 0.72, '#d4c5b7')
      box(s * (w - 0.23), 8.34, z, 0.42, 0.06, 0.69, '#fffad8', 'light')
    }
    box(s * 8.78, 8.21, 14.91, 10.17, 2.63, 0.39, '#b48342')
    for (let i = 0; i < 36; i++)
      drum(s * (3.7 + i * 0.287), 8.21, 14.67, 0.331, 2.65, 0.341, i % 2 ? '#b88541' : '#d5a159')
    for (let j = 1; j < 3; j++) {
      const x = s * j * 5.04
      box(x, 2.95, d - 0.08, 1.92, 2.41, 0.16, '#302930')
      box(x, 4.32, d - 0.13, 0.39, 0.149, 0.11, '#9df6bf', 'light')
    }
  }
  for (let i = -10; i <= 10; i++) {
    const x = i * 1.447
    for (let j = 0; j < 3; j++)
      drum(x, 4.361, fascia(x) + 0.71 + 2.48 * j, 0.182, 0.051, 0.182, '#ffeec6', 'light')
  }
  drum(0, 4.606, lip - 0.018, 0.18, 0.058, 0.18, '#bcf0fe', 'light', 0, Math.PI / 2)
  drum(0, 4.606, lip - 0.057, 0.14, 0.057, 0.14, '#151727', 'matte', 0, Math.PI / 2)
  box(0, 9.42, stage.booth + 0.12, 7.79, 3.29, 0.22, '#74152b', 'light')
  for (let i = -3; i <= 3; i++) {
    box(i * 1.04, 9.98, stage.booth - 0.022, 1.017, 0.866, 0.092, '#161317')
    box(i * 1.04, 9.98, stage.booth - 0.087, 0.953, 0.797, 0.06, i % 2 ? '#393131' : '#4b4035')
    box(i * 1.04 - 0.31, 10.23, stage.booth - 0.129, 0.162, 0.04, 0.02, '#f8e9c9', 'light')
  }
}

function platform(k) {
  const { box, drum, d, w } = k
  const { height, width, depth, rear, screen, screenHeight, screenWidth, opening } = stage
  const radius = width / 2
  // Convex black apron, with published depth at the centre and wings.
  for (let i = 0; i < 72; i++) {
    const x = ((i + 0.5) / 72 - 0.5) * width
    const t = depth - (depth - stage.wingDepth) * (x / radius) ** 2
    box(x, height / 2, rear + t / 2, width / 72 + 0.001, height, t, '#302c31')
    box(x, height - 0.047, rear + t, width / 72 + 0.002, 0.032, 0.029, '#635757')
  }
  box(0, 6.89, -d + 0.078, 2 * w, 13.78, 0.15, '#282124')
  const y = height + opening / 2
  box(0, y, screen - 0.16, screenWidth + 0.29, screenHeight + 0.28, 0.24, '#161318')
  box(0, y, screen, screenWidth, screenHeight, 0.1, '#e9e4dc', 'light')
  for (const s of [-1, 1]) {
    for (let j = 0; j < 32; j++) {
      const x = s * (radius + 0.11 + j * 0.304)
      drum(x, 4.84, -12.06, 0.392, 9.67, 0.53, j % 3 ? '#981b31' : '#6c182c')
      if (j % 5 === 1) drum(x, 8.88, -11.65, 0.213, 0.417, 0.219, '#ffdda8', 'light')
    }
    box(s * 5.72, 3.14, screen - 0.4, 2.01, 6.34, 0.28, '#241c21')
  }
  box(0, 7.06, -12.04, width, 3.1, 0.67, '#281d23')
  box(0, height + opening + 0.05, -11.7, width, 0.17, 0.093, '#9c6732')
  box(-4.83, height + 0.55, -11.95, 0.86, 1.102, 0.65, '#b17743', 'wood')
  box(-4.83, height + 1.131, -11.95, 0.95, 0.082, 0.697, '#6f4131', 'wood')
  drum(-4.73, height + 1.304, -11.86, 0.027, 0.305, 0.027, '#2c2829')
}

function blocked(x, z) {
  const edge = stage.width / 2
  if (Math.abs(x) < edge + 0.23) {
    const rel = Math.max(0, Math.abs(x) - 0.23) / edge
    if (z < stage.rear + stage.depth - (stage.depth - stage.wingDepth) * rel * rel + 0.26)
      return true
  }
  return z < -11.54 || seatBlocks(x, z)
}

export function weddingCake(k) {
  house(k)
  platform(k)
  const { box, seats } = k
  const paint = []
  function chairs(row, upper) {
    for (const block of row.blocks) {
      for (let i = 0; i < block.n; i++) {
        const u = block.start + (i + 0.5) * row.spacing
        const [x, z] = seatPoint(row, u)
        const a = u / row.r
        const y = row.y
        const px = Math.sin(a),
          pz = Math.cos(a)
        const color = upper ? '#982937' : z > 6 ? '#6c1d2f' : '#8e2235'
        box(x, y + 0.237, z, 0.11, 0.51, 0.26, '#2c2629', 'matte', a)
        box(x, y + 0.44, z, 0.466, 0.12, 0.43, color, 'matte', a)
        box(x + px * 0.19, y + 0.704, z + pz * 0.19, 0.494, 0.614, 0.094, color, 'matte', a, 0.11)
        box(x + pz * 0.243, y + 0.525, z - px * 0.243, 0.052, 0.37, 0.393, '#413232', 'matte', a)
        box(x + pz * 0.243, y + 0.707, z - px * 0.243, 0.054, 0.029, 0.403, '#ae8256', 'matte', a)
        if (upper) {
          box(x, y - 0.13, z, 0.538, 0.26, 0.987, '#432d31', 'matte', a)
        } else {
          paint.push([x, z, a])
          if (!i || i === block.n - 1) {
            const eye = y + 1.2
            seats.push({
              x,
              z,
              y: eye,
              yaw: Math.atan2(-x, z - stage.screen),
              pitch: Math.atan2(
                stage.height + stage.opening / 2 - eye,
                Math.hypot(x, z - stage.screen),
              ),
            })
          }
        }
      }
    }
  }
  orchestra.forEach((r) => chairs(r, false))
  balcony.forEach((r) => chairs(r, true))
  return {
    blocked,
    rise: (z, x = 0) => heightAt(x, z),
    ramp: heightAt,
    spawn: { x: -4.02, z: 12.99, yaw: 0.137, pitch: -0.021 },
    paint(c) {
      c.fillStyle = '#140f155e'
      for (const [x, z, a] of paint) {
        c.save()
        c.translate(x, z)
        c.rotate(-a)
        c.fillRect(-0.258, -0.286, 0.516, 0.572)
        c.restore()
      }
    },
  }
}
