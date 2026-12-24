import * as T from 'three'

// The batch builder identifies materials by their authored swatches.
const bulbs = new Set([
  '#f9f3da',
  '#f7efd9',
  '#fff3d4',
  '#fff8cf',
  '#fff0bc',
  '#ffe0a4',
  '#ffedc3',
  '#fff6c7',
  '#fff6ca',
  '#f8edce',
  '#aed3ce',
  '#ffebc0',
  '#ffe8ac',
  '#fff4cc',
  '#ffe0a1',
  '#fff2d7',
  '#ffe2a0',
  '#fffae3',
  '#fff1c8',
  '#fff4d5',
  '#ffd696',
  '#ffd698',
  '#fff1cc',
  '#fff6de',
  '#ffedc7',
  '#fff2cd',
  '#ffe4a8',
  '#fff2ca',
  '#fff6da',
  '#fff3cf',
  '#ffdda0',
])
// Non-negative lamp values are amber fixture emission. -1 selects a
// per-room window mask. Lower values light masonry with a neutral fixture
// while keeping its authored material color. No extra vertex attribute.
export const neutralWash = (strength) => -1 - Math.max(0, strength)
export const isBulb = (color) => bulbs.has(color)

// Stable across frames and detail changes. Large curtain walls use a
// per-room mask in the glazing shader instead of one switch per wall.
export function windowGlow(x, y, z, w, h) {
  if (h < 0.38 || w < 0.24) return 0
  if (w > 4.8 || (h > 5 && w > 1)) return -1
  const seed = Math.sin(x * 17.19 + y * 73.21 + z * 41.37) * 43758.545
  const f = seed - Math.floor(seed)
  return f < 0.61 ? 0 : 0.38 + (f - 0.61) * 1.2
}

// Red stores intensity. Green stores the highest receiver below the bulbs,
// in 20 cm increments. Use nearest height and filtered intensity so an edge
// between two levels doesn't produce a band of phantom heights. The texture
// covers only the lit window of a grid over the 2 km square. poolsWindow is
// its first texel and the grid size.
export const poolShader = `
uniform sampler2D poolsMap;
uniform vec3 poolsWindow;
vec3 poolColor(vec3 point) {
  if (point.z>451. && point.x> -207. && point.x< -25.) return vec3(.824,.904,1.);
  // Cooler downlights over the covered walkway at the astronomy lobby.
  vec2 d=abs(point.xz-vec2(-66.7,227.95));
  float cool=1.-smoothstep(0.,1.47,max(d.x-12.3,d.y-3.21));
  return mix(vec3(1.26,.68,.26),vec3(.735,.853,.89),cool);
}
float poolLight(vec3 point) {
  vec2 at=(.5+point.xz*vec2(.0005,-.0005))*poolsWindow.z-poolsWindow.xy;
  vec2 size=vec2(textureSize(poolsMap,0));
  // The window has a dark rim, so clamping outside it stays dark.
  ivec2 pixel=ivec2(clamp(floor(at),vec2(0.),size-1.));
  float y=texelFetch(poolsMap,pixel,0).g*51.-20.;
  return texture2D(poolsMap,at/size).r*(1.-smoothstep(.18,.39,abs(point.y-y)));
}
`
// The uniforms of the night light map, shared by every material that reads it.
export const poolSource = () => ({ value: null, window: { value: new T.Vector3() } })
export function poolUniforms(shader, pools) {
  shader.uniforms.poolsMap = pools
  shader.uniforms.poolsWindow = pools.window
}
const encode = (y) => Math.max(1, Math.min(255, Math.round((y + 20) * 5)))

// Project static triangles once at load time. Ignore thin trim and steep
// walls, and keep overhead canopies out of the light footprint. `unlit` lists
// vertex ranges of lamp fittings, which hang below their own bulbs.
function receivers({ p, count, unlit }, pixels, ceiling, area, mid, scale) {
  const { i0, j0, width, height } = area
  for (let i = 0; i < count * 3; i += 9) {
    if (unlit?.some(([from, to]) => i >= from * 3 && i < to * 3)) continue
    const x = p[i],
      z = p[i + 2],
      dx = p[i + 3] - x,
      dz = p[i + 5] - z,
      ex = p[i + 6] - x,
      ez = p[i + 8] - z,
      area = dx * ez - dz * ex
    if (Math.abs(area) < 0.024) continue
    const y = p[i + 1],
      dy = p[i + 4] - y,
      ey = p[i + 7] - y
    if ((dy * ez - dz * ey) ** 2 + (dx * ey - dy * ex) ** 2 > 3 * area * area)
      continue
    const u = mid + x * scale,
      v = mid - z * scale
    const left = Math.max(i0, Math.ceil(u + scale * Math.min(0, dx, ex))),
      right = Math.min(i0 + width - 1, u + scale * Math.max(0, dx, ex)),
      bottom = Math.min(j0 + height - 1, v - scale * Math.min(0, dz, ez))
    for (
      let j = Math.max(j0, Math.ceil(v - scale * Math.max(0, dz, ez)));
      j <= bottom;
      j++
    ) {
      for (let a = left; a <= right; a++) {
        const k = (j - j0) * width + a - i0
        if (!ceiling[k]) continue
        const b = ((a - u) * ez - (v - j) * ex) / (area * scale),
          c = ((v - j) * dx - (a - u) * dz) / (area * scale)
        if (b < 0 || c < 0 || b + c > 1) continue
        const h = encode(y + b * dy + c * ey)
        if (h < ceiling[k] && h > pixels[k * 2 + 1]) pixels[k * 2 + 1] = h
      }
    }
  }
}

// The texels each fixture above the ground can reach, on the full grid.
function footprints(fixtures, ground, n, scale) {
  const lit = []
  for (const [x, y, z, beam, power] of fixtures) {
    const height = y - ground(x, z)
    if (height < 0.05) continue
    const r = (beam ?? Math.min(6.8, 1.55 + height * 1.26)) * scale
    const u = n / 2 + x * scale - 0.5,
      v = n / 2 - z * scale - 0.5
    lit.push({ x, y, z, beam, power, r, u, v })
  }
  return lit
}

// The rectangle of the grid around all footprints, with one dark texel more
// on every side.
function litWindow(lit) {
  if (!lit.length) return { i0: 0, j0: 0, width: 1, height: 1 }
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
  for (const { u, v, r } of lit) {
    left = Math.min(left, Math.ceil(u - r))
    top = Math.min(top, Math.ceil(v - r))
    right = Math.max(right, Math.floor(u + r))
    bottom = Math.max(bottom, Math.floor(v + r))
  }
  return { i0: left - 1, j0: top - 1, width: right - left + 3, height: bottom - top + 3 }
}

export function lightMap(fixtures, ground, batches = [], compact = false) {
  // Use the compact terrain's texel density on memory-limited devices.
  const n = compact ? 2048 : 4096,
    scale = n / 2000,
    lit = footprints(fixtures, ground, n, scale),
    area = litWindow(lit),
    { i0, j0, width, height } = area,
    pixels = new Uint8Array(2 * width * height),
    ceiling = new Uint8Array(width * height)
  for (const { x, y, z, beam, power, r, u, v } of lit) {
    for (let j = Math.ceil(v - r); j <= v + r; j++) {
      for (let i = Math.ceil(u - r); i <= u + r; i++) {
        const t = ((i - u) ** 2 + (j - v) ** 2) / (r * r)
        if (t >= 1) continue
        const k = (j - j0) * width + i - i0
        if (!ceiling[k])
          pixels[2 * k + 1] = encode(
            ground(x + (i - u) / scale, z - (j - v) / scale),
          )
        ceiling[k] = Math.max(ceiling[k], encode(y - 0.32))
        if (beam) {
          // Floodlights are aimed at distinct points on the grass.
          // Blend the overlapping throws in the same RG light map.
          pixels[2*k]=Math.min(214,pixels[2*k]+Math.round(255*power*(1-t)**2))
          continue
        }
        const strength = (183 * (1 - t) ** 2) / (1 + 3 * t)
        // A cluster of bulbs on one pendant gives a single pool of light.
        pixels[2 * k] = Math.max(pixels[2 * k], Math.round(strength))
      }
    }
  }
  for (const batch of batches)
    receivers(batch, pixels, ceiling, area, n / 2 - 0.5, scale)
  const map = new T.DataTexture(pixels, width, height, T.RGFormat)
  map.userData.window = new T.Vector3(i0, j0, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
