import { gymPoint, gymYaw } from '../braun/braunPlan'
import { gardenTile } from '../grounds/planting'
import { tube } from './tennisCrossing'
import { strapLeaves } from '../grounds/strapLeaves'

// The short portable stand on the first-base side. B23 seat returns
// cluster at .40, .60 and .78 m, over about 4.3 m of pavement.
// Two places on the front plank leave the curb and rear lane clear.
const front=387.36, width=4.26, middle=-184.69
const plank='#c9d0d0', steel='#818a8d', iron='#363537'
function stand(b,ground){
  const base=ground(middle,front)
  for(let row=0;row<3;row++){
    const z=front+row*.452,y=base+.42+row*.186
    b.beam(middle,y-.03,z,width,.06,.235,plank)
    if(!row){
      for(const s of [-1,1])
        b.bench(middle+s*width/4,z,y,width/2,.281,Math.PI)
    } else {
      // The footboard sits in front. Do not mirror that overhang out
      // into the turning lane behind the last plank.
      b.contacts.box(middle,z-.033,width,.346,0,base-.17,y)
      b.contacts.box(middle,z-.192,width,.144,0,base-.17,y-.21)
      b.box(middle,y-.233,z-.192,width,.045,.144,steel)
    }
    for(const dx of [-1.891,0,1.891]){
      const x=middle+dx, bottom=ground(x,z)-.064
      b.beam(x,(bottom+y)/2-.019,z,.062,y-bottom-.038,.066,steel)
      if(row)b.beam(x,y-.276,z-.128,.057,.05,.311,steel)
    }
  }
  b.fine(()=>{
    for(const side of [-1,1]){
      const x=middle+.946*side
      for (const s of [-1,1]) b.box(x,base+.371,front+.905,2.018,.035,.042,iron,0,.354*s)
    }
  })
}

// Space the four orange hoops off the facade along the brick band.
function rack(b,ground,v){
  const [x,z]=gymPoint(9.55,v), y=ground(x,z)
  const path=[[-.343,-.066]]
  for(let i=0;i<=8;i++){
    const a=i*Math.PI/8
    path.push([-.343*Math.cos(a),.493+.343*Math.sin(a)])
  }
  path.push([.343,-.066])
  const point=([r,h,t])=>{
    const [a,d]=gymPoint(9.55+t,v-r)
    return [a,y+h,d]
  }
  // Rotate the entire tube, including its cross-section, into the bay.
  b.fine(()=>tube({quad:(a,c,d,e,t)=>b.quad(point(a),point(c),point(d),point(e),t)},0,path,'#cd522c'))
  b.contacts.box(x,z,.737,.059,gymYaw,y-.09,y+.86)
}

// Facilities bed 709. Keep the entry paving on the exterior of the lip.
const bed=[[-190.12,393.76],[-190.11,397.83],[-189.22,399.25],[-187.22,398.18]]
const soil=ground=>ground(-189.28,396.99)+.378
export function porchHerbs(tiles,ground){
  const y=soil(ground)
  for (let i=0;i<8;i++)for(let j=0;j<3;j++){
    const x=-189.86+i*.293, z=397.48+i*.064-j*.312
    if(z<394.32+(x+190.1)*1.524)continue
    tiles[gardenTile(x,z)]?.push([x,y,z,.316+.075*Math.cos(i*3+j*1.58),{
      turn:1.454*i+j*2.51,rise:1.59,tint:j===1?[1.32,1.32,2.9]:[.96,1.16,1.72],
    }])
  }
}
function planter(b,ground){
  const y=soil(ground)
  b.quad(...bed.map(([x,z])=>[x,y,z]),'#776148')
  for(let i=0;i<4;i++){
    const [x,z]=bed[i], [X,Z]=bed[(i+1)%4]
    const l=Math.hypot(X-x,Z-z),a=Math.atan2(z-Z,X-x)
    const u=(x+X)/2,v=(z+Z)/2
    b.box(u,y-.286,v,l+.104,.589,.135,'#ebd7bd',a)
    b.beam(u,y+.036,v,l+.163,.075,.201,'#bcb4a7',a)
  }
  b.contacts.polygon(bed,y-.642,y+.075,.1)
}

export function fieldPorch(b,ground){
  stand(b,ground)
  for(let i=0;i<4;i++)rack(b,ground,4.12+.932*i)
  planter(b,ground)
  // Posts and leaf groups fitted to the filmed walk, September 2024.
  for(const z of [389.25,391.16]){
    const x=-191.57, y=ground(x,z)
    b.contacts.circle(x,z,.067,y-.25,y+.992)
    b.cyl(x,y+.441,z,.063,1.101,'#292c2d')
    b.cyl(x,y+.886,z,.065,.045,plank)
  }
  b.fine(()=>{
    const colors=['#527049','#819a7a','#618062']
    for(const x of [-207.11,-200.46,-197.05]){
      for(const dx of [-.23,.2]){
        const z=393.14+.08*Math.sin(x*2+dx)
        strapLeaves(b,x+dx,ground(x+dx,z),z,-Math.round(x+dx),1.65,1.17,colors)
      }
    }
  })
}
