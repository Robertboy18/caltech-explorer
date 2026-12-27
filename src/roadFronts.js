import { IcosahedronGeometry } from 'three'

const hedgeCrown = new IcosahedronGeometry(1,0)
// Positions in campus metres. Wall heights, planting and bay spacing are
// estimates from road panoramas, independent of the surveyed building bounds.
const limestone='#e5dac5', concrete='#b9b5a9', metal='#34393b'
const walls=[
  // California at Synchrotron, with separate drive and pedestrian openings.
  [129,186,140,186,1.04],[140,186,140,180,1.04],
  [149,186,152,186,1.04],[149,186,149,180,1.04],
  // South Mudd terrace.
  [-211,186,-193,186,.68],[-189,186,-177,186,.68],
  // Wilson service court and Del Mar garden.
  [-237,-296,-215,-296,2.85],[-235,-346,-235,-338,1.65],
  [-148,-349,-121,-349,.68],
  [-184.36,-349,-148,-349,2],[-184.36,-349,-184.44,-343.76,2],
  // Hill frontage, San Pasqual return, and the field retaining wall.
  [292,5,292,-1,2.25],[292,-1,289,-3,2.25],
  [-58.6,278,-58.6,304,1.15],[-58.6,309,-58.6,353,1.15],
]
// Same paved limits on the terrain, map and planting mask.
export const roadWalks=[
  // Front paths across the west-side lawns. Tie the new porches into
  // the mapped pavement and leave the door swings free of shrubs.
  [-274.4,75.91,18.3,1.56],[-271.77,99.93,13.9,1.64],
  [-269.5,126.27,11.6,1.58],[-269.71,150.51,4.65,1.62],
  [-269,174.22,2.6,1.67],
  [208.7,-120.6,9.85,5.7],[204.1,-56.7,6.7,7.4],
  [235,-50,15.5,3.6],[235,-113,17.6,2.8],
  [98,-34.1,6.72,6.1],
  [-125.1,-89.7,6.85,15],[-116.4,-95.1,3,17.1],
  // Wilson to the Alles steps and the Kerckhoff side door.
  [-237.6,40.7,25,2.6],[-225.2,63.4,12,2.2],[-217.4,58.8,2.5,8.9],
  // South Mudd passage and the two former triangular beds.
  [-224.8,161.54,8.8,1.5],[29.9,153,4.3,5.5],
  // Paving under the Noyes canopy and out to the service drive.
  [-138,-113.2,22.4,5.5],[-134.2,-119,2.4,6],[-151,-118,2.6,5.3],
  [140.2,177,8.6,12],[152.2,178,4.5,11],[-193,181.5,4,8.55],
  [-240,-295.8,21,8.6],[204,-195.6,9,3.2],[210,-193,8.5,3.8],
  [-213,-278,34,8],[-231,180.53,12,3.3],
]
export function frontageBarrier(x,z,h,pad){
  // Keep the raised terrace accessible from the two lateral flights.
  if(h<2.7 && Math.abs(x+43.78)<pad+.1 && Math.abs(z-36.23)<7+pad)return true
  if(h>2.5)return false
  if(h<1.3 && Math.abs(x+196)<11+pad && Math.abs(z+272.25)<1.65+pad)return true
  if(h<2.41 && Math.abs(x+235)<1.9+pad && Math.abs(z+303)<1.8+pad)return true
  // Indexed, not destructured: this runs several times a frame.
  for(let i=0;i<walls.length;i++){
    const wall=walls[i],a=wall[0],c=wall[1]
    if(h>wall[4])continue
    const dx=wall[2]-a,dz=wall[3]-c
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)))
    if((x-a-t*dx)**2+(z-c-t*dz)**2<(pad+.19)**2)return true
  }
  return false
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
  for(const [x,z,h] of [[-194,189.05,15],[298,-3,14],[304,2,16],[352,65,15],[351,73,16]])
    add(x,z,1,h)
  // Wilson parkway palms at their mapped trunks, with crown heights
  // from LA-B23. Only a low fan projects from the north bed in the film.
  for(const [x,z,h] of [[-255.54,83.56,22.9],[-255.46,101.43,23.6],
    [-255.31,129.16,23.5],[-255,148.02,23.7],[-238.86,147.52,21.8],[-244.5,83.14,1.64]])
    add(x,z,1,h)
  for(const [x,z,h] of wilsonPalms) add(x,z,1,h)
  for(const [x,z,h] of [
    [137,184,7],[150.6,183,8],[-185,189.05,9],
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
      const angle=Math.atan2(c-v,u-a)
      b.shape(hedgeCrown,x,y+h*.45,z,.58,h*(.61+.045*r),d*.56,
        r>0?'#3b522f':'#475e33',angle,.12*r)
      for(const s of [-1,1]){
        const reach=s*d*.27
        b.steps?.shrubs?.push([x+reach*Math.sin(angle),y,z+reach*Math.cos(angle),h*1.14+.065*r,.92])
      }
    }
  }
  for(const [x,z,span,h] of [[-270.1,76.69,6,.91],[-269.31,100.75,4.9,.65],
    [-268.24,127.06,5.94,.69],[-267.71,151.32,4.75,.93]]){
    for(const s of [-1,1])hedge(x,z+1.65*s,x,z+s*span,h,.84)
  }
  hedge(-50,-332,-50,-301,1.1)
  hedge(-50,-298,-50,-285,1.1)
  hedge(-209,186.8,-193,186.8,.52)
  hedge(-189,186.8,-178,186.8,.52)
  hedge(358.5,69,358.5,91,1.86,1.35)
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

// Recessed east entry at Central Engineering.
export function roadFacade(o,len,box,pos,ground){
  const [x,,z]=pos(len/2,0,0)
  if(o.code==='049' && (x>139 || (z>175 && x>126))){
    // Perforated blocks just below the coping on the California return.
    for(let u=2;u<len-1;u+=5){
      const y=o.h-1.46
      box(u,y,.91,1.04,.056,.12,'#ecdfc6')
      box(u,y,.72,.89,.129,.046,'#534b42')
      for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++){
        const a=u+i*.22+(j%2?.045:0)
        box(a,y+j*.166,.046,.17,.174,.061,'#decdb0')
        box(a,y+j*.166,.209,.041,.178,.061,'#decdb0')
      }
    }
    return true
  }
  return false
}
