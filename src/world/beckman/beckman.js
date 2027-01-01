import { spray } from '../grounds/waterForms'
import { drum, colonnade } from './auditoriumPlan'

// The apron and four fountain basins follow the aerial outline.
// The survey gives elevations, not exact rail or curb dimensions.
const {x,z} = drum
export const deck = drum.deck
const pads = [-1, 1].flatMap((a) =>
  [-1, 1].map((b) => [x + 20 * a, z + 19.35 * b]),
)
export function inFountain(u, v, pad = 0) {
  return pads.some(([a, b]) => (u - a) ** 2 + (v - b) ** 2 < (3.56 + pad) ** 2)
}
// East approach toward Watson. Widths and runs estimated from Street View.
const eastZ = -165.3
const lower = { foot:20, head:18, width:9, count:4, bottom:1.88, top:2.5 }
const upper = { foot:13, head:10, width:7.6, count:6, bottom:lower.top, top:3.43 }

// The terrain texture samples roughly half a metre per pixel. Tuck the
// grass just under the treads to keep a concrete fringe out of the slope.
export function eastStairGrass(c, lawn, bed) {
  for (const f of [upper,lower]) {
    c.fillStyle = f === upper ? lawn : bed
    for (const side of [-1,1]) {
      const end = f === upper && side > 0 ? f.foot-.4 : f.foot+.25
      c.fillRect(f.head-.25,eastZ+side*(f.width/2-.28),end-f.head+.25,side*2.3)
    }
  }
  // Leave the south connection to the curved walk open at the landing.
  c.fillStyle = lawn
  c.fillRect(upper.foot,eastZ-lower.width/2+.25,lower.head-upper.foot,-1.6)
}

export function eastAuditoriumSteps(b) {
  const stone = '#d6cbbc', metal = '#666460'
  function slab(a,c,width,top){
    b.tread((a+c)/2,top-.36,eastZ,a-c,.72,width,stone)
  }
  slab(lower.head,upper.foot,lower.width,lower.top)
  for(const {foot,head,width,count,bottom,top} of [lower,upper]){
    const length=foot-head, run=length/count, rise=top-bottom
    b.steps.flight(foot,eastZ,-1,0,length,width,true,{ pave: false })
    for(let i=0;i<count;i++)
      slab(foot-i*run,foot-(i+1)*run,width,bottom+rise*(i+1)/count)
    for(const side of [-1,1]){
      const v=eastZ+side*(width/2-.065)
      for(const t of [0,.5,1])
        b.cyl(foot-length*t,bottom+rise*t+.43,v,.034,1.06,metal)
      for(const offset of [.48,.94])
        b.box((foot+head)/2,(bottom+top)/2+offset,v,Math.hypot(length,rise)+.06,.062,.062,metal,0,-Math.atan2(rise,length))
    }
  }
}

export function auditoriumGrade(u, v, h) {
  if (Math.abs(u - x) > 43 || Math.abs(v - z) > 33) return h
  // Flatten the crosswalk between flights and blend into the grass banks.
  if(u>8 && u<21 && Math.abs(v-eastZ)<7){
    const clamp = t => Math.max(0,Math.min(1,t))
    const grade = f => (f.top-f.bottom)*clamp((f.foot-u)/(f.foot-f.head))
    const weight = Math.min(1,(u-8)/2,21-u,(7-Math.abs(v-eastZ))/2)
    return h + weight*(lower.bottom+grade(lower)+grade(upper)-.036-h)
  }
  const r = Math.hypot(u - x, v - z)
  // Keep the outer inlay clear even where a triangle reaches three metres
  // north of its sample. Leave the lower slopes toward the stairs intact.
  const reach = h <= deck-.025 ? 27 : v < -173 ? 30.2 : 28.42
  const weight = Math.min(1, Math.max(0, (reach - r) / 3))
  let level = h + (deck - 0.025 - h) * weight
  if (v > -144 && v <= -133 && Math.abs(u - x) < 6)
    level +=
      (deck - 0.025 - level) *
      Math.min(1, (6 - Math.abs(u - x)) / 2, (v + 144) / 2, (-133 - v) / 2)
  return level
}
export function auditoriumBarrier(u, v, height, pad, ceiling=height) {
  if (Math.abs(u - x) > 32 || Math.abs(v - z) > 38) return false
  if (
    height < 1.04 &&
    v >= -134 - pad &&
    v <= -129.85 + pad &&
    Math.abs(Math.abs(u - x) - 4.85) < 0.05 + pad
  )
    return true
  if (height < 0.58 && inFountain(u, v, pad))
    return true
  return colonnade(u,v,height,ceiling,pad)
}
export function auditoriumApron(scene, b, ground) {
  const basins = []
  for (const [a, c] of pads) {
    b.cyl(a, deck - 0.28, c, 2.96, 1.17, '#55514a')
    b.cyl(a, deck + 0.35, c, 3.56, 0.14, '#fcf7e9')
    const level = deck + .45
    basins.push({ x: a, y: level, z: c, radius: () => 2.91, segments: 24 })
    // White lip around the shallow water and a recessed dark base.
    const rim = (i, r, y = level + .043) => [
      a + r * Math.sin(i * Math.PI / 12), y, c + r * Math.cos(i * Math.PI / 12),
    ]
    const white = '#fcf7e9'
    for (let i = 0; i < 24; i++) {
      const j = i + 1
      b.quad(rim(i,3.56), rim(j,3.56), rim(j,2.91), rim(i,2.91), white)
      b.quad(rim(i,3.56), rim(i,3.56,level-.03), rim(j,3.56,level-.03), rim(j,3.56), white)
      b.quad(rim(i,2.91), rim(j,2.91), rim(j,2.91,level-.03), rim(i,2.91,level-.03), white)
    }
    spray(scene, level, a, c, .92, true)
  }
  for (const s of [-1, 1]) {
    const u = x + s * 4.85,
      iron = '#272827'
    const start = -134,
      end = -129.85
    const high = ground(u, start) + 0.97,
      low = ground(u, end) + 0.97
    for (let i = 0; i <= 3; i++) {
      const v = start + ((end - start) * i) / 3
      const top = high + ((low - high) * i) / 3
      b.cyl(u, top - 0.57, v, 0.039, 1.15, iron)
    }
    for (const offset of [0, 0.43])
      b.box(
        u,
        (high + low) / 2 - offset,
        (start + end) / 2,
        0.083,
        0.081,
        Math.hypot(high - low, end - start) + 0.08,
        iron,
        0,
        0,
        Math.atan2(high - low, end - start),
      )
  }
  return basins
}
