import { hedge, lamp, rack } from './walkDetails'
import { table } from './commons'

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
    for(let j=0;j<5;j++){
      sash(-79.02,-241+j*3.93,Math.PI/2,j===0||j===3)
      sash(-87.18,-241+j*3.93,-Math.PI/2,j===2)
    }
    for(const s of sides){
      sash(-93,-239.55+s*2.91,s<0?Math.PI:0)
      for(let j=0;j<4;j++)sash(-87.7+s*2.92,-209.6-j*3.34,s*Math.PI/2,j===2)
    }
    sash(-80.96,-243.4,Math.PI)
    sash(-96.55,-239.55,-Math.PI/2)
    // Exposed rafters on the east veranda and the garden porch.
    for(const [x,z,len,n] of [[-79,-233.7,19.8,6],[-84.77,-218,8.6,3]]){
      b.box(x+1,y+2.61,z,2.47,.17,len,clay,0,-.14)
      b.box(x+1.95,y+2.32,z,.19,.22,len,wood)
      b.tread(x+1,y-.12,z,2.2,.24,len,'#a56346')
      for(let j=0;j<n;j++)slab(x+1.95,z+(j/(n-1)-.5)*(len-.54),.45,.54,2.32)
      for(let j=.1;j<len;j+=.28){
        b.box(x+1,y+2.68,z-len/2+j,2.52,.12,.1,'#cb7048',0,-.14)
        if(Math.round((j-.1)/.28)%3===0)b.box(x+1,y+2.45,z-len/2+j,2.52,.12,.1,wood,0,-.14)
      }
    }
    return
  }

  const h=o.h
  slab(-112.94,-243.65,20.92,12,h)
  slab(-120,-235.75,6,3.86,h)
  slab(-106.58,-229.58,8.32,16.25,4.14)
  b.box(-112.94,y+h,-243.65,21.09,.12,12.15,'#d6d9d3')
  for(const v of [1.12,1.98,4.53])
    b.box(-112.93,y+v,-249.67,20.92,.024,.04,'#d2d2ca')
  for(let j=0;j<6;j++){
    b.box(-121.8+j*3.47,y+h/2,-249.67,.021,h,.043,'#d4d4cd')
    if(j%2)b.box(-121.8+j*3.47,y+1.55,-249.69,1.35,.79,.08,'#c4c4bb')
  }
  b.box(-123.41,y+h/2,-241.04,.2,h,12.17,'#9b905e')
  for(const z of [-248.58,-247.41]){
    b.box(-123.42,y+3.46,z,.14,6.9,1.13,glass)
    b.box(-123.53,y+1.53,z,.08,3.06,1.13,white)
    b.box(-123.6,y+1.73,z,.08,2.38,.99,glass)
    b.box(-123.68,y+1.23,z+Math.sign(-248-z)*.41,.08,.39,.056,iron)
  }
  for(const z of [-244.9,-242.4,-239,-237]){
    b.box(-123.56,y+1.13,z,.13,.76,.88,white)
    b.box(-123.68,y+2.8,z,.32,.19,.47,iron)
  }
  // The low glass link ends at the older house.
  b.box(-99.45,y+3.38,-240,6.27,.36,5.49,white)
  b.box(-99.45,y+1.15,-240,6.16,4.12,4.61,glass)
  for(let j=0;j<5;j++)b.box(-102.39+1.48*j,y+1.61,-240,.07,3.25,4.76,white)
  b.box(-106.6,y+1.68,-221.26,8.42,4.96,.41,'#bc4938')
  b.box(-104.19,y+1.44,-221,1.31,1.83,.13,glass)
  b.box(-102.38,y+1.44,-230,.16,3.87,16.75,glass)
  b.box(-101.67,y+3.8,-230,2.3,.37,17.16,white)
  for(let j=0;j<=10;j++)b.box(-102.24,y+1.43,-238+j*1.64,.16,4.1,.067,white)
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
  b.box(-80,y-.04,-247,3.55,2.12,.34,white)
  b.box(-93.14,y-.24,-247,18.34,1.54,.29,white)
  for(const [x,z,s,len] of [[-82.86,-247.5,1,3.1],[-83.72,-203.64,-1,8.7]]){
    const low=g(x,z),count=s>0?4:6,rise=(y-low)/count,run=count*.38
    for(let j=0;j<count;j++)b.tread(x,low+rise*(j+1)-.47,z+s*(j+.5)*.38,1.97,.94,.386,'#d4b997')
    b.tread(x,y-.53,z+s*(run+len/2),1.97,1.06,len,'#d4bd9e')
    b.steps.flight(x,z,0,s,run,1.97,true)
    for(const side of sides){
      for(const k of [0,1])b.cyl(x+side*.95,low+.45+k*rise*count,z+s*k*run,.029,.92,white)
      b.box(x+side*.95,low+.9+rise*count/2,z+s*run/2,.06,.06,Math.hypot(run,count*rise),white,0,0,-s*Math.atan2(count*rise,run))
    }
  }
  b.tread(-79.85,y-.19,-244.96,4.06,.38,1.93,'#d4bd9e')
  for(const x of [-88.65,-87.16]){
    const v=g(x,-205.66)
    b.box(x,v+.91,-205.66,1.41,1.88,1.21,white)
    b.box(x,v+.91,-205.02,1.29,1.72,.09,iron)
    for(let j=-5;j<=5;j++)b.box(x+.111*j,v+.91,-204.96,.022,1.7,.025,'#a6abac')
    b.cyl(x,v+1.98,-205.66,.59,.33,white)
  }
  b.box(-78,g(-78,-215)+.21,-215,.34,1.74,18.1,white)
  hedge(b,g,-78.59,-223.45,0,17,2.13)
  hedge(b,g,-80,-248.1,7,0,.59,true)
  hedge(b,g,-95,-248.1,10,0,.64,true)
  hedge(b,g,-112,-213,8,0,1.46)
  for(const z of [-225,-220,-215])table(b,-95,g(-95,z),z)
  lamp(b,g,-111,-254)
  lamp(b,g,-105,-214)
  rack(b,g,-141,-208)
  lamp(b,g,-131,-222)
  const grade=g(-126,-242)
  b.cyl(-126,grade+.55,-242,.124,1.14,"#a62d21")
  b.box(-126,grade+.71,-242,.56,.17,.17,"#9c291e")
  // Gates and bins tucked against the service walls, behind the drive.
  const v=g(-117,-229)
  for(const s of sides){
    const x=-117+s*1.21
    b.box(x,v+.76,-232,2.21,1.52,1.42,'#35383a')
    b.box(x,v+1.55,-232,2.31,.14,1.51,'#252727')
    for(let j=-4;j<=4;j++)b.box(-117+s*2.96+j*.16,v+1,-229.4,.152,2,.14,j%2?wood:'#735342')
    b.box(-117+s*2.96,v+1,-229.29,.064,2.39,.08,iron,0,s*.61)
  }
  b.box(-112.61,v+1.22,-231,3.62,2.59,4.12,'#adb1ad')
  for(let j=0;j<19;j++)b.box(-112.51,v+.24+j*.112,-228.91,2.14,.059,.08,iron)
  hedge(b,g,-121.21,-234.1,0,4.94,2.07)
}
