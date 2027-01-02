// A repeating pair of linear maps per finish. R is elevation and G is the
// fraction of the material's specular lobe visible at this texel.
export const mapSize = 256
export const layers = [
  'plaster', 'glass', 'timber', 'metal', 'stone', 'panel', 'aggregate', 'patina',
  'varnish', 'bronze', 'brick', 'mulch', 'cloth', 'limestone', 'tile', 'concrete',
  'asphalt', 'turf', 'bark', 'leaf',
]

export function finishPixels() {
  const n = mapSize, stride = n * n
  const bytes = new Uint8ClampedArray(2 * stride * layers.length)
  let seed = 12439
  const noise = Float32Array.from({ length: stride }, () =>
    (seed = seed * 16807 % 2147483647) / 2147483647 - .5)
  // Periodic lattice with independent horizontal and vertical spacing.
  function sample(x, y, w, h = w) {
    const i = Math.floor(x / w), j = Math.floor(y / h)
    const u = x / w - i, v = y / h - j
    const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
    const l = (i * w) & 255, r = (l + w) & 255
    const t = ((j * h) & 255) * n, d = (((j + 1) * h) & 255) * n
    return (noise[t+l]*(1-a) + noise[t+r]*a)*(1-b) + (noise[d+l]*(1-a) + noise[d+r]*a)*b
  }
  const index = Object.fromEntries(layers.map((name, i) => [name, i * stride]))
  let pixel = 0
  function put(start, height, shine) {
    const offset = 2 * (start + pixel)
    bytes[offset] = 127.5 + height * 255
    bytes[offset+1] = shine * 255
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, pixel++) {
    const dust = noise[pixel], sand = sample(x, y, 2), grit = sample(x+43, y, 4)
    const coarse = sample(x, y+17, 8), wash = sample(x+91, y, 32)
    const pores = Math.max(0, sand + .48*dust - .29)
    const stone = .46*grit + .34*sand + .23*dust - .65*pores
    const chip = Math.min(1, Math.max(0, 5*(grit + .32*sand - .11)))
    const vein = sample(x + 4*wash + 2*coarse, y, 2, 32)
    const streak = sample(x, y+57, 32, 1)
    const thread = Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)
    put(index.plaster, .68*stone + .24*coarse - .6*pores, .39 + .23*wash + .46*stone - pores)
    put(index.glass, wash + .055*coarse, .87 + .19*wash - .14*pores)
    put(index.timber, .74*vein + .14*sand + .19*wash, .48 + .58*vein + .26*grit)
    put(index.metal, .71*streak + .18*dust, .7 + .33*streak + .27*wash)
    put(index.stone, stone + .34*coarse, .54 + .34*grit - .67*pores + .28*dust)
    put(index.panel, .35*sand + .25*grit + .2*wash, .65 + .19*coarse + .21*sand)
    put(index.aggregate, .47*(chip-.5) + .55*stone, .24 + .48*chip + .27*dust)
    put(index.patina, .65*stone + .42*wash, .48 - .76*wash + .47*grit - pores)
    put(index.varnish, .56*vein + .13*grit, .73 + .36*vein - .19*pores)
    put(index.bronze, .37*streak + .4*stone, .69 + .36*streak - .48*wash)
    put(index.brick, .73*stone + .24*coarse - .48*pores, .45 + .36*coarse + .37*sand - pores)
    put(index.mulch, .65*vein + .54*grit + .27*dust, .25 + .33*vein + .21*grit)
    put(index.cloth, .24*thread + .17*dust, .32 + .18*thread + .17*grit)
    put(index.limestone, .59*stone + .28*streak + .34*coarse, .54 + .42*grit + .23*wash - pores)
    put(index.tile, .32*stone + .33*coarse, .62 + .42*coarse + .24*grit)
    put(index.concrete, .65*stone + .19*coarse + .13*(chip-.5), .39 + .24*chip + .34*wash - pores)
    put(index.asphalt, .61*sand + .35*dust + .18*chip, .24 + .36*chip + .37*dust)
    put(index.turf, .47*vein + .52*sand + .24*coarse, .26 + .36*sand + .24*vein)
    put(index.bark, .69*vein + .47*sample(x+9*wash,y,8,64) + .23*grit, .27 + .34*vein + .24*grit)
    put(index.leaf, .57*coarse + .32*vein, .49 + .51*coarse + .35*vein)
  }
  return new Uint8Array(bytes.buffer)
}
