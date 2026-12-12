import * as T from 'three'

// Four tileable material channels, generated once. All scales are in metres.
// R exposed aggregate, G individual grass blades, B dust, A low-frequency wear.
let cache
export function grain() {
  if (cache) return cache
  const N = 512,
    count = N * N,
    pix = new Uint8ClampedArray(count * 4)
  let seed = 95131
  function rand() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647
  }
  const values = Float32Array.from({ length: count }, () => rand() - 0.5)
  function smooth(x) {
    return x * x * (3 - 2 * x)
  }
  function noise(x, y, d) {
    const u = (x / d) | 0,
      v = (y / d) | 0,
      a = smooth(x / d - u),
      b = smooth(y / d - v),
      mask = N / d - 1
    const at = (dx, dy) => values[((u + dx) & mask) + ((v + dy) & mask) * N]
    return (
      (at(0, 0) * (1 - a) + at(1, 0) * a) * (1 - b) +
      (at(0, 1) * (1 - a) + at(1, 1) * a) * b
    )
  }
  for (let x = 0; x < N; x++)
    for (let y = 0; y < N; y++) {
      const i = 4 * (x + y * N)
      const a = noise(x, y, 2),
        b = noise(x, y, 4),
        c = noise(x, y, 8),
        d = noise(x, y, 16)
      const cloud =
        0.53 * noise(x, y, 64) +
        0.28 * noise(x, y, 32) +
        0.21 * d +
        0.135 * c +
        0.095 * b +
        0.049 * a
      pix[i] =
        131 +
        31 * b +
        27 * a +
        24 * c +
        11 * d +
        73 * values[i >> 2] -
        (a + 0.53 * b > 0.46 ? 72 : 0)
      pix[i + 1] = 63 + rand() * 49
      pix[i + 2] = rand() * 255
      pix[i + 3] = 128 + 257 * cloud
    }
  for (let i = 0; i < 42000; i++) {
    const x = rand() * N,
      y = rand() * N,
      t = rand() * 6.28
    const dx = Math.cos(t),
      dy = Math.sin(t),
      len = 3 + rand() * 16,
      lum = 50 + rand() * 133
    for (let j = 0; j < len; j++) {
      const X = x + j * dx + 0.012 * j * j * dy,
        Y = y + j * dy - 0.012 * j * j * dx
      const l = 4 * ((X & 511) + 512 * (Y & 511)) + 1
      pix[l] = lum + (51 * j) / len
      if (j < 0.48 * len) pix[(l + 4) % (4 * count)] = lum * 0.89
    }
  }
  cache = new T.DataTexture(new Uint8Array(pix.buffer), N, N, T.RGBAFormat)
  cache.wrapS = cache.wrapT = T.RepeatWrapping
  cache.generateMipmaps = true
  cache.minFilter = T.LinearMipmapLinearFilter
  cache.magFilter = T.LinearFilter
  cache.anisotropy = 4
  cache.needsUpdate = true
  return cache
}

export const joints = `
float grout(vec2 p,float width){
 vec2 q=abs(fract(p+.5)-.5),dx=max(fwidth(p),vec2(.0001));
 vec2 result=(1.-smoothstep(vec2(0.),dx+width,q))*min(vec2(1.),vec2(width)/dx);
 return max(result.x,result.y);
}
`
