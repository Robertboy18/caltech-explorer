// Positions in campus metres. Wall heights, planting and bay spacing are
// estimates from road panoramas, independent of the surveyed building bounds.
const limestone='#e5dac5', concrete='#b9b5a9', metal='#34393b'
const walls=[
  // California at Synchrotron, with separate drive and pedestrian openings.
  [129,186,140,186,1.04],[140,186,140,180,1.04],
  [149,186,152,186,1.04],[149,186,149,180,1.04],
  // South Mudd terrace.
  [-211,186,-193,186,1.5],[-189,186,-177,186,1.5],
  // Wilson service court and Del Mar garden.
  [-237,-296,-215,-296,2.85],[-235,-346,-235,-338,1.65],
  [-148,-349,-121,-349,.68],
  [-184.36,-349,-148,-349,2],[-184.36,-349,-184.44,-343.76,2],
  // Hill frontage, San Pasqual return, and the field retaining wall.
  [356,55,356,111,1.65],[356,55,348,55,1.65],
  [292,5,292,-1,2.25],[292,-1,289,-3,2.25],
  [-58.6,278,-58.6,304,1.15],[-58.6,309,-58.6,353,1.15],
]
// Same paved limits on the terrain, map and planting mask.
export const roadWalks=[
  [140.2,177,8.6,12],[152.2,178,4.5,11],[-193,181.5,4,9],
  [-240,-295.8,21,8.6],[204,-195.6,9,3.2],[210,-193,8.5,3.8],
  [-213,-278,34,8],
]
export function frontageBarrier(x,z,h,pad){
  // Keep the raised terrace accessible from the two lateral flights.
  if(h<2.7 && Math.abs(x+43.78)<pad+.1 && Math.abs(z-36.23)<7+pad)return true
  if(h>2.5)return false
  if(h<1.3 && Math.abs(x+196)<11+pad && Math.abs(z+272.25)<1.65+pad)return true
  if(h<2.41 && Math.abs(x+235)<1.9+pad && Math.abs(z+303)<1.8+pad)return true
  return walls.some(([a,c,u,v,H])=>{
    if(h>H)return false
    const dx=u-a,dz=v-c
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)))
    return (x-a-t*dx)**2+(z-c-t*dz)**2<(pad+.19)**2
  })
}

// Estimated from Wilson looking east. Broad Walk runs between the groups at z=-263.
export const wilsonPalms = [-233.5,-228,-222.5].flatMap((x,i) =>
  [-277,-272,-267,-259,-254.5,-250].map((z,j) =>
    [x,z,8.4 + ((i*7+j*3)%11)*.21]))
export const palmCourt = (x,z) => x>-236 && x<-220 && z>-279 && z<-248

export function roadsideTrees(trees){
  const add=(x,z,k,h)=>{
    if(!trees.some(([a,c,type])=>type===k && (a-x)**2+(c-z)**2<5))
      trees.push([x,z,k,h])
  }
  for(const [x,z,h] of [[-194,190,15],[298,-3,14],[304,2,16],[352,65,15],[351,73,16]])
    add(x,z,1,h)
  // Wilson median narrows towards each nose. Keep the crosswalk at z=90 clear.
  for(const [x,z] of [[-243.6,63],[-242.9,73],[-242.3,83],[-242.3,97],[-242.7,108],[-243.6,119]])
    add(x,z,1,12.5+Math.sin(z))
  for(const [x,z,h] of wilsonPalms) add(x,z,1,h)
  for(const [x,z,h] of [
    [137,184,7],[150.6,183,8],[-185,190,9],[-202,190,10],
    [-242.1,-290,14],[-242.4,-307,13],[-121,-345,7],
    [-48,-310,13],[-48,-327,10],[-43,-296,12],
    [-175,-269,7],[-214,-268,9],[216,-199,11],
    [300,-1,7],[293.4,1,6],[353,81,11],[351,94,13],[350,103,9],
    [105,311,12],[96,303,11],[87,321,10],[95,326,9]
  ]) add(x,z,0,h)
  for(const z of [281,290,299,312,322,334,345]) add(-55,z,0,8+Math.sin(z))
}

export function roadFronts(b,g){
  for(const [a,c,u,v,h] of walls){
    if(c===-296){
      const top=g(-230,c)+h
      for(let i=0;i<6;i++) b.box((a+u)/2,top-.29-i*.58,c,u-a,.574,.46,limestone)
      continue
    }
    if(c===-346){
      b.box(a,g(a,-342)+.55,-342,.46,2.2,8,'#f4eee3')
      continue
    }
    const length=Math.hypot(u-a,v-c),n=Math.ceil(length/2),angle=Math.atan2(c-v,u-a)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a+t*(u-a),z=c+t*(v-c),top=g(x,z)+h
      b.box(x,top-h/2-.3,z,length/n+.02,h+.6,.34,limestone,angle)
      b.box(x,top,z,length/n+.03,.08,.39,concrete,angle)
    }
  }
  function hedge(a,c,u,v,h,d=1){
    const n=Math.ceil(Math.hypot(u-a,v-c)/.55)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a+t*(u-a),z=c+t*(v-c),y=g(x,z)
      const r=Math.sin(i*47+a)
      b.box(x,y+h*.43,z,.84,h*(1.05+.07*r),d,r>0?'#425f30':'#526c38',Math.atan2(c-v,u-a),.07*r)
      b.box(x,y+h*.87,z,.62,.26,d*.76,r>.4?'#668045':'#516d35',Math.atan2(c-v,u-a),r*.26)
      b.box(x+.21*r,y+h*.92,z+.3*d*Math.cos(i*17),.36,.32,.38,r>0?'#526c38':'#607c40',i,.48*r)
    }
  }
  hedge(-50,-332,-50,-301,1.1)
  hedge(-50,-298,-50,-285,1.1)
  hedge(-209,186.8,-193,186.8,.52)
  hedge(-189,186.8,-178,186.8,.52)
  hedge(354.7,61,354.7,91,1.95,1.6)
  hedge(150,184,151.5,184,1.36,1.6)
  hedge(305,-4,319,-4,.76)
  hedge(209,-187,209,-177,.86)
  hedge(90,325,102,321,1.23)
  // Open sliding gate behind the California wall.
  for(const x of [140,149]) b.box(x,g(x,186)+.57,186,.61,1.37,.61,limestone)
  for(let i=0;i<21;i++) b.box(136+i*.2,g(140,185)+.64,185.45,.045,1.17,.06,metal)
  for(const v of [.15,1.09]) b.box(138,g(140,185)+v,185.45,4.1,.07,.07,metal)
  // Wilson utility enclosure and the screened court gate on San Pasqual.
  b.box(-235,g(-235,-303)+1.16,-303,3.8,2.5,3.6,'#989b92')
  const wy=g(-235,-303)
  b.box(-236.94,wy+1.05,-303,.1,2.1,1.23,metal)
  b.box(-237,wy+1.04,-303,.05,2.05,1.12,'#73797a')
  b.box(-237.07,wy+1,-302.56,.11,.06,.19,concrete)
  for(let i=0;i<12;i++) b.box(278.3+i*.21,g(279,4)+1,3.63,.202,2.1,.13,'#975d42')
  // Holliston approach to the stacked entry landings.
  const y=g(204,-194)
  for(let i=0;i<4;i++){
    const rise=(4-i)*.15
    b.tread(206.8+i*.4,y+rise/2-.15,-194,.41,rise+.3,3.2,concrete)
  }
  b.tread(205.2,y+.15,-194,2.8,.9,3.2,concrete)
  for(const z of [-195.36,-192.64]){
    for(const x of [206.55,208.2]) b.cyl(x,y+(x<207?1.05:.45),z,.036,.94,metal)
    b.box(207.38,y+1.21,z,1.89,.065,.065,metal,0,-.35)
  }
}

// Recessed east entry at Central Engineering and shaded south bays at Mudd.
export function roadFacade(o,len,box,pos,ground){
  const [x,,z]=pos(len/2,0,0)
  if(o.code==='049' && (x>139 || (z>175 && x>126))){
    // High vents in the otherwise uninterrupted service wall.
    for(let u=2;u<len-1;u+=5){
      box(u,o.h*.78,.87,.75,.06,.1,concrete)
      for(let i=-2;i<=2;i++)box(u,o.h*.78+i*.12,.72,.06,.13,.04,metal)
    }
    return true
  }
  if(o.code==='085' && x>203 && z< -190 && len>9){
    const base=ground(204,-194)-o.base+.6
    const entry=z+194+len/2
    box(entry,base+3.9,5,8,.08,.16,'#856f56')
    for(const s of [-1,1]) box(entry+s*2.53,base+4,.24,8.3,.95,1.9,limestone)
    for(const v of [base,base+4]){
      box(entry,v+1.36,1.93,2.72,.22,.16,metal)
      for(const s of [-1,1]){
        box(entry+s*.45,v+1.4,.81,2.46,.32,.06,'#415c6b')
        box(entry+s*.13,v+1.2,.05,.48,.39,.08,limestone)
      }
      if(v>base){
        box(entry,v,4.95,.2,1,2.2,concrete)
        box(entry,v+1,4.9,.07,2,.08,metal)
        for(let i=-11;i<=11;i++)box(entry+i*.21,v+.5,.035,1,2,.035,metal)
      }
    }
    box(entry,base+8,5.3,.24,1,2.1,limestone)
    return true
  }
  if(o.code!=='021'||z<181||len<40)return false
  const w=len/20
  for(let i=0;i<20;i++){
    const u=(i+.5)*w
    for(const v of [5.68,9.32]){
      box(u,v,1.51,2.16,.09,.17,metal)
      box(u,v,1.39,2.04,.19,.055,'#415c6b')
      box(u-w/2,v,.24,3.63,.48,.98,limestone)
      box(u,v+1.18,w,.25,.48,.98,limestone)
    }
    const door=i===11
    box(u,door?1.55:1.99,2.27,door?3.1:2.2,.1,.18,metal)
    for(const s of [-1,1]){
      box(u+s*.55,door?1.55:1.99,1.03,door?2.96:2.06,.21,.06,'#466875')
      if(door)box(u+s*.14,1.28,.05,.55,.29,.08,limestone)
    }
    if(i%2===0)box(i*w+(i===12?1.3:0),1.75,.33,4,1.68,.46,limestone)
  }
  box(len/2,3.78,len,.29,.96,2.04,limestone)
  return true
}
