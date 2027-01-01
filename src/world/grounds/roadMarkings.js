// Painted markings on California Boulevard, north Wilson and their crossing.
// The terrain shader measures them on the ground, so a ten centimetre stroke
// stays crisp underfoot; the road mask holds only two pixels a metre. Layouts follow
// 2021 drone and driving footage (P_-DLp0cdXI at 12 and 54 s, 0aFjuSqW0qE at
// 555 to 610 s). Offsets, widths and where lines end are estimates.

// White bars short of the Wilson crossing, as [west, north, east, south]
// edges of the west, east, north and south approaches.
export const wilsonStops = [
  [-259.5, 196.2, -259.05, 202.8],
  [-229.8, 192.5, -229.35, 199.1],
  [-250.8, 181.6, -246.6, 182.05],
  [-245.6, 212.6, -243.15, 213.05],
]
const [westStop, eastStop, northStop] = wilsonStops

// The crossing's four legs, as [west, north, east, south], the way one walks
// and the rung spacing. Yellow ladders with two edge lines, as in
// EKd2U2vM5dw at 126 s and the drone footage. Paint widths are estimates.
const wilsonLegs = [
  [-251, 183, -240, 189, 'x', 1.45],
  [-253, 208, -237, 211.6, 'x', 1.5],
  [-258, 191, -254, 205, 'z', 1.45],
  [-235, 191, -231, 205, 'z', 1.45],
]
const rung = .45, edge = .3

// Rungs are centred between the ends of the walk.
const ladders = wilsonLegs.map(([x0, z0, x1, z1, walk, pitch]) => {
  const along = walk === 'x'
  const length = along ? x1 - x0 : z1 - z0
  const count = Math.floor((length - rung) / pitch) + 1
  const start = (length - rung - (count - 1) * pitch) / 2
  return { x0, z0, along, length, depth: along ? z1 - z0 : x1 - x0, start, pitch, count }
})

// The map's copy of the crossing. The terrain draws its own from the shader.
export function wilsonCrossing(c) {
  c.fillStyle = '#f0c54a'
  for (const { x0, z0, along, length, depth, start, pitch, count } of ladders) {
    // Distance along the walk from the start, then across it.
    const rect = (a, b, w, h) =>
      along ? c.fillRect(x0 + a, z0 + b, w, h) : c.fillRect(x0 + b, z0 + a, h, w)
    for (const side of [0, depth - edge]) rect(0, side, length, edge)
    for (let i = 0; i < count; i++) rect(start + i * pitch, edge, rung, depth - 2 * edge)
  }
  c.fillStyle = '#f8f4df'
  for (const [x0, z0, x1, z1] of wilsonStops) c.fillRect(x0, z0, x1 - x0, z1 - z0)
}

export const california = {
  // [x, z] along the middle of the 15 m of surveyed asphalt.
  axis: [[-364, 198.6], [-340, 198.25], [-300, 197.95], [-262, 197.7], [-200, 197.6],
    [-100, 198.05], [0, 198.35], [100, 198.8], [200, 199.15], [300, 199.5], [360, 199.65]],
  // Stretches clear of Wilson, the Cahill drive, Arden Road and Hill.
  runs: [[-364, westStop[0]], [eastStop[2], -41], [-32, 68.85], [96.35, 357.1]],
  // [distance from the axis, width, colour] on both sides: a double line
  // beside the centre turn lane, then the line along the parked cars.
  strokes: [[1.5, .1, 'yellow'], [1.7, .1, 'yellow'], [5.1, .12, 'white']],
}

// Footage shows parking lines and no centre line north of California.
export const northWilson = {
  // [z, west curb, east curb] of the surveyed asphalt.
  curbs: [[-347, -257, -243.7], [-200, -256, -242.7], [-26, -254.9, -241.5],
    [34, -254.2, -241], [46, -254.1, -240], [64, -254, -234.8], [76, -253.9, -231.9],
    [94, -253.8, -230.7], [112, -253.7, -232.7], [124, -253.6, -236.1],
    [136, -253.5, -239.3], [150, -253.4, -240.2], [182, -253.2, -240]],
  inset: 2.4,
  width: .12,
  // The west line opens for San Pasqual Street.
  west: [[-346.5, -27], [-9, northStop[1]]],
  east: [[-346.5, northStop[1]]],
}

// Parentheses keep a negative number from reading as a decrement.
const number = (value) => `(${value.toFixed(2)})`

// A column of a table, interpolated along its first.
function follow(name, table, along, column) {
  return table.slice(1).reduce((code, row, i) => {
    const from = number(table[i][0])
    return `${code}
    ${name}=mix(${name},${number(row[column])},clamp((${along}-${from})/(${number(row[0])}-${from}),0.,1.));`
  }, `float ${name}=${number(table[0][column])};`)
}

const cover = (runs, along, aa) =>
  runs.map(([a, b]) => `markRun(${along},${number(a)},${number(b)},${aa})`).join('+')

const strokes = (colour) => california.strokes
  .filter((stroke) => stroke[2] === colour)
  .map(([offset, width]) => `markBand(d-${number(offset)},${number(width)},aa.y)`)
  .join('+')

const crossing = [
  ...ladders.map(({ x0, z0, along, length, depth, start, pitch, count }) => {
    const [a, b, aa] = along
      ? [`p.x-${number(x0)}`, `p.y-${number(z0)}`, 'aa']
      : [`p.y-${number(z0)}`, `p.x-${number(x0)}`, 'aa.yx']
    return `paint.x+=markLadder(vec2(${a},${b}),${aa},vec2(${number(length)},${number(depth)}),` +
      `vec3(${number(start)},${number(pitch)},${number(count)}));`
  }),
  ...wilsonStops.map(([x0, z0, x1, z1]) =>
    `paint.y+=markRun(p.x,${number(x0)},${number(x1)},aa.x)*markRun(p.y,${number(z0)},${number(z1)},aa.y);`),
].join('\n    ')

// Paint is box filtered over the pixel, so it fades with range instead of
// shimmering. The result is the yellow and white cover of a road point.
export const roadMarkShader = `
float markBand(float d,float wide,float aa){
  return max(0.,min(d+aa,.5*wide)-max(d-aa,-.5*wide))/(2.*aa);
}
float markRun(float t,float a,float b,float aa){
  return clamp((min(t+aa,b)-max(t-aa,a))/(2.*aa),0.,1.);
}
// Paint within a run of evenly spaced rungs, measured from its first edge.
float markComb(float t,float pitch,float count,float aa){
  float far=(count-1.)*pitch+${number(rung)};
  float a=clamp(t-aa,0.,far),b=clamp(t+aa,0.,far);
  return (floor(b/pitch)*${number(rung)}+min(mod(b,pitch),${number(rung)})
    -floor(a/pitch)*${number(rung)}-min(mod(a,pitch),${number(rung)}))/(2.*aa);
}
// at and aa run along the walk then across; rungs are (start, pitch, count).
float markLadder(vec2 at,vec2 aa,vec2 size,vec3 rungs){
  float edges=markRun(at.x,0.,size.x,aa.x)*(markRun(at.y,0.,${number(edge)},aa.y)
    +markRun(at.y,size.y-${number(edge)},size.y,aa.y));
  return edges+markComb(at.x-rungs.x,rungs.y,rungs.z,aa.x)
    *markRun(at.y,${number(edge)},size.y-${number(edge)},aa.y);
}
vec2 roadMarks(vec2 p,vec2 span){
  vec2 aa=max(vec2(.004),.5*span);
  vec2 paint=vec2(0.);
  if(p.y>187.&&p.y<210.&&p.x>-365.&&p.x<358.){
    ${follow('middle', california.axis, 'p.x', 1)}
    float d=abs(p.y-middle);
    float runs=${cover(california.runs, 'p.x', 'aa.x')};
    paint.x=(${strokes('yellow')})*runs;
    paint.y=(${strokes('white')})*runs;
  }else if(p.x>-257.&&p.x<-231.&&p.y>-348.&&p.y<182.){
    ${follow('west', northWilson.curbs, 'p.y', 1)}
    ${follow('east', northWilson.curbs, 'p.y', 2)}
    paint.y=markBand(p.x-west-${number(northWilson.inset)},${number(northWilson.width)},aa.x)
      *(${cover(northWilson.west, 'p.y', 'aa.y')})
      +markBand(p.x-east+${number(northWilson.inset)},${number(northWilson.width)},aa.x)
      *(${cover(northWilson.east, 'p.y', 'aa.y')});
  }
  if(p.x>-261.&&p.x<-227.&&p.y>179.&&p.y<216.){
    ${crossing}
  }
  return paint;
}
`
