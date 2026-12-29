// Wilson Avenue. Rectify the GIS footprint against USGS LA B23 roof
// breaks. Heights include coping, in scene metres (not above local grade).
// A low perimeter screen encloses the recessed parts of the service yard.
export const wings = {
  north: [-232.08, 249.88, -216.67, 260.02, 2.32],
  link: [-229.2, 260.02, -216.67, 262.32, 2.32],
  high: [-230.33, 262.32, -205.96, 301.91, 6.77],
  head: [-216.67, 254.13, -205.96, 262.32, 6.77],
  annex: [-233.96, 287.85, -230.33, 297.3, 0.87],
  return: [-232.3, 297.3, -230.33, 301.91, 0.82],
  yard: [-232.26, 301.91, -214.17, 318.27, 0.65],
  side: [-214.17, 301.91, -205.96, 318.27, 2.15],
  middle: [-228.42, 318.27, -212.21, 351.45, 3.96],
  screen: [-232.06, 318.27, -228.42, 351.45, 0.52],
  east: [-212.21, 318.27, -204.53, 330.07, 4.41],
  low: [-212.21, 330.07, -204.53, 336.22, 1.35],
  south: [-231.64, 351.45, -212.21, 356.25, 0.47],
}
export const hatches = [
  [-210.54, 256.62, -207.64, 259.17, 7.65],
  [-210.54, 264.75, -207.64, 267.3, 7.67],
]
export const housings = [
  [-226.9, 323.9, -222.15, 329.89, 6.49],
  [-226.54, 333.35, -221.66, 340.08, 7.85],
  [-225.81, 342.36, -222.34, 346.14, 5.8],
]
export const tower = [-229.62, 356.25, -211.48, 386.13, 7.62]
export const canopy = [-232.29, 355.12, -208.74, 388.65, 7.62, 6.54]
// Conservative cap over the open wells. No fly-through between the trusses.
const sections = [...Object.values(wings), ...housings, ...hatches, tower, canopy]
export const utility = {
  deck: wings.high[4],
  limits: [-233.96, 249.88, -204.53, 388.65],
  peak: Math.max(...sections.map((s) => s[4])),
}

export function plantRoof(x, z, eye = Infinity) {
  let roof = -Infinity
  for (const [l, t, r, d, y, base = -Infinity] of sections) {
    if (x >= l && x <= r && z >= t && z <= d && eye >= base && y > roof) roof = y
  }
  return roof
}

// Clip once per solid so even a grazing ray through the eave is caught.
// Reusing the ground outline would hide labels below the projecting rim.
export function crossesPlant(eye, dx, dy, dz, start, end) {
  return crossesSections(sections, eye, dx, dy, dz, start, end)
}

export function crossesSections(sections, eye, dx, dy, dz, start, end) {
  let a, b
  function clip(p, v, l, h) {
    if (!v) return p >= l && p <= h
    const u = (l - p) / v,
      w = (h - p) / v
    a = Math.max(a, Math.min(u, w))
    b = Math.min(b, Math.max(u, w))
    return a < b
  }
  for (const [l, t, r, d, y, base = -Infinity] of sections) {
    a = start
    b = end
    if (clip(eye.z, dz, t, d) && clip(eye.x, dx, l, r) && clip(eye.y, dy, base, y + 0.45))
      return true
  }
  return false
}
