import { hedge, lamp, rack } from '../grounds/walkDetails'
import { keckApproach } from './keckApproach'
import { tolmanPorch } from '../tolman/tolmanPorch'
import { keckCanopy, keckReturn } from './keckReturn'

const white='#f8f6ed', wood='#54382e', iron='#4d5658', glass='#466875', clay='#b45735'
const sides=[-1,1]

// The mapped house and auditorium share number 127. Eaves, porches and
// panel spacing estimated from the July 2024 Lura and service drive views.
export function keckBuilding(b,o){
  const y=o.base
  function slab(x,z,w,d,h,c=white){
    b.box(x,y+h/2-1,z,w,h+2,d,c)
  }
  if(o.house){
    // Local ridge runs north/south, or turns across the two cross wings.
    function gable(x,z,w,d,across=false){
      const box=(u,v,t,W,H,D,c,slope=0)=>b.box(x+(across?t:u),y+v,z+(across?-u:t),W,H,D,c,across?Math.PI/2:0,slope)
      const rise=w*.19, run=w/2+.36, pitch=Math.atan(.38)
      box(0,.5,0,w,4.6,d,white)
      for(const s of sides){
        const end=(u,v)=>[x+(across?s*d/2:u),y+v,z+(across?-u:s*d/2)]
        b.quad(end(-w/2,2.79),end(w/2,2.79),end(0,2.8+rise),end(0,2.8+rise),white)
        const tile=(t,D,H,c)=>box(s*run/2,2.85+rise-run*.19,t,run/Math.cos(pitch),H,D,c,-s*pitch)
        tile(0,d+.48,.15,clay)
        for(let t=-d/2;t<d/2;t+=.27)tile(t,.085,.21,'#cc7145')
        for(let t=-d/2;t<d/2;t+=.72)box(s*w/2,2.58,t,.65,.13,.105,wood)
      }
      box(0,2.9+rise,0,.23,.19,d+.55,clay)
    }
    gable(-83.1,-233,8.15,20.8)
    gable(-91.7,-239.55,5.82,9.7,true)
    gable(-87.7,-225.38,6.38,6,true)
    gable(-87.7,-214.6,5.84,15.3)
    slab(-85.85,-243.76,1.88,.95,4.69)
    slab(-87.76,-206.75,1.73,.94,4.65)
    function sash(x,z,a,door=false){
      const v=door?1:1.53,w=door?1.04:1.28,H=door?2.32:1.3
      const bar=(u,h,t,W,B,c)=>b.box(x+u*Math.cos(a)+t*Math.sin(a),y+h,z-u*Math.sin(a)+t*Math.cos(a),W,B,.08,c,a)
      bar(0,v,.04,w,H,wood)
      if(door){bar(.36,1,.13,.07,.16,'#c7a675');return}
      bar(0,v,.1,w-.14,H-.14,'#343838')
      for(const s of sides){
        bar(s*.2,v,.16,.04,H,wood)
        bar(0,v+s*.2,.16,w,.042,wood)
        bar(s*.87,v,.045,.45,H,wood)
      }
    }
    // West j=1 at 249 s: 5 x 4 lights split 1+3+1, no shutters. Size is
    // estimated; the sill is 1 m over the pavement at 5.1.
    function wideSash(x,z){
      const w=2.4,H=1.34,sill=6.1,v=sill+H/2,lit=w-.14
      const bar=(u,h,t,W,B,D,c)=>b.box(x-t,h,z+u,W,B,D,c,-Math.PI/2)
      bar(0,v,.03,w,H,.08,wood)
      bar(0,v,.05,lit,H-.14,.06,'#384447')
      for(const s of sides)bar(s*lit*.3,v,.08,.09,H-.02,.07,wood)
      bar(0,sill-.03,.1,w+.12,.07,.2,'#4a3329')
      b.fine?.(()=>{
        for(const s of sides)bar(s*lit*.1,v,.07,.032,H-.04,.05,wood)
        for(let j=-1;j<=1;j++)bar(0,v+j*(H-.14)/4,.068,w-.04,.032,.05,wood)
      })
    }
    for(let j=0;j<5;j++){
      sash(-79.02,-241+j*3.93,Math.PI/2,j===0||j===3)
      if(j===2)sash(-87.18,-241+j*3.93,-Math.PI/2,true)
    }
    for(const s of sides){
      if(s<0)sash(-93,-239.55+s*2.91,Math.PI)
      for(let j=0;j<4;j++){
        const x=-87.7+s*2.92,z=-209.6-j*3.34
        if(s<0&&j===1)wideSash(x,z)
        else sash(x,z,s*Math.PI/2,j===2)
      }
    }
    sash(-80.96,-243.4,Math.PI)
    sash(-96.55,-239.55,-Math.PI/2)
    tolmanPorch(b)
    // Exposed rafters on the east veranda and the garden porch.
    for(const [x,z,len,n] of [[-79,-233.7,19.8,6],[-84.77,-218,8.6,3]]){
      b.box(x+1,y+2.61,z,2.47,.17,len,clay,0,-.14)
      b.box(x+1.95,y+2.32,z,.19,.22,len,wood)
      b.tread(x+.91,y-.6,z,1.97,1.2,len,'#a56346')
      for(let j=0;j<n;j++)slab(x+1.95,z+(j/(n-1)-.5)*(len-.54),.45,.54,2.32)
      for(let j=.1;j<len;j+=.28){
        b.box(x+1,y+2.68,z-len/2+j,2.52,.12,.1,'#cb7048',0,-.14)
        if(Math.round((j-.1)/.28)%3===0)b.box(x+1,y+2.45,z-len/2+j,2.52,.12,.1,wood,0,-.14)
      }
    }
    return
  }

  const h=o.h
  slab(-112.69,-243.65,20.42,12,h)
  slab(-120,-235.75,6,3.86,h)
  slab(-106.58,-229.8775,8.32,15.655,3.4)
  b.box(-112.74,y+h,-243.65,20.69,.12,12.15,'#d6d9d3')
  for(const v of [1.12,1.98,4.53])
    b.box(-112.93,y+v,-249.67,20.92,.024,.04,'#d2d2ca')
  for(let j=0;j<6;j++){
    b.box(-121.8+j*3.47,y+h/2,-249.67,.021,h,.043,'#d4d4cd')
    if(j%2)b.box(-121.8+j*3.47,y+1.55,-249.69,1.35,.79,.08,'#c4c4bb')
  }
  // West elevation, north to south. The white return and bronze wall
  // project independently beyond the two-storey glazed entry.
  slab(-123.23,-249.4,.72,.5,h)
  slab(-122.95,-247.975,.16,2.35,h,glass)
  b.box(-123.07,y+3.12,-247.975,.12,.2,2.35,white)
  b.box(-123.06,y+h/2,-248,.07,h,.045,iron)
  b.box(-123.09,y+1.51,-247.4,.1,3.02,1.19,white)
  b.box(-123.16,y+1.78,-247.4,.05,2.34,1.02,glass)
  b.box(-123.22,y+1.18,-247.85,.08,.33,.05,iron)
  slab(-123.19,-241.65,.62,10.3,h,'#796652')
  for(let j=1;j<5;j++)b.box(-123.506,y+h/2,-246.8+j*2.06,.02,h,.021,'#655747')
  b.box(-123.51,y+2.71,-241.65,.02,.026,10.3,'#655747')
  for(const z of [-239.6,-238.42])b.box(-123.53,y+1.03,z,.06,2.56,1.16,'#71604f')
  // The low glass link ends at the older house.
  b.box(-99.45,y+3.38,-240,6.27,.36,5.49,white)
  b.box(-99.45,y+1.15,-240,6.16,4.12,4.61,glass)
  for(let j=0;j<5;j++)b.box(-102.39+1.48*j,y+1.61,-240,.07,3.25,4.76,white)
  keckReturn(b,y)
  b.box(-102.38,y+1.44,-230.07,.16,3.87,16.61,glass)
  keckCanopy(b,y,-101.67,-230.34,2.3,16.48)
  for(let j=0;j<=10;j++)b.box(-102.24,y+1.43,-238+j*1.624,.16,4.1,.067,white)
  for(const x of [-120.5,-113.9]){
    b.box(x,y+5.7,-237.04,4.98,1.69,1.41,'#e4e5df')
    b.box(x,y+7.47,-241,4.64,.65,2.51,'#b4b9bb')
    for(let j=-2;j<=2;j++)b.box(x+j*1.16,y+5.7,-236.27,.055,1.91,.12,iron)
  }
}

export function receivingWall(i,L,h,plane,box){
  plane(0,-4,L,h+4,0,white)
  box(L/2,h,L+.08,.1,.03,.14,'#dadbd8')
  if(i!==6)return
  for(let j=1;j<4;j++)box(j*L/4,2,.018,5,.014,.02,'#d7d7d2')
  box(L/2,1.94,L,.02,.02,.03,'#d7d7d2')
  box(1.25,1.49,1.16,1.14,.07,.15,white)
  box(1.25,1.49,1,.99,.16,.05,'#293338')
  for(const s of sides){
    box(3.39+s*.59,1.12,1.18,2.62,.06,.14,'#a8aaaa')
    box(3.39+s*.59,1.12,1.12,2.56,.14,.07,'#e2e5e3')
    box(3.39+s*.09,1.06,.05,.25,.2,.08,iron)
    box(6.97+s*.29,2.91,.045,5.84,.28,.06,iron)
  }
  for(let j=0;j<18;j++)box(6.97,.41+j*.31,.59,.04,.29,.06,iron)
  for(let j=0;j<3;j++){
    box(5.12+j*.14,1.29+j*.08,.081,2.92+j*.16,.16,.095,iron)
    box(4.66+j*.07,2.75+j*.16,.99+j*.14,.084,.16,.095,iron)
  }
}

export function keckCourt(b,g){
  const y=g(-84,-247)+.62
  const paving='#d4bd9e'
  function stairs(x,z,s,count,low,high,width){
    const rise=(high-low)/count,run=count*.38
    for(let j=0;j<count;j++)b.tread(x,low+rise*(j+1)-.55,z+s*(j+.5)*.38,width,1.1,.38,paving)
    b.steps.flight(x,z,0,s,run,width,true)
    for(const side of sides){
      const u=x+side*(width/2-.065)
      for(const k of [0,1])b.cyl(u,low+.45+k*rise*count,z+s*k*run,.029,.92,white)
      b.box(u,low+.9+rise*count/2,z+s*run/2,.06,.06,Math.hypot(run,count*rise),white,0,0,-s*Math.atan2(count*rise,run))
    }
  }
  // End the approach exactly at the south porch tile edge.
  stairs(-83.72,-203.64,-1,6,g(-83.72,-203.64),y,1.97)
  b.tread(-83.72,y-.6,-209.81,1.97,1.2,7.78,paving)

  // The Lura approach crosses the east ramp between two short flights.
  const low=g(-78.05,-249.4), mid=low+.6*(y-low)
  // Both faces have the same low horizontal joint. The existing
  // broadBarrier covers these walls and the east garden screen.
  for(const [x,w] of [[-75.215,3.55],[-90.71,23.2]]){
    b.box(x,low+.54,-249.2,w,2.26,.34,white)
    b.fine?.(()=>b.box(x,low+.78,-249.373,w,.014,.011,'#b7b1a4'))
  }
  stairs(-78.05,-249.4,1,3,low,mid,2.12)
  b.tread(-78.05,mid-.55,-247.33,2.12,1.1,1.86,paving)
  stairs(-78.05,-246.4,1,2,mid,y,2.12)
  b.tread(-78.05,y-.6,-244.62,2.12,1.2,2.04,paving)

  // Match the sloping slab's top face to the indexed walking plane.
  const end=g(-62.4,-247.33)+.045, length=14.59, slope=(end-mid)/length
  const a=Math.atan(slope), center=(mid+end)/2
  b.box(-69.695+.35*Math.sin(a),center-.35*Math.cos(a),-247.33,length/Math.cos(a),.7,1.86,paving,0,a)
  b.steps.add(-69.695,center-.35,-247.33,length,.7,1.86,paving,0,slope)
  keckApproach(b, g, x => center + (x + 69.695) * slope)
  b.box(-78,g(-78,-215)+.21,-215,.34,1.74,18.1,white)
  hedge(b,g,-78.59,-223.45,0,17,2.13)
  hedge(b,g,-76.3,-249.97,5.6,0,.59,"#f3a644")
  hedge(b,g,-93,-249.97,13.15,0,.64,"#f3a644")
  hedge(b,g,-112,-213,8,0,1.46)
  // The clipped row follows the shutters. Leave the passage open to the south.
  hedge(b,g,-91.75,-227.08,0,3.64,1.04)
  lamp(b,g,-105,-214)
  rack(b,g,-141,-208)
  lamp(b,g,-131,-222)
}
