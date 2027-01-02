// Hill and San Pasqual. Center lines of footways 834, 555, 836 and 835,
// each from curb to curb.
const crossings = [
  [377.28, -20.89, 363.79, -21.33],
  [362.93, -4.03, 376.95, -3.75],
  [359.79, -17.25, 360.07, -7.67],
  [380.16, -7.87, 379.95, -17.77],
]
// California at the Cahill drive. Footway 370 meets 784 at the south
// landing. End the bars at the pavement edges visible in the 2024 aerial.
const drive = [
  [-35.68, 190.93, -37.06, 206.43],
  [-53, 208.48, -38.25, 208.21],
]
// C36 at 775.224s and the 2024 aerial show yellow school ladders with bars
// about 1.34 m apart. The width, strokes and curb recess are estimates.
const yellow = '#dcb650'
const rule = 0.24,
  bar = 0.6,
  spacing = 1.34,
  recess = 0.45

function ladder([a, b, x, z], width) {
  const span = Math.hypot(x - a, z - b)
  const length = span - 2 * recess
  // Fit an integral number of gaps so the last bar closes the ladder.
  const gaps = Math.round((length - bar) / spacing)
  return {
    x: (x + a) / 2,
    z: (z + b) / 2,
    u: (x - a) / span,
    v: (z - b) / span,
    width,
    length,
    gaps,
    pitch: (length - bar) / gaps,
  }
}

export const ladderLines = [...crossings, ...drive].map(axis =>
  ladder(axis, drive.includes(axis) ? 3.74 : 4.25))
// Footway from the P3 entrance to the middle of the tennis walk.
const field = ladder([-48.34,282.51,-40.37,278.32],3.08)
const painted = [...ladderLines, field]

export function hillPaint(c) {
  c.save()
  for (const line of painted) {
    const { x, z, u, v, width, length, gaps, pitch } = line
    c.fillStyle = line===field ? '#fcf7e6' : yellow
    c.save()
    c.translate(x, z)
    c.rotate(Math.atan2(v, u))
    for (const side of [-width / 2, width / 2 - rule]) c.fillRect(-length / 2, side, length, rule)
    for (let i = 0; i <= gaps; i++)
      c.fillRect(i * pitch - length / 2, rule - width / 2, bar, width - 2 * rule)
    c.restore()
  }
  c.restore()
}

// The mask is only two pixels per metre. At street level, evaluate the
// distance to each rule and bar on the ground, then blend back into the mask.
const vector = (...args) =>
  'vec' + args.length + '(' + args.map((n) => n.toFixed(6)).join(',') + ')'
function lines(list) {
  return list
    .map(
      ({ x, z, u, v, width, length, pitch }) =>
        `d=min(d,barDistance(p-${vector(x, z)},${vector(u, v)},${vector(length / 2, width / 2, pitch)}));`,
    )
    .join('\n')
}
export const ladderShader = `
float barDistance(vec2 rel,vec2 along,vec3 span){
  vec2 local=abs(vec2(dot(rel,along),dot(rel,vec2(-along.y,along.x))));
  vec2 edge=local-span.xy;
  float stripe=abs(mod(edge.x+${(bar / 2).toFixed(3)}+.5*span.z,span.z)-.5*span.z)-${(bar / 2).toFixed(3)};
  float paint=min(stripe,-edge.y-${rule.toFixed(3)});
  return max(paint,max(edge.x,edge.y));
}
float ladderPaint(vec2 p,float aa){
  float d=4.;
  if(p.x>0.){
    ${lines(ladderLines.slice(0, crossings.length))}
  }else if(p.y>260.){
    ${lines([field])}
  }else{
    ${lines(ladderLines.slice(crossings.length))}
  }
  return 1.-smoothstep(-aa,aa,d);
}
`
