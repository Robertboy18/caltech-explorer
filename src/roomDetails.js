import { painted } from './roomKit'
import { chair, table } from './roomFurniture'

const pi = Math.PI
export const sides = [-1, 1]
export const cream = '#f5ecd9',
  walnut = '#69402c',
  bronze = '#af8857',
  steel = '#373d41'

export function circle(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 2 * pi)
  c.fill()
}

// Bake a soft oval of light into an opaque panel. The room pays no extra
// per-frame lighting cost, even when the wall has many small fixtures.
export function pool(c, x, y, width, height, color) {
  c.save()
  c.translate(x, y)
  c.scale(width, height)
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  shade.addColorStop(0, color)
  shade.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = shade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// Unregistered views retain diffuse daylight. Paint once per room visit,
// without keeping anything alive after the room releases its materials.
const diffuseGlass = new WeakMap()
function diffuse(panes) {
  if (diffuseGlass.has(panes)) return diffuseGlass.get(panes)
  const tex = painted(256, 192, (c, w, h) => {
    const daylight = c.createLinearGradient(0, 0, 0, h)
    daylight.addColorStop(0, '#d8e6f0')
    daylight.addColorStop(0.52, '#fff9e7')
    daylight.addColorStop(1, '#bac2ae')
    c.fillStyle = daylight
    c.fillRect(0, 0, w, h)
    const sheen = c.createLinearGradient(0, 0, w, h * 0.35)
    for (let i = 0; i <= 12; i++)
      sheen.addColorStop(i / 12, i % 3 === 1 ? '#ffffff42' : '#ffffff00')
    c.fillStyle = sheen
    c.fillRect(0, 0, w, h)
  })
  diffuseGlass.set(panes, tex)
  return tex
}

export function gardenWindow(k, x, z, yaw, width, sill, top, bays, frame = steel, rows = 2, view) {
  const h = top - sill,
    y = top - h / 2,
    f = k.fixture(x, z, yaw)
  k.dayPanes.push(view ? view(f, y, width, h) : f.panel(0, y, 0, width, h, diffuse(k.dayPanes)))
  for (let i = 0; i <= bays; i++)
    f.box(-width / 2 + (i * width) / bays, y, 0.048, 0.062, h + 0.05, 0.127, frame, 'metal')
  for (let i = 0; i <= rows; i++) f.box(0, sill + (i * h) / rows, 0.044, width, 0.054, 0.09, frame)
  f.box(0, sill, 0.05, width + 0.1, 0.089, 0.22, frame)
}

export function lamp(k, x, z, y, size = 0.5) {
  k.drum(x, (y + k.h) / 2, z, 0.027, k.h - y, 0.027, steel)
  k.drum(x, y + 0.075, z, size, 0.128, size, bronze, 'metal')
  k.oval(x, y - 0.03, z, size * 0.92, 0.26 * size, size * 0.92, '#ffecbe', 'light')
}

export function roundSet(k, x, z, diameter, seats, fabric, top = cream, wood = false) {
  table(k, x, z, diameter, diameter, 0.76, top, true)
  const r = diameter / 2 + 0.32
  for (let i = 0; i < seats; i++) {
    const a = ((i + 0.5) * 2 * pi) / seats
    chair(k, x + r * Math.sin(a), z + r * Math.cos(a), pi + a, fabric, wood)
  }
}

// A local coordinate system with its front along +z, so the same door
// detail fits both sides of a corridor. These are decorative wall panels.
export function door(k, x, z, yaw, color, glass = false) {
  const f = k.fixture(x, z, yaw)
  f.box(0, 1.19, 0, 1.23, 2.38, 0.126, '#45362c')
  f.box(0, 1.155, 0.068, 1.08, 2.31, 0.079, color, 'wood')
  if (glass)
    for (const s of sides)
      for (const y of [1.14, 1.86]) f.box(0.23 * s, y, 0.118, 0.37, 0.584, 0.032, '#a4b5ac', 'glass')
  f.box(0.404, 1, 0.163, 0.039, 0.27, 0.088, bronze, 'metal')
  f.box(0.33, 1.03, 0.206, 0.19, 0.037, 0.04, bronze, 'metal')
}

export function planks(k, c) {
  for (let i = 0; i < (2 * k.w) / 0.16; i++) {
    const x = -k.w + i * 0.16
    c.fillStyle = i % 3 ? '#f1bd7f1c' : '#5b2d1520'
    c.fillRect(x, -k.d, 0.156, 2 * k.d)
    c.fillStyle = '#2b140e42'
    c.fillRect(x, -k.d, 0.008, 2 * k.d)
    for (let z = -k.d + (i % 4) * 0.65; z < k.d; z += 2.6) c.fillRect(x, z, 0.16, 0.008)
  }
}

export function coffer(k, cols, rows, wood, inset) {
  const dx = (2 * k.w) / cols,
    dz = (2 * k.d) / rows
  for (let i = 0; i <= cols; i++) k.box(-k.w + i * dx, k.h - 0.14, 0, 0.174, 0.28, 2 * k.d, wood, 'wood')
  for (let j = 0; j <= rows; j++) k.box(0, k.h - 0.14, -k.d + j * dz, k.w * 2, 0.28, 0.174, wood, 'wood')
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const x = -k.w + (i + 0.5) * dx,
        z = -k.d + (j + 0.5) * dz
      k.box(x, k.h - 0.052, z, dx - 0.08, 0.115, dz - 0.08, inset, 'wood')
      for (const s of sides) {
        k.box(x + s * (dx / 2 - 0.132), k.h - 0.15, z, 0.116, 0.087, dz - 0.13, bronze)
        k.box(x, k.h - 0.15, z + s * (dz / 2 - 0.132), dx - 0.13, 0.084, 0.116, bronze)
      }
    }
}
