import { slattedBench } from '../keck/keckSeats'
import { tables, gardenPots, potZ } from './gardenTables'
import { court, terraceEnd, lowerSand, stairAxis, stairHead, treadDepth } from './associatesPlan'

// Caltech Filming, Garden of the Associates 1–2 and the Library's
// reverse view from the upper terrace. LA B23 shows two rows of crowns,
// a break at the crossing and a ~.3 m grade change through the central
// opening. Tree centres and furniture are estimates, not a planting plan.
const olives = [
  [2.82,26.63,8.98,-.066,.01], [3.05,33.86,9.76,.043,-.019],
  [2.98,41.17,10.05,-.069,.024], [21.55,26.78,8.65,.042,.021],
  [21.55,33.56,7.28,.046,-.033], [21.08,41.26,9.63,.069,-.02],
  [7.09,19.23,9.54,-.074,0], [17.29,19.34,9.18,.036,.019],
  [7.26,9.67,9.2,.058,.01], [17.25,9.26,8.35,-.092,.037],
]
const benches = [[1.16,29.93,1],[21.73,30.09,-1]]

export function treeWells(ctx,trees) {
  // Use the actual stems, including any retained mature tree. The broad
  // marks stay in the ground atlas rather than adding six coplanar disks.
  ctx.save()
  ctx.fillStyle='#513621'
  for(const [x,z] of trees) {
    if (x<court[0] || x>court[2] || z<22 || z>43.7) continue
    ctx.beginPath()
    ctx.arc(x,z,.86,0,2*Math.PI)
    ctx.fill()
  }
  ctx.restore()
}

export function associatesTrees(trees,shade) {
  for (const [x,z,h,lean,pitch] of olives) {
    if (trees.some(([u,v])=>Math.hypot(u-x,v-z)<2.55)) continue
    trees.push([x,z,0,h,lean,pitch,'olive',.87])
    shade(x,z,h*.35,'#3629139a','#33291739')
  }
}

export function associatesPaving(ctx, shade) {
  // Paint after sampling the existing planting atlas, before adding
  // shade. The shader keeps the edge and the individual pavers sharp.
  const fill=([x,z,X,Z])=>ctx.fillRect(x,z,X-x,Z-z)
  ctx.save()
  ctx.fillStyle='#a47a5c'
  fill(court)
  ctx.fillStyle='#dcc79f'
  fill([court[0],court[1],court[2],terraceEnd])
  fill(lowerSand)
  ctx.restore()
  for(const [x,z] of benches) shade(x,z,1.17,'#3524178e','#35241732')
  shade(15.52,17.52,1.25,'#3524178e','#35241732')
  for(const [x,z] of tables) shade(x,z,1.53,'#3d230c81','#39261748')
  for (const x of gardenPots) shade(x,potZ,.862,'#211904b3','#39261756')
}

export function associatesLandscape(ctx,trees,shade) {
  associatesPaving(ctx,shade)
  associatesTrees(trees,shade)
  treeWells(ctx,trees)
}

function lantern(b,g,x,z) {
  const y=g(x,z), iron='#35332d'
  b.contacts.circle(x,z,.084,y-.12,y+3.3)
  b.cyl(x,y+.11,z,.112,.24,iron)
  b.cyl(x,y+1.52,z,.044,2.78,iron)
  b.box(x,y+2.928,z,.17,.084,.17,iron)
  b.box(x,y+3.13,z,.197,.344,.197,'#fff3d4')
  b.box(x,y+3.326,z,.305,.064,.305,iron)
  b.box(x,y+3.384,z,.183,.055,.183,iron)
  for(const dx of [-.094,.094]) for(const dz of [-.094,.094])
    b.box(x+dx,y+3.132,z+dz,.026,.35,.026,iron)
}

export function associatesCourt(b,g) {
  const plaster='#d6be97', cap='#d6c8b2'
  for(const [left,right] of [[.45,10.79],[13.41,22.15]]) {
    const w=right-left,x=(right+left)/2
    b.box(x,-.43,18,w,1.06,.33,plaster)
    b.box(x,.124,18,w+.052,.085,.413,cap)
    b.contacts.box(x,18,w+.052,.413,0,-.96,.167)
  }
  // Treads rest on the falling grade. No continuous strip across the cut.
  for(let i=0;i<3;i++)
    b.tread(stairAxis,-.552-i*.078,stairHead+(i+.5)*treadDepth,2.63,.304,treadDepth,i%2?'#b59c7c':cap)

  // The stone bench faces north into the upper court.
  const x=15.52, z=17.51, top=g(x,z)+.447
  b.box(x,top-.04,z,1.89,.08,.485,'#ece0c9')
  b.bench(x,z,top,1.89,.485,Math.PI)
  for(const u of [x-.65,x+.65]) {
    const floor=g(u,z)-.1
    b.box(u,(floor+top-.08)/2,z,.145,top-.08-floor,.346,plaster)
    b.box(u,top-.125,z,.224,.091,.404,cap)
  }
  for(const seat of benches) slattedBench(b,g,...seat)
  for(const u of [2.03,21.7])
    for(const v of [23.34,36.14]) lantern(b,g,u,v)
}
