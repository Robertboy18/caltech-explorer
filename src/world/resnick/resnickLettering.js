import { ExtrudeGeometry, Path, Shape } from 'three'
import { wilsonRim } from './resnickPlan'

// Grey-blue block letters stand on top of the curved sign wall, EKd2U2vM5dw
// at 455-470 s. The outlines are a plain condensed sans drawn by hand, with a
// cap height of one. Size, weight and spacing are estimates.
const points = (text) => text.split(' ').map((p) => p.split(',').map(Number))
const glyphs = {
  A: ['0,0 .2,0 .25,.2 .41,.2 .46,0 .66,0 .43,1 .23,1', '.29,.37 .37,.37 .33,.64'],
  B: ['0,0 .38,0 .51,.04 .58,.15 .58,.39 .49,.52 .55,.62 .55,.86 .48,.96 .36,1 0,1',
    '.2,.17 .33,.17 .38,.2 .38,.38 .33,.42 .2,.42', '.2,.59 .31,.59 .36,.63 .36,.79 .31,.83 .2,.83'],
  C: ['.6,.68 .41,.68 .39,.78 .32,.82 .24,.79 .2,.68 .2,.32 .24,.21 .32,.18 .39,.22 .41,.33 .6,.33 .58,.17 .48,.05 .32,0 .16,.04 .05,.15 0,.34 0,.66 .05,.85 .16,.96 .32,1 .48,.95 .58,.83'],
  E: ['0,0 .52,0 .52,.18 .2,.18 .2,.41 .47,.41 .47,.59 .2,.59 .2,.82 .52,.82 .52,1 0,1'],
  I: ['0,0 .2,0 .2,1 0,1'],
  K: ['0,0 .2,0 .2,.31 .27,.4 .4,0 .62,0 .39,.57 .61,1 .39,1 .2,.62 .2,1 0,1'],
  L: ['0,0 .5,0 .5,.18 .2,.18 .2,1 0,1'],
  N: ['0,0 .19,0 .19,.66 .43,0 .62,0 .62,1 .43,1 .43,.34 .19,1 0,1'],
  R: ['0,0 .2,0 .2,.4 .3,.4 .37,.33 .39,0 .6,0 .58,.34 .5,.47 .59,.59 .59,.85 .5,.96 .38,1 0,1',
    '.2,.58 .34,.58 .39,.62 .39,.78 .34,.82 .2,.82'],
  S: ['0,.31 .19,.31 .21,.21 .29,.17 .36,.2 .37,.27 .33,.35 .16,.43 .05,.52 .02,.63 .02,.72 .07,.9 .17,.97 .29,1 .42,.97 .51,.88 .54,.7 .36,.7 .34,.8 .28,.83 .22,.8 .21,.73 .25,.66 .42,.57 .52,.48 .56,.37 .56,.28 .51,.11 .41,.03 .28,0 .14,.03 .05,.11'],
  T: ['.17,0 .37,0 .37,.82 .54,.82 .54,1 0,1 0,.82 .17,.82'],
  U: ['0,1 0,.22 .06,.07 .17,0 .41,0 .52,.07 .58,.22 .58,1 .39,1 .39,.25 .35,.19 .29,.17 .23,.19 .19,.25 .19,1'],
  Y: ['.21,0 .41,0 .41,.4 .62,1 .41,1 .31,.66 .21,1 0,1 .21,.4'],
}
const title = 'RESNICK SUSTAINABILITY CENTER'
const gap = 0.1,
  space = 0.38
// Arc on the wall, in the metres wilsonRim measures, and the wall's top.
const span = [-4.45, 4.45],
  radius = 9.64,
  coping = 3.18,
  depth = 0.09,
  metal = '#9fabb9'

const width = (letter) =>
  Math.max(...points(glyphs[letter][0]).map(([x]) => x))

function solid(letter, height) {
  const [outline, ...holes] = glyphs[letter].map(points)
  const trace = (path, list) => {
    list.forEach(([x, y], i) => path[i ? 'lineTo' : 'moveTo'](x * height, y * height))
    path.closePath()
    return path
  }
  const shape = trace(new Shape(), outline)
  shape.holes = holes.map((hole) => trace(new Path(), hole))
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(
    (-width(letter) * height) / 2,
    0,
    -depth / 2,
  )
}

export function resnickLettering(b) {
  const words = title.split(' ')
  const across = words.reduce(
    (sum, word) =>
      sum + [...word].reduce((s, c) => s + width(c), 0) + gap * (word.length - 1),
    space * (words.length - 1),
  )
  // Arc metres at the rim's own radius, which u is measured on.
  const height = (span[1] - span[0]) / (across * (9.55 / radius))
  const made = new Map()
  let at = 0
  for (const word of words) {
    for (const letter of word) {
      const u = span[0] + (at + width(letter) / 2) * height * (9.55 / radius)
      const [x, z] = wilsonRim(u, radius)
      if (!made.has(letter)) made.set(letter, solid(letter, height))
      b.shape(made.get(letter), x, coping, z, 1, 1, 1, metal, 1.26 + u / 9.55 + Math.PI)
      at += width(letter) + gap
    }
    at += space - gap
  }
  for (const geometry of made.values()) geometry.dispose()
}
