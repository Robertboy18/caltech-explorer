import { apron, landing, lower, stair, canopy, basket, tower, lamps } from './fieldStairPlan'

const limestone='#d7cdbb', render='#e4dfd3', trim='#b9ae9e'
const grout='#83786e', concrete='#bdb9b2', railing='#9fb3a9'
const cobbles=['#ac9889','#a09087','#baa994','#8c8175','#b3a293']

// The plinths on the four piers and the service wall use the same
// rough stone. Keep the individual faces out of the distant batches.
function facing(b,x,z,w,d) {
  b.beam(x,apron+.44,z,w,1.16,d,grout)
  b.fine(()=>{
    for (const h of [0,1,2,3]) for (const side of [-1,1]) {
      const y=apron+.01+h*.248
      for (const axis of [0,1]) {
        const n=Math.ceil((axis ? d : w)/.32)
        const width=(axis ? d : w)/n
        for (let i=0;i<n;i++) {
          const j=i+h*7+axis*2+side+3
          const u=width*(i-(n-1)*.5)
          const point=(s,a)=>axis ? [x+side*(w/2+.009),y+a,z+u-side*s] :
            [x+u+side*s,y+a,z+side*(d/2+.009)]
          const l=width*.468
          b.quad(point(-l,.018),point(l,.009),point(l-.05*(j%2),.23),
            point(-l+.04*((j+1)%2),.222+.007*(j%3)),cobbles[j%cobbles.length])
        }
      }
    }
  })
  b.box(x,apron+1.035,z,w+.055,.083,d+.055,trim)
}

function equipmentRoom(b) {
  const {x,z,w,d,top}=tower
  facing(b,x,z,w,d)
  const base=apron+1.05, height=top-.035-base
  b.beam(x,base+height/2,z,w-.052,height,d-.052,render)
  b.box(x,top-.04,z,w+.023,.08,d+.023,trim)
  // Panel joints are recessed in the reference. Stop at the stone course.
  b.fine(()=>{
    for (const sign of [-1,1]) {
      const u=x+sign*(w/2-.022), v=z+sign*(d/2-.022)
      for (const y of [base+1.59,base+3.14]) {
        b.box(x,y,v,w-.063,.024,.012,trim)
        b.box(u,y,z,.012,.024,d-.063,trim)
      }
      for (const f of [-1,1])
        b.box(u,base+height/2,z+f*d/6,.012,height,.022,trim)
      for (const f of [-1,0,1])
        b.box(x+f*w/4,base+height/2,v,.022,height,.012,trim)
    }
  })
}

function shelter(b) {
  const {x,z,columns,rows,span,depth,fall,ridge}=canopy
  for (const u of columns) for (const v of rows) {
    facing(b,u,v,.607,.607)
    b.beam(u,apron+1.95,v,.41,2.1,.41,render)
    b.box(u,apron+2.53,v,.463,.079,.463,trim)
    for (const sign of [-1,1])
      b.box(u+sign*.191,apron+1.78,v,.032,1.44,.424,trim)
  }
  for (const u of columns) b.beam(u,-.025,z,.222,.393,5.97,limestone)
  for (const v of rows) b.beam(x,-.025,v,5.57,.376,.223,limestone)

  // Tile plane above, pale soffit below. Offset along the local
  // normal so the two faces stay distinct at the eaves.
  const run=span/2
  const width=Math.hypot(run,run*fall)
  for (const s of [-1,1]) {
    const slope=-s*Math.atan(fall)
    const roof=(v,d,offset,h,color)=>{
      b.box(x+s*run/2-offset*Math.sin(slope),ridge-run*fall/2+offset*Math.cos(slope),v,
        width+.015,h,d,color,0,slope)
    }
    roof(z,depth,-.068,.132,'#a55233')
    roof(z,depth-.116,-.158,.071,render)
    b.fine(()=>{
      for(let i=-14;i<=14;i++) roof(z+i*.227,.079,.012,.039,'#b96a49')
      for(let i=-4;i<=4;i++) roof(z+i*.77,.085,-.225,.104,limestone)
    })
  }
  b.box(x,ridge-.017,z,.171,.116,depth+.02,'#ac5c43')
  for (const u of columns) {
    // The bearing reaches up to the underside of the tile soffit.
    b.beam(u,.226,z,.18,.225,5.93,render)
  }
  b.fine(()=>{
    for (const v of lamps) {
      b.cyl(x,ridge-.259,v,.073,.28,trim)
      b.cyl(x,ridge-.426,v,.247,.092,'#fff3d2')
      b.cyl(x,ridge-.367,v,.25,.046,limestone)
    }
  })
}

function guard(b,x,z,w,d) {
  const side=w>d
  const length=side?w:d
  for (const h of [.10,.85,1.04])
    b.box(x,apron+h,z,w,.043,d,railing)
  for (const e of [-.5,.5])
    b.beam(x+(side?e*w:0),apron+.502,z+(side?0:e*d),.065,1.11,.065,railing)
  b.fine(()=>{
    const n=Math.ceil(length/.145)
    for (let i=1;i<n;i++) {
      const f=i/n-.5
      // Two diagonals give a thin rod a visible edge from either
      // direction in the double-sided street batch.
      const u=x+(side?f*w:0), v=z+(side?0:f*d)
      for (const s of [-.009,.009]) {
        const base=apron+.101, top=apron+.855
        b.quad([u-.009,base,v-s],[u+.009,base,v+s],
          [u+.009,top,v+s],[u-.009,top,v-s],railing)
      }
    }
  })
}

function stairwell(b) {
  const {west:l,turn,start,east:r,north:n,middle:m,south:s}=stair
  const w=r-l, d=s-n
  const h=apron-lower, top=apron+.016
  for(const z of [n,s]) {
    b.beam((l+r)/2,top-h/2-.05,z,w,h+.1,.081,concrete)
    guard(b,(l+r)/2,z,w,.047)
  }
  b.beam(l,top-h/2-.05,m,.082,h+.1,d,concrete)
  guard(b,l,m,.047,d)
  b.beam(r,top-h/2-.05,(m+s)/2,.082,h+.1,d/2,concrete)
  guard(b,r,(m+s)/2,.047,d/2)
  b.beam((turn+r)/2,top-h/2-.05,m,r-turn,h+.1,.08,concrete)
  guard(b,(turn+r)/2,m,r-turn,.047)
  // Both handrails follow the stair pitch at constant height.
  const run=start-turn, drop=apron-landing
  // Only the top bracket lands above the retaining wall. Carry it
  // on a full post between the concrete and the horizontal rail.
  b.beam(turn+.87*run,apron+.42,n,.057,.89,.057,railing)
  for (const [z,y,slope] of [[n+.088,apron,1],[s-.088,landing,-1]]) {
    b.rail((start+turn)/2,y+.809-drop/2,z,.031,Math.hypot(drop,run),
      '#61756d',0,slope*Math.atan2(drop,run)-Math.PI/2)
    for (const f of [.12,.87]) {
      b.box(turn+f*run,y+.809-drop/2+slope*drop*(f-.5),z+(z<m?-.042:.042),
        .052,.06,.092,'#69766c')
    }
  }
}

export function fieldStair(b) {
  equipmentRoom(b)
  shelter(b)
  stairwell(b)
  const [x,z]=basket
  b.cyl(x,apron+.445,z,.279,.892,'#bcab96')
  b.cyl(x,apron+.87,z,.294,.105,'#34312d')
  b.cyl(x,apron+.93,z,.218,.026,'#191c1c')
}
