import { poolFaces } from './poolWalk'
import { athleticMark } from './athleticMark'
import { sites } from '../tennis'

// C45 spectator bays. Heights relative to the middle of each frame,
// from the three low lines in the B23 point cloud. All dimensions in m.
const seats = [[-35.43,260.76],[-35.58,335.48]]
const zinc = '#c2c5c3', rail = '#8b908f', orange = '#c9472a'
const entrance = { x:-36.75, z:216.18, w:.918, h:2.34, d:.099 }
export const principles = ['Develop','Collaborate','Compete','Excel','Transform']

// Reuse the spacing of the actual fence posts. Each flag extends into
// the court above the windscreen line, leaving the walk and gates clear.
function boards(ground, draw) {
  const p = entrance
  draw(p.x,ground(p.x,p.z)+p.h/2,p.z,p.w,p.h,p.d,-1)
  const s = sites[1], row = s.d / s.rows
  const panel = (row/2 - 1.12) / Math.ceil((row/2-1.12)/3.1)
  for (let i=0;i<principles.length;i++) {
    const z=s.z+Math.floor(i/2)*row+(i%2?row/2+1.12:0)+panel
    draw(s.x+.434,ground(s.x,z)+2.746,z,.858,1.075,.044,i)
  }
}

// Trunk locations follow the low vertical clusters along the west verge.
// Keep the two paved bays, the diagonal crossing and the pool ramp open.
const verge = [
    [-37.4,225.7,12.8,.04,1.06],[-37.57,235.37,11.72,-.029,1.09],
    [-38.17,245.33,9.23,.024,.88],[-37.89,274.36,9.64,.046,1.12],
    [-37.96,283.69,9.29,.031,1.22],[-37.89,292.94,9.1,-.023,.99],
    [-37.82,302.32,10.61,-.014,1.06],[-37.78,311.6,9.96,.033,1.07],
    [-37.75,320.51,9.44,-.027,.98],[-38.25,346.5,11.57,.034,1.02],
    [-38.27,356.18,11.4,-.048,.96],
]

export function plantCourtVerge(trees,shade) {
  for (const [x,z,h,lean,spread] of verge) {
    trees.push([x,z,3,h,lean,0,false,.72*spread])
    shade(x,z,h*.42,'#41321981','#4636212e')
  }
}

// Broad crowns over the lane, with pale, single stems below them.
// Scale the leaves only so the base stays out of the bike path.
export function courtCanopy(x,z) {
  if (x> -37 || x< -39 || !verge.some(([a,b])=>a===x && b===z)) return
  return {
    width:1.55, height:1.13, offset:-.13,
    bark:[3.64,4.17,4.77], leaf:[1.24,1.54,1.18],
  }
}

export function courtSolids(ground,box,includeFront=true) {
  boards(ground,(x,y,z,w,h,d,i)=>box(x,z,w,d,0,y-h*.5-(i<0?.24:0),y+h*.5))
  for (const [x,z] of seats) {
    const base = ground(x,z)
    // The interactive seats already provide their own browser contacts.
    for (let j=includeFront?0:1;j<3;j++)
      box(x-.52*j,z,.43,5.79,0,base-.219,base+(j === 0 ? .481 : .431+.237*j))
  }
}

export function athleticsWalk(b,ground) {
  boards(ground,(x,y,z,w,h,d,i)=>{
    b.beam(x,y,z,w,h,d,orange)
    if (i<0) {
      b.beam(x,y-h/2-.09,z,w,.205,d,'#4a423e')
      b.box(x,y+h/2,z,w+.01,.018,d+.01,rail)
    } else {
      const u=x-w/2
      b.box(u,y,z,.072,h+.14,.079,rail)
      for (const sign of [-1,1]) b.box(x,y+sign*h/2,z,w,.045,.063,rail)
    }
  })
  courtSolids(ground,b.contacts.box,false)
  // Two broken rows of low plants in the mulch. End the rows before
  // the concrete spectator bay and restart beyond the diagonal link.
  b.fine(()=>{
    const leaves=['#6c793c','#9b9c52','#555e32','#b0a654']
    for (const [x,z0,n] of [[-35.96,218.3,13],[-39.07,215.27,14],[-39.07,256,6],[-36,278.87,8]]) {
      for (let i=0;i<n;i++) {
        const u=x+.11*Math.sin(i*12.9), z=z0+2.69*i+.24*Math.cos(i*31.7)
        const y=ground(u,z), size=.29+.058*Math.cos(z*1.48)
        for (let j=0;j<12;j++) {
          const a=z+2.4*j, c=Math.cos(a), s=Math.sin(a)
          const tint=leaves[j%4], lean=.09+.016*j
          b.vertex(u-.038*s,y-.042,z+.038*c,tint,.47)
          b.vertex(u+.038*s,y-.042,z-.038*c,tint,.47)
          b.vertex(u+lean*c,y+size-.53*lean,z+lean*s,tint)
        }
      }
    }
  })
  for (const [x,z] of seats) {
    const base = ground(x,z)
    for (let j=0;j<3;j++) {
      const u=x-j*.52, h=base+.431+.237*j
      b.beam(u,h-.035,z,.321,.07,5.79,zinc)
      b.box(u+.16,h-.048,z,.017,.061,5.79,rail)
      if (j) b.box(u+.219,h-.248,z,.239,.055,5.76,zinc)
      for (const dz of [-2.66,-.9,.9,2.66]) {
        const l=ground(u,z+dz)-.09
        b.beam(u,(h+l)/2-.017,z+dz,.06,h-l-.034,.052,rail)
        if (j) b.beam(u+.14,h-.299,z+dz,.31,.059,.056,rail)
      }
    }
    for (const dz of [-1.93,0,1.93])
      b.bench(x,z+dz,base+.431,1.93,.43,Math.PI/2)
    b.fine(()=>{
      // Rear X braces and longitudinal stiffener.
      b.box(x-1.04,base+.72,z,.053,.057,5.63,rail)
      for (const dz of [-1.78,0,1.78]) for (const sign of [-1,1])
        b.box(x-1.05,base+.42,z+dz,.043,.046,1.91,rail,0,sign*.366)
    })
  }
}

// Turn the tall faces sideways to use the vacant strip in the Braun
// lettering sheet. Leave four or more guard pixels around each crop.
export function entranceLabels(ctx,ground,p,uv,indices) {
  boards(ground,(x,y,z,w,h,d,i)=>{
    const tall=i<0
    const X=tall ? 422 : 728+157*i
    const Y=141, width=107, height=tall ? 278 : 134
    ctx.save()
    ctx.translate(X,Y+width)
    ctx.rotate(-Math.PI/2)
    ctx.fillStyle=orange
    ctx.fillRect(-3,-3,width+6,height+6)
    ctx.fillStyle='#f9eedb'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    if (tall) {
      ctx.fillRect(0,10,width,19)
      ctx.fillStyle='#9c311e'
      ctx.font='900 10px Arial, sans-serif'
      ctx.fillText('CALTECH ATHLETICS',width/2,20,width-5)
    }
    ctx.save()
    ctx.translate(width/2,tall?72:48)
    ctx.scale(tall?.296:.175,tall?.242:.151)
    ctx.translate(-256,-187)
    athleticMark(ctx)
    ctx.restore()
    ctx.fillStyle='#fff6e5'
    if (tall) {
      ctx.font='900 9px Arial, sans-serif'
      for (const [k,s] of principles.entries()) ctx.fillText(s.toUpperCase()+'.',32,125+31*k,55)
      ctx.translate(82,191)
      ctx.rotate(-Math.PI/2)
      ctx.font='bold 27px Arial, sans-serif'
      ctx.fillText('WELCOME',0,0,158)
    } else {
      ctx.font='900 17px Arial, sans-serif'
      ctx.fillText('CALTECH',width/2,15,width-10)
      ctx.font='bold 12px Arial, sans-serif'
      ctx.fillText('BEAVERS',width/2,78,width-24)
      ctx.font='bold 21px Arial, sans-serif'
      ctx.fillText(principles[i]+'.',width/2,108,width-6)
    }
    ctx.restore()
    const label=(pt)=>{
      const n=p.length/3
      for (const v of [-1,1]) for (const u of [-1,1]) {
        p.push(...pt(u,v))
        uv.push((X+(v<0?height:0))/1536,1-(Y+(u<0?width:0))/256)
      }
      indices.push(n,n+1,n+3,n,n+3,n+2)
    }
    // North face. A person walking south sees west on their right.
    label((u,v)=>[x-u*w*.491,y+v*h*.488,z-d/2-.007])
    if (!tall) poolFaces(i,ground,label)
  })
}
