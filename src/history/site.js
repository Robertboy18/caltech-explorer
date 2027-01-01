import * as T from 'three'
import { gardenCanopy } from '../world/throop/throopGarden'
import { pondLevel, pondRing } from '../world/throop/garden'
import { pondBridges, pondDeck } from '../world/throop/pondBridges'
import { sculpture } from '../world/grounds/waterForms'
import { miniature } from './miniature'
import { hall } from './hall'
import { leafGeometry, spray } from '../world/grounds/grove'

// West elevation faces the viewer. East is down the knoll to the orchard.
// Register the old ridge line to the long axis of the modern reflecting pool.
export const sitePoint = (x, y, z) => [z - 92.25, y, 17.5 - x]
const campus = (x, z) => [17.5 - z, 92.25 + x]
const historicGrade = (x, z) => -3.8 + 3.8 * T.MathUtils.smoothstep(z, -8.6, 5.8)
const { cos, sin, PI } = Math

function groundPaint(year, data) {
  if (typeof document === 'undefined') return null
  const field = document.createElement('canvas')
  field.width = 840
  field.height = 888
  const ctx = field.getContext('2d')
  ctx.scale(12, 12)
  ctx.translate(35, 20)
  ctx.fillStyle = year === 1910 ? '#c2a476' : year === 1957 ? '#8f9d59' : '#deceb6'
  ctx.fillRect(-35, -20, 70, 74)
  if (year === 2026) {
    // The campus survey has bed edges and walk centrelines in the same units.
    const fills = {
      'Planting beds': '#69824c',
      'Raised planters': '#6d8752',
      'Lawn areas': '#91a958',
      'Tree groves:': '#8a9a54',
      water: '#467773',
    }
    const nearby = (points) => points.some(([x, z]) => x >= -45 && x <= 43 && z >= 50 && z <= 132)
    function outline(points) {
      ctx.beginPath()
      for (const [x, z] of points) ctx.lineTo(z - 92.25, 17.5 - x)
    }
    for (const [tag, p] of data.surfaces) {
      if (!fills[tag] || !nearby(p)) continue
      ctx.fillStyle = fills[tag]
      outline(p)
      ctx.fill()
    }
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const [path, width, kind] of data.paths) {
      if (!nearby(path)) continue
      ctx.strokeStyle = kind === 'steps' ? '#bda389' : '#d7c7ad'
      ctx.lineWidth = width
      outline(path)
      ctx.stroke()
    }
  } else if (year === 1957) {
    ctx.fillStyle = '#877f71'
    ctx.fillRect(-35, -20, 70, 8.66)
    ctx.fillStyle = '#dfcdb1'
    for (const z of [25.25, 47.74]) ctx.fillRect(-35, z - 1.83, 70, 3.66)
    for (const x of [-32.74, 0, 32.74]) ctx.fillRect(x - 1.97, 8.1, 3.94, 46)
    ctx.fillRect(-10.92, 11, 21.84, 14.73)
    ctx.fillRect(-31, 9.27, 62, 2.42)
  } else {
    // The straight narrow pair of tracks in the east view on page 16.
    ctx.fillStyle = '#e5c693'
    ctx.fillRect(-3.71, -20, 7.42, 11)
    ctx.fillRect(-4.16, 12.44, 8.32, 42)
    ctx.fillStyle = '#a1845f'
    for (const x of [-0.86, 0.86]) ctx.fillRect(x, -20, 0.19, 11)
  }
  if (year !== 2026) {
    for (const side of [-1, 1]) {
      const z = side * 9.42
      const shade = ctx.createLinearGradient(0, z, 0, z + side * 3.74)
      shade.addColorStop(0, '#49331a6b')
      shade.addColorStop(0.22, '#49331a2c')
      shade.addColorStop(1, '#49331a00')
      ctx.fillStyle = shade
      ctx.fillRect(-31, z, 62, side * 3.74)
    }
  }
  // Fine variation stays on a single sheet, so the paths cannot Z-fight.
  let state = 71
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  for (let j = 0; j < 18000; j++) {
    ctx.fillStyle = j % 2 ? '#87673a19' : '#fff3ca21'
    ctx.fillRect(random() * 70 - 35, random() * 74 - 20, random() * 0.36, 0.13)
  }
  const map = new T.CanvasTexture(field)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

function plate(b, year, data, grade) {
  // Only the surveyed ground changes across the width of the site.
  const sheet = new T.PlaneGeometry(70, 74, year === 2026 ? 140 : 1, 148)
  sheet.rotateX(-Math.PI / 2)
  sheet.translate(0, 0, 17)
  const pos = sheet.getAttribute('position')
  for (let j = 0; j < pos.count; j++) pos.setY(j, grade(pos.getX(j), pos.getZ(j)))
  sheet.computeVertexNormals()
  b.mesh(sheet, new T.MeshLambertMaterial({ map: groundPaint(year, data) }), false)
  const corners = [
    [-35, -20],
    [35, -20],
    [35, 54],
    [-35, 54],
  ]
  for (let j = 0; j < 4; j++) {
    const [x, z] = corners[j],
      [X, Z] = corners[(j + 1) % 4]
    const steps = Math.hypot(X - x, Z - z) * 2
    function p(i, y) {
      const u = x + ((X - x) * i) / steps,
        v = z + ((Z - z) * i) / steps
      return [u, y ?? grade(u, v), v]
    }
    for (let i = 0; i < steps; i++) b.quad(p(i), p(i + 1), p(i + 1, -5), p(i, -5), '#936c4a')
  }
  b.box(0, -5.14, 17, 70.27, 0.39, 74.27, '#b78556')
  b.box(0, -5.61, 17, 70.68, 0.59, 74.68, '#514430')
}

// Reuse the campus sprays at miniature scale. All trees in one view share
// one independent texture and a single static draw, with no wind uniforms.
function leaves(b) {
  let seed = 521
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const cards = leafGeometry(0, random)
  const map = typeof document === 'undefined' ? null : new T.CanvasTexture(spray(0, random, false))
  if (map) map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshLambertMaterial({
    map,
    alphaTest: 0.39,
    vertexColors: true,
    side: T.DoubleSide,
  })
  return b.foliage(cards, material)
}

function tree(b, x, y, z, h, r, seed, citrus = false) {
  const trunk = h * 0.586
  b.cyl(x, y + trunk / 2 - 0.13, z, 0.017 * h, trunk + 0.29, '#624c36')
  for (let j = 0; j < 7; j++) {
    const theta = j * 2.39 + seed
    const u = x + r * 0.612 * cos(theta),
      v = z + r * 0.612 * sin(theta)
    const Y = y + h * (0.648 + 0.098 * cos(theta * 3))
    b.beam([x, y + 0.303 * h, z], [u, Y, v], 0.012 * h, '#645345', 0.015 * h, true)
    b.beam(
      [x, y + 0.013 * h, z],
      [x + 0.062 * h * cos(theta), y - 0.064 * h, z + 0.062 * h * sin(theta)],
      0.0093 * h,
      '#68513e',
      0.013 * h,
      true,
    )
    if (citrus)
      b.leaf(u + 0.93 * cos(theta), Y - 0.091, v + 0.93 * sin(theta), 0.117, 0.13, 0.117, '#da8328')
  }
  b.sprays(x, y, z, 3.1 * r, h, 3.16 * r, citrus ? '#d9e8ae' : '#ffffff', seed)
  b.sprays(x, y, z, 3.08 * r, h * 0.969, 3.27 * r, '#e1e9c6', seed + 1.59)
  b.sprays(x, y, z, 2.6 * r, h * 0.92, 2.86 * r, '#c9dbac', seed + 0.42)
}

function standard(b, x, y, z, h) {
  b.cyl(x, y + h / 2, z, 0.085, h, '#f4ead4')
  b.cyl(x, y + 0.221, z, 0.381, 0.56, '#958575')
  b.oval(x, y + h + 0.063, z, 0.173, 0.207, 0.173, '#caa25e')
  const at = (u, v) => [
    x + u,
    y + h - 0.19 - v - 0.074 * u + 0.104 * sin(2 * u),
    z + 0.236 * sin(2 * u + v * 0.278),
  ]
  for (let j = 0; j < 13; j++)
    for (let k = 0; k < 16; k++) {
      const point = (n, i) => at(n * 0.201, i * 0.132)
      b.quad(
        point(k, j),
        point(k + 1, j),
        point(k + 1, j + 1),
        point(k, j + 1),
        k < 7 && j < 7 ? '#384662' : j % 2 ? '#ffeedd' : '#a63830',
      )
    }
}

function early(b, trees, year) {
  if (year === 1910) {
    // Leave the sparse, unlandscaped west foreground open.
    for (const side of [-1, 1])
      for (let j = 0; j < 6; j++)
        for (const z of [-14.1, -18.71]) {
          tree(trees, side * (6.8 + 4.79 * j), -3.8, z, 4.04 + 0.34 * sin(j), 1.87, j * side, true)
        }
  } else {
    standard(b, 22.3, 0, 35.16, 14.8)
    for (const [x, z, h, r] of [
      [-25, 14, 12, 4.62],
      [-16.46, 15, 10, 5.72],
      [16, 14.67, 13.39, 5.21],
      [25, 15.1, 14, 5.371],
      [-14.72, 38.4, 7.41, 2.91],
      [9.74, 37.15, 6.35, 2.397],
      [-24.2, 42.9, 10, 4.65],
    ])
      tree(trees, x, 0, z, h, r, x)
  }
  hall(b, year)
}

function garden(b, trees, data, ground) {
  const ring = pondRing(data)
  const base = 1.33
  const adapt = {
    quad: (a, c, d, e, ...args) =>
      b.quad(sitePoint(...a), sitePoint(...c), sitePoint(...d), sitePoint(...e), ...args),
    cyl: (x, y, z, ...args) => b.cyl(...sitePoint(x, y, z), ...args),
  }
  if (ring) {
    const contour = ring.map(([x, z]) => new T.Vector2(x, z))
    const at = (i) => sitePoint(ring[i][0], pondLevel(ring[i][0]), ring[i][1])
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(contour, []))
      b.triangle(at(i), at(j), at(k), '#3e7f7d')
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [X, Z] = ring[(i + 1) % ring.length]
      const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.77)
      for (let j = 0; j < n; j++) {
        const u = x + ((X - x) * j) / n,
          v = z + ((Z - z) * j) / n
        if (pondDeck(u, v, 0.84) != null) continue
        const r = 0.58 + 0.27 * cos(i * 3.57 + j * 1.64)
        b.leaf(
          ...sitePoint(u, pondLevel(u) + 0.035, v),
          r,
          0.72 * r,
          0.93 * r,
          i % 2 ? '#918574' : '#817566',
          i * j,
        )
      }
    }
    pondBridges(adapt)
  }
  gardenCanopy.forEach(([x, z, type, h, , , , spread], i) => {
    const r = (type === 0 ? 0.251 : 0.292) * h * spread
    tree(trees, ...sitePoint(x, ground(x, z), z), h, r, i)
  })
  b.box(...sitePoint(-21.54, base, 92.25), 15.63, 0.096, 18.99, '#507f88')
  for (const z of [84.29, 100.2])
    b.box(...sitePoint(-21.54, base + 0.071, z), 0.392, 0.176, 19.52, '#f4dfbf')
  for (const x of [-30.99, -11.92])
    b.box(...sitePoint(x, base + 0.071, 92.25), 15.64, 0.176, 0.398, '#f4dfbf')
  standard(b, ...sitePoint(-12, base, 91.74), 13.65)
  b.cyl(...sitePoint(-11.52, base + 0.062, 91.74), 2, 0.229, '#dfd3bc')
  sculpture(adapt, base)
  b.oval(...sitePoint(28.59, ground(28.59, 90.45) + 0.34, 90.45), 0.77, 0.89, 0.69, '#beaa93')
}

export function buildEra(year, data, ground) {
  const b = miniature()
  const trees = miniature()
  trees.sprays = leaves(trees)
  const grade = year === 2026 ? (x, z) => ground(...campus(x, z)) : historicGrade
  plate(b, year, data, grade)
  if (year === 2026) garden(b, trees, data, ground)
  else early(b, trees, year)
  const model = b.finish()
  const grove = trees.finish()
  for (const m of grove.children) m.userData.trees = true
  model.add(...grove.children)
  return model
}
