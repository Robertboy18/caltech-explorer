import { InstancedMesh, Color, Object3D } from 'three'
import { allees, shopperBays } from './lakePaving'
import { roomGlow } from '../../engine/lighting'

// Simplified USGS B23 roof sections and 2024 aerial sight lines. Heights
// are relative to the local terrain at the centre of each block. Planting,
// shop bays and roof equipment describe a distant view, not floor plans.
const shops = [
  // West of Lake, north to south. Leave Del Mar's diagonal open.
  [-773,-404,-715,-330,16],[-698,-403,-666,-339,10.6],
  [-774,-287,-738,-212,7.7],[-736,-289,-671,-240,13.2],
  [-736,-239.7,-715,-212,13.4],[-775,-63,-712,34,6.7],
  [-708,-69,-665,-8,13.5],[-711,-7.8,-664,36,11.8],
  [-706,36.2,-661,85,6.5],[-699,86,-660,132,9.3],
  [-744,114,-700,146,7.8],[-678,133,-659,190,8.1],
  // East of Lake. Shorter bays break up the long Shoppers Lane roof.
  [-632,-403,-594,-359,5.4],[-632,-311,-582,-286,11.4],
  [-630,-285.8,-598,-241,7.3],[-630,-240.7,-580,-209,11.6],
  [-630,-208.8,-600,-185,7.5],[-630,-184.6,-578,-157,9.2],
  [-630,-156.7,-584,-136,7.5],[-630,-135.8,-600,-114,6.3],
  [-630,-113.8,-582,-82,7.7],[-630,-81.8,-576,-63,7.1],
  [-629,-62.8,-576,-25,9.7],[-629,-8,-610,34,5.4],
  [-629,35,-610,67,6.6],[-629,81,-608,100,6.6],
  [-629,101,-597,142,5.3],[-619,162,-596,187,4.8],
  [-579,-6,-563,14,7.4],[-608,31,-589,65,3.7],
  [-596,83,-583,108,5.2],[-569,84,-561,117,3.6],
  [-572,135,-563,164,5.6],[-544,165,-532,189,5],
  [-572,165,-557,189,4.2],
]

const paper = '#ebe2ce'
const light = '#d0c9bd'
const coping = '#ece5da'
const glass = '#415c6b'

function terraces(b, ground) {
  for (const [x,z,u,v,h] of shops) {
    const floor = ground((x+u)/2,(z+v)/2)
    const cap = floor+h
    const style = Math.abs(x+2*u+Math.round(z))%4
    const wall = [paper,'#b59782','#d9c6ac','#c4b9a7'][style]
    const roof = ['#a8a79c','#cdc6b7','#928d84','#bdbcb4'][style]
    b.box((x+u)/2, floor+h/2-.9, (z+v)/2, u-x,h+1.8,v-z,wall)
    b.box((x+u)/2, cap+.14, (z+v)/2, u-x+.14,.32,v-z+.18,roof)
    if (v-z>18 && u-x>20) {
      const n = Math.min(4,Math.floor((u-x-7)/7))
      for(let i=0;i<n;i++) {
        const ax = x+6+7*i, az = style%2 ? z+5 : v-6
        b.box(ax,cap+1,az,4,1.52,3,'#9b958c')
        b.quad([ax-1.65,cap+1.78,az-1.18],[ax-1.65,cap+1.78,az+1.18],
          [ax+1.65,cap+1.78,az+1.18],[ax+1.65,cap+1.78,az-1.18],'#726f67')
      }
      if(h>9) b.box(x+7,cap+.78,style%2?v-7:z+7,8,.97,7,'#bdb9b0')
    }
    const floors = Math.max(1, Math.floor(h/4.35))
    for (const side of [-1,1]) {
      const front = side<0 ? x : u
      const plane = front + side*.11
      const n = Math.max(1,Math.round((v-z)/7.2))
      const pitch = (v-z)/n
      const shop = Math.abs(front+645)<21
      if (shop) b.box(front+side*.66,floor+3.84,(z+v)/2,1.7,.53,v-z,'#514f47')
      for(let j=0;j<n;j++) for(let level=0;level<floors;level++) {
        const a = z + j*pitch + .56, end = a+pitch-1.12
        const y = floor + h*level/floors + .86, top=y+(shop && !level ? 2.82 : 2.08)
        b.quad([plane,y,a],[plane,y,end],[plane,top,end],[plane,top,a],glass,1,roomGlow(plane,y,a))
      }
      // Returns onto Del Mar and the alleys, seen on diagonal approaches.
      const end = side < 0 ? z-.1 : v+.1
      const party = shops.some(([l,n,r,s]) => l<u && r>x && Math.abs((side<0?s:n)-end)<1)
      if (!party && u-x>11 && h>5) for(let k=0;k<floors;k++) {
        const y = floor + 1 + h*k/floors
        for(let a=x+1.25;a<u-4;a+=7.5) {
          const last = Math.min(a+5.9,u-1)
          b.quad([a,y,end],[last,y,end],[last,y+2.24,end],[a,y+2.24,end],glass,1,roomGlow(a,y,end))
        }
      }
    }
  }
}

// Bullock's Pasadena. The oblique north loggia, raised west penthouse and
// angled south return are visible from campus. The gap behind the pierced
// fins is open air. Keep the 1996 nomination separate from the survey datum.
function bullocks(b, ground) {
  const y = ground(-713,-151)
  const stone='#897a67'
  const slab=(x1,z1,x2,z2,bottom,top,c) =>
    b.box((x1+x2)/2, y+(bottom+top)/2, (z1+z2)/2, x2-x1,top-bottom,z2-z1,c)
  slab(-756,-191,-680,-113,-2,14, paper)
  slab(-756,-189,-730,-124,13.8,18.4, coping)
  slab(-757,-190,-729,-122,18.4,18.85, light)
  slab(-750,-134,-740,-121,18.7,23.15,'#bcbab0')
  slab(-713,-155,-699,-146,14,18.65,'#bdb8aa')
  slab(-779,-189,-756,-83,-2,2.85,'#938f82')
  for (const x of [-756.15,-729.85]) {
    for(let i=0; i<10; i++) {
      const z = -186+6*i
      b.quad([x,y+15,z],[x,y+15,z+5.6],[x,y+18,z+5.6],[x,y+18,z],glass,1,roomGlow(x,y+15,z))
    }
  }
  // Fit the wings as rigid blocks so the cap, fascia and rows of columns
  // stay aligned as they turn the corner.
  function wing(x,z,yaw) {
    const co=Math.cos(yaw), si=Math.sin(yaw)
    return (u,h,v,w,r,d,c) => b.box(x+co*u+si*v,y+h,z-si*u+co*v,w,r,d,c,yaw)
  }
  const north=wing(-691,-194,.325)
  north(-3,4.25,0,25,11.6,44,stone)
  north(-2,7.1,0,32,4.85,44.5,paper)
  north(-5,11.6,0,22,4.12,43,glass)
  north(-.5,13.7,0,32,.49,45,coping)
  // Eight segments per opening. Model the hole rather than a dark decal.
  for(let j=0;j<10;j++) {
    const t=-20+j*4.35
    const edge=(a,outer)=>{
      const u=Math.cos(a), v=Math.sin(a)
      const r=outer ? 2.01/Math.max(Math.abs(u),Math.abs(v)) : .95
      const offset = 11.9 + r*u
      return [-691 + offset*Math.cos(.325)+t*Math.sin(.325),y+11.5+r*v,
        -194-offset*Math.sin(.325)+t*Math.cos(.325)]
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, next=(i+1)*Math.PI/4
      b.quad(edge(a,true),edge(next,true),edge(next,false),edge(a,false),coping)
    }
  }
  // Low stone walk and the thin white frame along Lake.
  slab(-682,-182,-674,-111,-2,9.25,stone)
  slab(-683,-181,-673,-111,8.95,9.51,paper)
  slab(-683,-177,-676,-114,9.5,13.52,glass)
  slab(-685,-182,-673,-110,13.46,14.15,coping)
  for(let j=0; j<11; j++) {
    const z=-175+5.7*j
    slab(-677,z,-674,z+.62,9.48,13.46,coping)
    if(j!==8) slab(-674.25,z,-673.85,z+4.5,3.5,6.7,glass)
  }
  const south=wing(-704,-107,.35)
  south(0,4,0,72,11.4,21,stone)
  south(0,10.15,0,73,1.5,22,paper)
  south(-9,12.3,-3,49,4.2,14,coping)
  // The entry sits just north of the angled return. A rounded, shallow
  // canopy stands out against the dark storefront from the east.
  slab(-674.2,-132,-673.68,-117,.96,8.6,glass)
  for(const z of [-130,-119]) {
    const bottom=ground(-670.3,z)-.2, rise=y+8.99-bottom
    b.box(-669,bottom+rise/2,z,.65,rise/Math.cos(.29),.65,light,0,-.29)
  }
  const hub=[-673,y+8.93,-124.5]
  const rim=i=>[-673+10*Math.sin(i),hub[1],hub[2]+10*Math.cos(i)]
  for(let i=0;i<10;i++){
    const a=rim(i*Math.PI/10),d=rim((i+1)*Math.PI/10)
    for(const v of [hub,a,d]) b.vertex(...v,light)
    b.quad([a[0],a[1]-.57,a[2]],[d[0],d[1]-.57,d[2]],d,a,coping)
  }
}

// One foliage draw with the same mantle of leaves, wind and alpha test as
// the near campus trees. The trunks share the opaque building draw.
export function lakeCrowns(source, ground) {
  const row = []
  allees((x,z,h,r,bloom)=>row.push([x,z,h,r,bloom]))
  const leaves = new InstancedMesh(source.geometry, source.material, row.length)
  const frame = new Object3D(), tint = new Color()
  leaves.name = 'South Lake canopies'
  row.forEach(([x,z,h,r,bloom],i)=>{
    frame.position.set(x,ground(x,z),z)
    frame.rotation.y = z * .748
    frame.scale.set(r*2.42,h,r*2.23)
    frame.updateMatrix()
    leaves.setMatrixAt(i,frame.matrix)
    if (bloom) tint.setRGB(1.34,1.05,1.64)
    else tint.setRGB(.96,1.07,.89)
    leaves.setColorAt(i,tint.multiplyScalar(.9+.17*Math.cos(z)))
  })
  leaves.computeBoundingSphere()
  return leaves
}

export function lakeAvenue(batch,ground,table) {
  terraces(batch,ground)
  bullocks(batch,ground)
  // Only the end stalls are near enough for the roofline to read from
  // Mentor. Give those cars volume in the same draw as the buildings.
  shopperBays((x,z,paint)=>{
    if(!paint || x<=-529) return
    const y=ground(x,z), tall=Math.sin(z)>0
    const roof=y+(tall?1.65:1.42), waist=y+.89, s=tall?1.34:.99
    batch.box(x,y+.19,z,1.67,.44,3.74,'#303438')
    batch.box(x,y+.61,z,1.89,.59,4.22,paint)
    for (const side of [-1,1]) {
      const wide=x+side*.926, narrow=x+side*.773
      batch.quad([wide,waist,z-1.68],[wide,waist,z+1.68],
        [narrow,roof,z+s],[narrow,roof,z-s],'#304552')
      const a=z+side*1.68, b=z+side*s
      batch.quad([x-.926,waist,a],[x+.926,waist,a],
        [x+.773,roof,b],[x-.773,roof,b],'#3e5360')
    }
    batch.quad([x-.773,roof,z-s],[x-.773,roof,z+s],[x+.773,roof,z+s],[x+.773,roof,z-s],paint)
  })
  allees((x,z,h)=>{
    const y=ground(x,z), t=y+h*.73
    batch.quad([x,y-.4,z-.21],[x,y-.4,z+.21],[x,t,z+.15],[x,t,z-.15],'#625344')
    batch.quad([x-.21,y-.4,z],[x+.21,y-.4,z],[x+.15,t,z],[x-.15,t,z],'#625344')
  })
  const mesh=batch.mesh(table)
  mesh.name='South Lake Avenue'
  mesh.castShadow=false
  mesh.geometry.computeBoundingBox()
  mesh.geometry.computeBoundingSphere()
  return mesh
}
