import { engrave } from '../broad/broadLettering'

// Broad crowns in the west grove, along Wilson and beyond the parking
// aisle. Heights follow local maxima in LA B23, positions and widths
// fitted to the beds and the walk. Keep the lane open between the piers.
const canopy = [
  [-235.07,538.46,10.84,.058,1.19],
  [-226.38,536.93,12.2,.014,.91],
  [-222.78,545.67,15.41,-.03,1.07],
  [-227.31,549.9,10.54,-.042,.97],
  // The walk shows both trunks on the grove side of the sidewalk,
  // leaning out over the cars where the top returns appear.
  [-235.11,549.16,13.98,.174,1.03],
  [-235.21,557.82,10.99,.158,1.13],
  [-228.29,560.31,17.2,-.066,.96],
  [-218.12,558.93,14.82,-.012,1.08],
  [-208.48,564.73,13.27,.016,1.18],
  [-226.73,585.3,17.17,-.042,1.08],
  [-231.8,597.46,14.8,.018,1.14],
  [-255.89,559.32,9.18,.028,1.06],
  [-258.74,549.35,8.7,.047,1.15],
  [-256.75,537.42,7.38,-.048,.92],
  [-254.33,601.55,13.06,.012,1.21],
]
export function parkGrove(trees, shade) {
  for (const [x,z,h,lean,width] of canopy) {
    trees.push([x,z,0,h,lean,0,false,width])
    shade(x,z,h*.44,'#31241b91','#352f2352')
  }
}

// Exposed leaf litter in the 2024 walk. Preserve the short paved spur.
export function parkSoil(line) {
  line([[-236.06,531.05],[-230.06,530.52],[-223.45,540],[-224.11,562],
    [-228.8,572.32],[-235.89,572.49],[-235.93,564.11],[-233.13,562.43],
    [-233.78,560.72],[-235.94,561.69]],'#986e50')
}

const iron = '#464745', stone = '#b09d86'
const rocks = ['#d7bea1','#8d7767','#9e9484','#bba489','#cdc4ad']
const x = -228.81
const pickets = x-.022
function patch(b, face, width, height, index) {
  const a=width/2-.012, h=height/2-.01, d=.009*Math.sin(4*index)
  b.quad(face(-a,-h+d),face(a-.011,-h),face(a,h-d),face(-a+.013,h),rocks[index%5])
}

function pier(b, z, y, sideOfLane) {
  b.box(x,y+.98,z,.818,2.29,.81,stone)
  // Only the Wilson face and return facing the driveway are visible.
  // Put the stone courses in the same near batch as the pickets.
  b.fine(()=>{
    for (let row=0;row<8;row++) {
      const left=row%2 ? .331 : .478
      for (const side of [0,1]) {
        const w=side ? .82-left : left
        const p=(side ? left : 0)+w/2-.41, h=y+.123+.266*row
        patch(b,(u,v)=>[x-.427,h+v,z+p+u],w,.252,row*2+side)
        patch(b,(u,v)=>[x+p+sideOfLane*u,h+v,z+.421*sideOfLane],w,.252,row*3+side)
      }
    }
  })
}

function panel(b,y,z,w,h,paper,ink) {
  const depth=.035
  const face=(u,v)=>[pickets-depth-.002,y+v,z+u]
  // Seat the backs into the bars so they do not shimmer from the field.
  b.box(pickets-depth/2+.001,y,z,depth+.002,h,w,paper)
  engrave(path=>b.quad(...path.map(p=>face(...p)),ink),
    'TOURNAMENT PARK',-.456*w,.912*w,.5*h-.129,.083)
  // Suggest the print texture of the rules panel without inventing copy.
  const count=h>1?10:2
  for (let i=0;i<count;i++){
    const u=w*(.22+.2*Math.sin(i*1.74)), v=h*.5-.23-.081*i
    b.quad(face(-.4*w,v),face(u,v),face(u,v+.019),face(-.4*w,v+.019),ink,.81)
  }
}

function sideRail(b, ground, z, dir) {
  const bay=2.18
  for(let i=0;i<3;i++){
    const centre=x+dir*bay*(i+.5)
    const y=ground(centre,z)
    b.box(centre,y+1.916,z,bay,.046,.05,iron)
    b.box(centre+dir*bay/2,y+.918,z,.084,2.093,.077,iron)
    b.fine(()=>{
      b.box(centre,y+.189,z,bay,.041,.04,iron)
      for(let j=0;j<13;j++){
        const u=centre+bay*((j+.5)/13-.5)
        const a=z+dir*.021
        b.quad([u-dir*.017,y+.09,a],[u+dir*.017,y+.09,a],
          [u+dir*.017,y+2.017,a],[u-dir*.017,y+2.017,a],iron)
      }
    })
  }
}

// The walking boundary ends at z=561. Keep this scenery entirely on
// the far side. B23 resolves the west fence and two-metre stone end.
// The sign positions and colour pattern follow the 2024 tour.
export function tournamentGate(b, ground) {
  const begin=562.5, end=572.64, n=4, span=(end-begin)/n
  const y=ground(x,end)
  pier(b,end,y,1)
  pier(b,579.04,ground(x,579.04),-1)
  sideRail(b,ground,end,1)
  sideRail(b,ground,579.04,-1)
  for(let i=0;i<n;i++){
    const z=begin+span*(i+.5), base=ground(x,z)
    b.box(x,base+.124,z,.352,.591,span,stone)
    b.box(x,base+1.965,z,.051,.047,span,iron)
    b.box(x,base+.468,z,.05,.056,span,iron)
    b.box(x,base+1.19,z-span/2,.065,1.64,.068,iron)
    b.fine(()=>{
      for(let j=0;j<15;j++){
        const u=z+span*((j+.5)/15-.5), a=pickets
        b.quad([a,base+.41,u-.016],[a,base+.41,u+.016],
          [a,base+2.04,u+.016],[a,base+2.04,u-.016],iron)
      }
      // Stagger the fieldstone independently of the picket spacing.
      for(let row=0;row<2;row++){
        const count=row===0 ? 8 : 10
        for(let k=0;k<count;k++){
          const dz=(k+.5)*span/count-span/2, n=k+row*2+i
          const seam=.009*Math.cos(n*5.6)
          const mid=base+.045+.24*row+seam*.5
          patch(b,(du,dv)=>[x-.192,mid+dv,z+dz+du],span/count,
            .222+(row===0 ? seam : -seam),n)
        }
      }
    })
  }
  b.fine(()=>{
    panel(b,y+1.33,569.47,1.139,1.212,'#643f39','#e8dbcc')
    panel(b,y+1.719,571.1,1.629,.578,'#ac6753','#ffead6')
  })
}
