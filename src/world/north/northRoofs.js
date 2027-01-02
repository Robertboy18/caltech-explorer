import { bounds } from '../../engine/polygons'

// Roof sections around Chester and Holliston, registered to LA B23.
// Heights in the tables are world Y. The scan doesn't resolve trim widths.
export const membranes = {
  '010': {
    x: 56.6, z: -421.12, angle: 0, height: 5.25,
    outer: [-31.84, .84, 17.46], inner: [-27.4, -3.6, 13.1],
    crest: 13.3, deck: [[13.1, 13.14], [12.86, 13.14], [.6, 12.25]],
    // West and east duct runs on opposite sides of the central casing.
    // Intervals are signed in the rotated wall frame [d0,d1,u0,u1,Y].
    plant: [
      [-20.85,-14.95,.25,3.4,14.42],
      [-24.15,-22.55,-3.55,-1.7,13.94], [-24.15,-22.55,4.4,6.45,13.96],
      [-24.15,-22.55,-1.7,4.4,13.49], [-22.55,-20.85,.8,2.9,13.45],
      [-13.75,-12.15,-3.55,-1.7,14.02], [-13.5,-11.9,-1.7,1.2,13.68],
      [-14.95,-11.9,1.2,2.6,13.69], [-11.9,-7.4,1.2,2.6,13.29],
      [-8.9,-7.4,2.6,4.4,13.52], [-8.9,-7.4,4.4,6.25,14],
      [-18.21,-17.19,-7.93,-6.89,14.5], [-12.11,-11.09,-8.02,-6.98,14.42],
      [-18.11,-17.09,8.46,9.5,14.35], [-11.39,-10.37,8.51,9.55,14.37],
    ],
  },
  '015': {
    x: 57, z: -385.47, angle: .039, height: 7.72,
    outer: [-47.78, .84, 7.64], inner: [-45, -1.95, 4.95],
    crest: 14.6, deck: [[4.95, 13.6], [4.71, 13.6]],
    plant: [
      [-37.55,-34.35,-2.35,1.55,15.94], [-13.65,-10.45,-2.35,1.55,15.90],
      [-43.15,-42.05,.10,1.75,15.80],
    ],
  },
}

// If the grade changes keep the entire section above the cornice.
export function tileLift({ deck, height }, base) {
  return Math.max(0, base + height + .1 - deck.at(-1)[1])
}

// The AWS roof follows the main entrance datum. East of the screen the
// deck is open. Runs are [west, east, north, south, top].
export const labDatum = 4.14
export const labDeck = 13.5
export const labCoping = 14.75
// Opaque rear wall from LA B23 and the 2026 campus aerial, within .2 m.
// The mapped outline reaches about 1.4 m further north.
export const labNorth = -358.86
export const labEdges = [
  [244.4, 290.11, -358.79, -358.55],
  [289.87, 290.11, -358.55, -345.18],
  [289.91, 290.15, -345.18, -337.46],
  [251.56, 290.15, -337.46, -337.22],
  [244.4, 251.56, -345.42, -345.18],
  [244.4, 244.64, -358.55, -345.42],
  [251.56, 251.8, -345.42, -344.29],
  [251.56, 251.8, -338.05, -337.46],
]
export const labScreens = [
  [263.31, 263.49, -356.81, -339.79, 16.76],
  [263.31, 285.8, -356.99, -356.81, 16.79],
  [263.31, 285.8, -339.79, -339.61, 16.76],
]
export const labPlant = [
  [270.6, 280.2, -355.35, -352.1, 15.39],
  [270.2, 284, -349.7, -346.5, 16.37],
  [266.1, 277.8, -345.1, -343.2, 14.66],
]

// The public southwest photograph shows the terrace and sunshade.
// Table centers and parasol extents are approximate.
export const terraceFloor = 8.67
export const terraceWall = 9.78
export const terraceRim = [
  [275.36,275.6,-337.22,-331.15],
  [289.99,290.23,-337.22,-331.15],
  [275.36,290.23,-331.15,-330.91],
]
export const terraceTables = [[279.85,-332.53],[284.4,-332.5],[288.44,-334.57]]
export const planting = [276,282.75,-336.28,-334.61,9.73]

// North pair, east pair, single. The three banks have five openings in all. The other
// 066B footprint has a low dome and separate troughs in shopPlan.
export const fanBanks = [
  { deck: 8.09, fans: [[272.14, -273.13, 2.73, 11.13], [279.44, -273.13, 2.76, 11.11]] },
  { deck: 7.88, fans: [[278.8, -263.17, 2.35, 9.96], [278.8, -255.89, 2.44, 9.96]] },
  { deck: 8.17, fans: [[268.78, -258.15, 2.72, 11.15]] },
]

function labPlan(ground) {
  const shift = ground(248.52,-343) - labDatum
  const runs = [
    ...labScreens, ...labPlant, ...labEdges.map(edge => [...edge, labCoping]),
    [248.3, 254.44, -344.33, -338.01, labDatum + 11.9675],
    [248.55, 260.15, -344.38, -337.15, labDatum + 5.88],
    // The dark louver band shades clear air to the west of the terrace.
    [269.98,275.36,-337.22,-337.10,12.56,9.77],
    [275.36,287.5,-337.22,-337.10,12.56,8.71],
    [269.98,287.5,-337.10,-336.58,12.06,10.28],
    ...terraceRim.map(edge => [...edge, terraceWall]),
    ...terraceTables.map(([x,z])=>[x-1.14,x+1.14,z-1.14,z+1.14,10.9]),
    planting,
    [275.36,290.23,-337.22,-330.91,terraceFloor],
    [244.36, 290.15, labNorth - .04, -345.14, labDeck],
    [251.52, 290.19, -345.14, -337.18, labDeck],
  ]
  return {
    shift, runs, peak: Math.max(...runs.map(run => run[4])) + shift,
    rings: runs.map(([l,r,t,d]) => [[l,t],[l,d],[r,d],[r,t]]),
    bottom: shift + 7.4,
  }
}

function tilePlan(tile, ground) {
  const { x, z, angle, height, outer, inner, crest } = tile
  const c = Math.cos(angle), s = Math.sin(angle), base = ground(x+2,z)
  const lift = tileLift(tile,base)
  const rectangle = ([l,r,t,d]) =>
    [[l,t],[l,d],[r,d],[r,t]].map(([u,v]) => [x+u*c+v*s,z-u*s+v*c])
  const rings = [outer,inner].map(([l,r,w])=>rectangle([l,r,-w,w]))
  for (const row of tile.plant) rings.push(rectangle(row))
  const peak = Math.max(crest,...tile.plant.map(row=>row[4])) + lift
  return { tile, rings, c, s, lift, peak, eave:base+height, bottom:base+height-.2 }
}

function bankPlan(bank) {
  const rings = bank.fans.map(([x,z,r])=>Array.from({ length:20 },(_,i)=>{
    const a=i*Math.PI/10
    return [x+r*Math.cos(a),z+r*Math.sin(a)]
  }))
  return { bank, rings, peak:Math.max(...bank.fans.map(row=>row[3])) }
}

export function northRoof(o, ground) {
  let plan
  const [l,t,r] = o.bounds
  if (membranes[o.code] && r-l>10) plan = tilePlan(membranes[o.code],ground)
  if (o.code === '143') plan = labPlan(ground)
  if (o.code === '066B' && l>264) plan = bankPlan(fanBanks[t< -269 ? 0 : l>274 ? 1 : 2])
  if (!plan) return
  plan.limits = bounds(o.p.concat(...plan.rings))
  return plan
}

// Probe either side of the thin flashing at the crest. Use the same
// interpolation as the tile slopes and the folded center of the membrane.
function tileHeight({tile,c,s,eave,lift}, x, z, pad) {
  const dx = x-tile.x, dz = z-tile.z
  const u = dx*c-dz*s, signed = dz*c+dx*s, v = Math.abs(signed)
  const peak = tile.crest + lift
  let housing
  for (const [l,r,t,d,h] of tile.plant)
    if (u>=l-pad && u<=r+pad && signed>=t-pad && signed<=d+pad)
      housing = Math.max(housing ?? -Infinity,h+lift)
  if (housing !== undefined) return housing
  const [l,r,w] = tile.outer, [L,R,W] = tile.inner
  pad = Math.max(pad,.02)
  if (u<l-pad || u>r+pad || v>w+pad) return
  const t = Math.min((u-l)/(L-l), (r-u)/(r-R), (w-v)/(w-W))
  if (t<1) return Math.max(eave+.05, eave+t*(peak-eave))
  if (v>=W-pad || u<=L+pad || u>=R-pad) return peak
  const rows = tile.deck
  for (let i=1;i<rows.length;i++) {
    const [a,A] = rows[i-1], [b,B] = rows[i]
    if (v>=b) return A+lift+(B-A)*(a-v)/(a-b)
  }
  return rows.at(-1)[1]+lift
}

// Undefined outside a modeled section. Ground collision still follows
// the survey polygon under an overhang.
export function northHeight(plan,x,z,pad=.001,ceiling=Infinity) {
  if (plan.tile) return tileHeight(plan,x,z,pad)
  if (plan.bank) {
    for (const [X,Z,r,y] of plan.bank.fans)
      if ((x-X)**2+(z-Z)**2 <= (r+.001)**2) return y
    return plan.bank.deck
  }
  let height
  for (const [l,r,t,d,h,bottom] of plan.runs)
    if (x>=l-pad && x<=r+pad && z>=t-pad && z<=d+pad &&
        (bottom===undefined || ceiling>=bottom+plan.shift))
      height=Math.max(height ?? -Infinity,h+plan.shift)
  return height
}
