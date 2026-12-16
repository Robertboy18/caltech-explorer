// Dimensions estimated from the two directions along the lab service drive.
const trim = '#e2e1d8', steel = '#828889', dark = '#454641'

export function serviceWall(o, i, len, plane, box) {
  const ces = o.code === '085', h = o.h
  const color = ces ? '#d6c8b5' : i === 4 ? '#a3ad9e' : '#cabb9f'
  // Adjacent finishes share an edge. A 1 cm overlay flickered at fly distances.
  if (ces && i === 0) {
    plane(0,-4,15,h+4,0,color)
    plane(15,-4,len-15,h+4,0,'#ae8e79')
  } else if (ces && i === 2) {
    plane(0,-4,6,h+4,0,'#ae8e79')
    plane(6,-4,len-6,h+4,0,color)
  } else plane(0,-4,len,h+4,0,color)
  for(let u=.1;u<len;u+=ces?5:.32)
    box(u,h/2-.5,ces?.035:.017,h+1,.014,.024,ces?'#968779':'#ac9f88')
  box(len/2,h-.09,len+.1,.18,.04,.2,trim)
  if (ces) return
  for(let u=.08;u<len;u+=7.5) box(u,h/2-.3,.085,h+.6,.05,.09,trim)
  if(i!==0 && i!==4) return
  const x=i===0?2.4:10.5
  box(x,1.09,2.32,2.36,.045,.09,dark)
  for(const side of [-1,1]) box(x+side*.55,1.08,1.09,2.29,.102,.05,trim)
  box(x-.08,1,.16,.04,.17,.09,dark)
  box(x,2.3,2.49,.08,.16,.32,'#b2a997')
  box(x+1.42,2.86,.42,.21,.12,.19,dark)
  box(x+1.42,2.86,.35,.14,.22,.02,'#f7efd9')
}

function screen(b,x,y,z,length,color) {
  b.box(x,y+.99,z,.06,1.92,length,color)
  for(let u=-length/2;u<=length/2+.01;u+=length/5)
    b.box(x,y+.94,z+u,.11,2.13,.075,steel)
  for(const h of [.09,1.94]) b.box(x,y+h,z,.095,.055,length,steel)
  for(let u=-length/2;u<length/2;u+=.105)
    b.box(x,y+1,z+u,.069,1.8,.021,'#80766b')
}

export function serviceYard(b,o,ground) {
  const {base:y,h,bounds:[l,t,r,d]}=o
  if(o.code==='069'){
    for(const z of [-191,-181,-169]){
      b.box(146,y+h+.15,z,2.25,.3,4.4,steel)
      b.box(146,y+h+.72,z,2,1.08,4,'#c4af91')
      for(let k=-1;k<=1;k++) b.box(146,y+h+.74,z+k,2.05,1.12,.045,trim)
      b.box(149.9,y+h+.54,z,5.85,.64,1.24,'#a1a6a4')
    }
    for(let z=-198;z<-181;z++){
      const v=ground(141.5,z)
      b.box(141.5,v-.09,z,.89,.39,.994,trim)
      b.box(141.05,v,z,.06,.19,1,'#ae5044')
    }
    b.box(141.32,ground(141.32,-200.2)+.018,-200.2,.17,.035,3.1,dark)
    return
  }
  if(l<127){
    // Low concrete boundary and screened compound with an open-sided carport.
    b.box(134.07,y+.57,-145.16,.22,3.36,23.77,'#c5b9a6')
    for(const end of [-157,-133.36]) b.box(130.42,y+.57,end,7.55,3.36,.14,'#c5b9a6')
    b.box(126.74,y+.57,-145.16,.18,3.36,23.77,'#c5b9a6')
    b.box(134.24,y+1,-151,.08,2.25,1.14,trim)
    b.box(134.7,y-.1,-145.16,1.07,.53,23.76,trim)
    b.box(135.23,y,-145.16,.05,.29,23.76,'#ce953a')
    screen(b,130.75,y,-166.315,10.63,'#a28772')
    b.box(127.36,y+.7,-165.15,.12,2.8,16.3,'#83786c')
    for(const z of [-161,-171.63]) b.box(129.04,y+.92,z,3.44,2.04,.09,'#978371')
    // One cap over the compound and carport, flush to the outside faces.
    const north=-165.55, south=-133.275
    b.box(130.42,y+2.36,(north+south)/2,7.55,.22,south-north,trim)
    for(const z of [-157.14,-161,-165.3]){
      b.box(134,y+1.13,z,.12,2.52,.12,steel)
      b.box(130.42,y+2.16,z,7.5,.18,.14,'#a39379')
    }
    return
  }
  const west=l>140
  const x=(l+r)/2,z=(t+d)/2
  if(west && l<150){
    screen(b,l,ground(l,z),z-1.9,d-t-3.8,'#bbbcb5')
    b.box(x,y+1,z-3,r-l,2.16,.1,steel)
    for(const end of [t,d-3.8]) b.box(x,y+.95,end,r-l,2,.12,'#babdb7')
    b.box(x,y+.99,d-1.9,r-l,3.66,3.8,trim)
    for(const u of [x-1.15,x+1.15]){
      b.box(u,y+1.1,d,1.94,2.3,.12,steel)
      b.box(u,y+1.1,d+.08,1.85,2.24,.08,trim)
      b.box(u-.77,y+1,d+.16,.05,.3,.07,dark)
      b.cyl(u,ground(u,d+1)+.52,d+1,.068,1.04,dark)
    }
    b.box(x,y+3.3,d-2,4,.95,1.8,'#beaf99')
    b.cyl(x,y+1.24,z-1.5,1.13,2.6,dark)
    return
  }
  b.box(x,y+h/2-.5,z,r-l,h+1,d-t,trim)
  b.box(x,y+h-.05,z,r-l+.21,.11,d-t+.2,'#b9b8ae')
  const face=west?l:r, sign=west?-1:1
  for(let u=t+1.7;u<d;u+=3.5){
    b.box(face,y+1.08,u,.09,2.29,1.94,steel)
    b.box(face+sign*.06,y+1.08,u,.06,2.21,1.86,'#d6d5cd')
    b.box(face+sign*.13,y+1,u-.79,.08,.25,.04,dark)
    for(let k=0;k<6;k++) b.box(face+sign*.06,y+.12+k*.08,u+1.29,.11,.045,.57,steel)
    if(west) b.cyl(face-1,ground(face-1,u)+.5,u,.065,1,dark)
  }
}
