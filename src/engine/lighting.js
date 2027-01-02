import * as T from 'three'

// The batch builder identifies materials by their authored swatches.
const bulbs = new Set([
  '#e7c98f', '#d9bd82', // Bridge and Linde doorway lanterns
  '#ecd2a0', '#eac795', // Dabney court and north sconces
  '#e8dfc6', // Wilson median lamp
  '#ead7ae', // Chen lane lamps
  '#ead9a6', // Olive lab bollards
  '#eedba7', // Hill house porches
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

const keyWeights = [17.19, 73.21, 41.37, 29.53, 53.11]
function draw(keys) {
  let sum = 0
  for (let i = 0; i < keys.length; i++) sum += keys[i] * keyWeights[i]
  const seed = Math.sin(sum) * 43758.545
  return seed - Math.floor(seed)
}
const lit = (f) => (f < 0.61 ? 0 : 0.38 + (f - 0.61) * 1.2)
// One draw for a whole opening, so all of its panes and leaves agree. Pass it
// as the room value of every piece. The keys are a position or the numbers
// which tell the opening apart.
export const roomGlow = (...keys) => lit(draw(keys))

// Stable across frames and detail changes. An opening too large for one
// switch asks the glazing shader for a grid of rooms spread over it. The
// value is -1 - (rooms - 1 + 32 * (floors - 1) + 256 * seed), a whole number
// which a half float keeps exactly. Panes without corner coordinates fall
// back to a world grid.
export function windowGlow(x, y, z, w, h) {
  if (h < 0.38 || w < 0.24) return 0
  const f = draw([x, y, z])
  if (w <= 4.8 && !(h > 5 && w > 1)) return lit(f)
  const rooms = Math.max(1, Math.min(32, Math.round(w / 3.4)))
  const floors = h > 5 ? Math.max(1, Math.min(8, Math.round(h / 3.85))) : 1
  if (rooms === 1 && floors === 1) return lit(f)
  return roomGrid(rooms, floors, Math.floor(8 * f))
}
// Up to 32 rooms across and 8 floors up. The seed, 0 to 7, tells apart
// openings of the same shape.
export const roomGrid = (rooms, floors, seed) =>
  -1 - (rooms - 1) - 32 * (floors - 1) - 256 * (seed & 7)

// Pieces side by side or stacked, no further apart than a mullion or transom
// bar and no larger together than one room, are one opening.
const mullion = 0.22,
  opening = 3.6
const touches = (gap) => gap > -0.05 && gap <= mullion
const same = (a, b) => Math.abs(a - b) < 0.12

// Remembers the last few openings of a batch, so that a second leaf or light
// takes the value drawn for the first. tx,tz is the direction along the wall.
export function openingMemory() {
  const recent = []
  return (glow, x, y, z, tx, tz, w, h) => {
    if (glow < 0 || w < 0.24 || h < 0.38) return glow
    const bottom = y - h / 2,
      top = y + h / 2
    for (const o of recent) {
      const dx = x - o.x,
        dz = z - o.z
      if (Math.abs(tx * o.tz - tz * o.tx) > 0.02 || Math.abs(dz * o.tx - dx * o.tz) > 0.1)
        continue
      const along = dx * o.tx + dz * o.tz,
        left = Math.min(o.left, along - w / 2),
        right = Math.max(o.right, along + w / 2),
        low = Math.min(o.bottom, bottom),
        high = Math.max(o.top, top)
      const beside =
        same(bottom, o.bottom) && same(top, o.top) && right - left <= opening &&
        touches(Math.max(along - w / 2 - o.right, o.left - along - w / 2))
      const stacked =
        same(along - w / 2, o.left) && same(along + w / 2, o.right) && high - low <= opening &&
        touches(Math.max(bottom - o.top, o.bottom - top))
      // A door light set into a glazed sheet belongs to the sheet.
      const inside = left === o.left && right === o.right && low === o.bottom && high === o.top
      if (!beside && !stacked && !inside) continue
      Object.assign(o, { left, right, bottom: low, top: high })
      return o.glow
    }
    recent.unshift({ x, z, tx, tz, left: -w / 2, right: w / 2, bottom, top, glow })
    if (recent.length > 8) recent.pop()
    return glow
  }
}

// Red stores intensity. Green stores the highest receiver below the bulbs,
// in 20 cm increments. Filter visibility at each height independently so an
// edge between levels doesn't produce a band of phantom heights. Blue stores
// the height of the strongest bulb for surfaces with no receiver height, and
// alpha marks the texels which have one. The texture covers only the lit
// window of a grid over the 2 km square. poolsWindow is its first texel and
// the grid size.
export const poolShader = `
uniform sampler2D poolsMap;
uniform vec3 poolsWindow;
vec3 poolColor(vec3 point) {
  if (point.z>451. && point.x> -207. && point.x< -25.) return vec3(.824,.904,1.);
  // Cooler downlights over the covered walkway at the astronomy lobby.
  vec2 d=abs(point.xz-vec2(-66.7,227.95));
  float cool=1.-smoothstep(0.,1.47,max(d.x-12.3,d.y-3.21));
  // A soft amber, so that brick under a lamp doesn't turn saturated orange.
  return mix(vec3(1.1,.74,.42),vec3(.735,.853,.89),cool);
}
float poolLight(vec3 point, out vec2 gradient) {
  gradient=vec2(0.);
  vec2 at=(.5+point.xz*vec2(.0005,-.0005))*poolsWindow.z-poolsWindow.xy;
  ivec2 size=textureSize(poolsMap,0);
  ivec2 center=ivec2(floor(at));
  if(any(lessThan(center,ivec2(0))) || any(greaterThanEqual(center,size)))return 0.;
  // Quadratic B-spline centered on the nearest texel. At a cell boundary
  // the departing tap reaches zero and the two shared taps each weigh .5.
  vec2 d=fract(at)-.5;
  vec2 w[3];
  w[0]=.5*(.5-d)*(.5-d);
  w[1]=.75-d*d;
  w[2]=.5*(.5+d)*(.5+d);
  // Differentiate the same weights to estimate the direction of the
  // nearest light without another lookup or a discontinuity at cell edges.
  vec2 dw[3];
  dw[0]=d-.5;
  dw[1]=-2.*d;
  dw[2]=d+.5;
  float light=0.;
  for(int j=0;j<3;j++)for(int i=0;i<3;i++){
    ivec2 p=clamp(center+ivec2(i-1,j-1),ivec2(0),size-1);
    vec2 tap=texelFetch(poolsMap,p,0).rg;
    // Use raw intensity for direction so a step in receiver height
    // cannot create a false highlight at the edge of a table.
    gradient+=tap.r*vec2(dw[i].x*w[j].y,w[i].x*dw[j].y);
    float gap=abs(point.y-(tap.g*51.-20.));
    light+=w[i].x*w[j].y*tap.r*(1.-smoothstep(.18,.39,gap));
  }
  gradient*=vec2(.0005,-.0005)*poolsWindow.z;
  return light;
}
float poolLight(vec3 point){
  vec2 gradient;
  return poolLight(point,gradient);
}
vec3 litSurface(vec3 point, vec3 baseN, vec3 n, vec2 response, vec3 albedo, float wet){
  vec2 gradient;
  float pool=poolLight(point,gradient);
  if(pool<=0.) return vec3(0.);
  // Recover a shallow light angle at the edge of the falloff. Preserve
  // the baked illumination of a flat surface, including its height mask.
  vec3 L=normalize(vec3(gradient.x,max(.12,pool)*.68,gradient.y));
  float relief=clamp(dot(n-baseN,L),-.45,.45);
  vec3 H=normalize(L+normalize(cameraPosition-point));
  float shine=response.x*pow(max(0.,dot(n,H)),response.y*(1.+wet));
  return pool*poolColor(point)*(albedo*(1.+relief)+shine*(1.+6.*wet));
}
// Walls and ceilings fade with the rise to the bulb instead. Four bilinear
// taps half a texel apart filter the intensity, and their differences stay
// continuous, so they also point towards the lamp. The rim of the map is
// dark, which covers every point outside it.
vec3 litWall(vec3 point, vec3 baseN, vec3 n, vec3 albedo){
  // Read a little in front of the face, away from any lamp behind it.
  vec2 at=(.5+(point.xz+.25*baseN.xz)*vec2(.0005,-.0005))*poolsWindow.z-poolsWindow.xy;
  vec2 texel=1./vec2(textureSize(poolsMap,0));
  vec4 a=textureLod(poolsMap,(at+vec2(-.5,-.5))*texel,0.);
  vec4 b=textureLod(poolsMap,(at+vec2(.5,-.5))*texel,0.);
  vec4 c=textureLod(poolsMap,(at+vec2(-.5,.5))*texel,0.);
  vec4 d=textureLod(poolsMap,(at+vec2(.5,.5))*texel,0.);
  vec4 s=.25*(a+b+c+d);
  if(s.r<=0.) return vec3(0.);
  float rise=s.b/s.a*51.-20.-point.y;
  float under=smoothstep(.3,.8,-baseN.y);
  // A lantern washes a storey of wall below it and a little above. Its
  // light climbs further to the ceiling of a porch.
  float reach=(1.-smoothstep(mix(.5,1.5,under),mix(2.4,4.5,under),-rise))
    *(1.-smoothstep(3.4,6.5,rise));
  if(reach<=0.) return vec3(0.);
  vec2 toward=vec2(b.r+d.r-a.r-c.r,a.r+b.r-c.r-d.r);
  // Invert the baked falloff to find how far off the bulb stands, for a
  // typical footprint of 5.5 m.
  float q=min(1.,s.r*1.39),m=1.+1.5*q;
  float t=m-sqrt(m*m-1.+q);
  float run=max(.3,5.5*sqrt(t));
  // One lamp alone would slope this steeply across a texel each way. Two
  // lamps which cancel leave a weaker slope, and so a shorter vector.
  float slope=sqrt(t)*(1.-t)*(5.+3.*t)/((1.+3.*t)*(1.+3.*t))*1060./poolsWindow.z;
  vec2 way=toward/max(max(length(toward),slope),.02);
  vec3 L=normalize(vec3(way.x*run,rise,way.y*run+.0001));
  // A wall carries its own lantern, whose bulb stands about level with the
  // face. Only the strongest bulb is stored, and a pendant recessed in a
  // doorway must not darken the front above it, so go dark only where the
  // bulb is well behind the face.
  float facing=dot(baseN.xz,way);
  float side=smoothstep(-2.,-.9,facing*run)*(.6+.4*clamp(facing,0.,1.));
  float face=mix(side,clamp(dot(baseN,L)+.25,0.,1.),under);
  float relief=clamp(dot(n-baseN,L),-.45,.45);
  return s.r*reach*face*(1.+relief)*poolColor(point)*albedo;
}
`
// The uniforms of the night light map, shared by every material that reads it.
export const poolSource = () => ({ value: null, window: { value: new T.Vector3() } })
export function poolUniforms(shader, pools) {
  shader.uniforms.poolsMap = pools
  shader.uniforms.poolsWindow = pools.window
}
// The campus has one light map and one dusk switch.
export const lamps = { pools: poolSource(), night: { value: 0 } }

// Foliage and parked cars are instanced and have no receiver height. One
// filtered read per vertex fades each of them with the rise to the bulb.
const lampVertex = `
uniform float lampNight;
varying vec3 lampLight;
vec3 lampAt(vec3 point){
  vec2 at=(.5+point.xz*vec2(.0005,-.0005))*poolsWindow.z-poolsWindow.xy;
  vec4 s=textureLod(poolsMap,at/vec2(textureSize(poolsMap,0)),0.);
  if(s.r<=0.) return vec3(0.);
  float rise=s.b/s.a*51.-20.-point.y;
  float reach=(1.-smoothstep(.5,2.6,-rise))*(1.-smoothstep(3.4,6.5,rise));
  return s.r*reach*poolColor(point);
}
`
export function lampGlow(shader) {
  poolUniforms(shader, lamps.pools)
  shader.uniforms.lampNight = lamps.night
  shader.vertexShader = poolShader + lampVertex + shader.vertexShader.replace(
    '#include <project_vertex>',
    `#include <project_vertex>
    vec4 lampPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      lampPoint=instanceMatrix*lampPoint;
    #endif
    lampLight=lampNight>0. ? lampNight*lampAt((modelMatrix*lampPoint).xyz) : vec3(0.);`,
  )
  shader.fragmentShader = 'varying vec3 lampLight;\n' + shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight+=lampLight*diffuseColor.rgb;\n#include <opaque_fragment>',
  )
}
// Unlit lettering, signs and spray would stay day-bright at night. Dim them
// with the dusk switch, and let a lamp within reach give some light back.
export function dimAtNight(material) {
  const draw = material.onBeforeCompile,
    key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader, renderer) => {
    draw.call(material, shader, renderer)
    shader.fragmentShader = 'uniform float lampNight;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight*=mix(1.,.2,lampNight);\n#include <opaque_fragment>',
    )
    lampGlow(shader)
  }
  material.customProgramCacheKey = () => 'dusk ' + key
  return material
}
const encode = (y) => Math.max(1, Math.min(255, Math.round((y + 20) * 5)))

// Project static triangles once at load time. Ignore thin trim and steep
// walls, and keep overhead canopies out of the light footprint. `unlit` lists
// vertex ranges of lamp fittings, which hang below their own bulbs.
function receivers({ p, count, unlit }, pixels, ceiling, area, mid, scale) {
  const { i0, j0, width, height } = area
  // Each fitting excludes a run of vertices. Advance once per run
  // instead of searching every fitting for every triangle on campus.
  const skip = unlit?.slice().sort((a,b) => a[0] - b[0])
  let next = 0
  for (let i = 0; i < count * 3; i += 9) {
    if (skip) {
      while (next < skip.length && i >= skip[next][1] * 3) next++
      if (next < skip.length && i >= skip[next][0] * 3) continue
    }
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
        if (h < ceiling[k] && h > pixels[k * 4 + 1]) pixels[k * 4 + 1] = h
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

// A shrub close to a fixture must stay in the batch that both writes
// receiver heights and samples the lamp map at night. A fragment within
// 1.5 texels on either axis can still see a lit tap of the quadratic filter.
export function lampReach(fixtures, ground, compact) {
  const n = compact ? 2048 : 4096
  const scale = n/2000, cells = new Map()
  const tile = v => Math.floor(v/16)
  for (const {x,z,r} of footprints(fixtures,ground,n,scale)) {
    const reach = (r + 1.5*Math.SQRT2)/scale
    const spot = { x,z,reach }
    for (let i=tile(x-reach);i<=tile(x+reach);i++) {
      for (let j=tile(z-reach);j<=tile(z+reach);j++) {
        const key = i*1024+j
        if (!cells.has(key)) cells.set(key,[])
        cells.get(key).push(spot)
      }
    }
  }
  return (x,z,radius) => {
    for (let i=tile(x-radius);i<=tile(x+radius);i++) {
      for (let j=tile(z-radius);j<=tile(z+radius);j++) {
        const list = cells.get(i*1024+j)
        if (!list) continue
        for (const spot of list)
          if ((x-spot.x)**2 + (z-spot.z)**2 <= (radius+spot.reach)**2) return true
      }
    }
    return false
  }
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
    pixels = new Uint8Array(4 * width * height),
    ceiling = new Uint8Array(width * height),
    strongest = new Uint8Array(width * height)
  // Keep the height of the bulb which gives a texel the most light.
  function record(k, strength, y) {
    const bulb = encode(y)
    if (strength < strongest[k] || (strength === strongest[k] && bulb < pixels[4 * k + 2])) return
    strongest[k] = strength
    pixels[4 * k + 2] = bulb
    pixels[4 * k + 3] = 255
  }
  for (const { x, y, z, beam, power, r, u, v } of lit) {
    for (let j = Math.ceil(v - r); j <= v + r; j++) {
      for (let i = Math.ceil(u - r); i <= u + r; i++) {
        const t = ((i - u) ** 2 + (j - v) ** 2) / (r * r)
        if (t >= 1) continue
        const k = (j - j0) * width + i - i0
        if (!ceiling[k])
          pixels[4 * k + 1] = encode(
            ground(x + (i - u) / scale, z - (j - v) / scale),
          )
        ceiling[k] = Math.max(ceiling[k], encode(y - 0.32))
        if (beam) {
          // Floodlights are aimed at distinct points on the grass.
          // Blend the overlapping throws in the same RG light map.
          const added = Math.round(255*power*(1-t)**2)
          pixels[4*k]=Math.min(214,pixels[4*k]+added)
          record(k, Math.min(255, added), y)
          continue
        }
        const strength = (183 * (1 - t) ** 2) / (1 + 3 * t)
        // A cluster of bulbs on one pendant gives a single pool of light.
        pixels[4 * k] = Math.max(pixels[4 * k], Math.round(strength))
        record(k, Math.round(strength), y)
      }
    }
  }
  for (const batch of batches)
    receivers(batch, pixels, ceiling, area, n / 2 - 0.5, scale)
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat)
  map.userData.window = new T.Vector3(i0, j0, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
