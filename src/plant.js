import { facade } from './campus'

// Facilities photo 022 shows folded metal siding, a recessed window band
// and stone piers at grade. The roof steps down near z=494 in the survey.
export function morrisroe(b, { bounds: [l,t,r,d], base, h }) {
  const seam = 494, low = 3.65, w = r-l, mid = (l+r)/2
  const skin = '#64564d', sill = '#423b37', cream = '#e2d2bb'
  function wing(front, back, top) {
    const depth = back-front, z = (front+back)/2
    b.box(mid,base+(top-2)/2,z,w,top+2,depth,cream)
    b.box(mid,base+top+.04,z,w-.32,.1,depth-.32,'#b4b0a6')
    for (const s of [-1,1]) {
      face(s<0 ? l : r,z,s*Math.PI/2,depth,top)
      if (front===seam && s<0) continue
      face(mid,s<0 ? front : back,s<0 ? Math.PI : 0,w,top,back===seam && s>0)
    }
  }
  function face(x,z,yaw,len,top,hiddenBase=false) {
    const { box,pt } = facade(b,x,base,z,yaw)
    const tall = top===h
    const bays=Math.round(len/2.22), pitch=len/bays
    if (!hiddenBase) {
      box(0,1.04,.03,len-.32,2.1,.08,sill)
      for(let i=0;i<bays;i++){
        const u=(i+.5)*pitch-len/2
        if(i%5===1) {
          box(u,.9,.1,pitch+.1,2.6,.31,'#a38b71')
          for(let j=1;j<7;j++)box(u,j*.3,.263,pitch,.025,.024,'#7e6c59')
        } else box(u,1.08,.1,pitch-.07,1.91,.065,'#2e4044')
      }
    }
    if(tall) {
      box(0,6.62,.04,len,1.49,.11,sill)
      for(let i=0;i<bays;i++)
        box((i+.5)*pitch-len/2,6.62,.14,pitch-.068,1.37,.09,'#688399')
    }
    const bands = tall ? [[hiddenBase?low:2.03,5.02,.84],[7.34,h,.39]] : [[2.03,low,.34]]
    for (const [bottom,cap,reach] of bands) {
      const width = len+2*reach, height = cap-bottom
      box(0,bottom+height/2,reach/2,width,height,reach,skin)
      const count = Math.ceil(width/.32)
      for(let i=0;i<count;i++)
        box((i+.5)*width/count-width/2,bottom+height/2,reach+.04,.051,height,.103,sill)
      if(cap===top)box(0,cap,reach/2,width+.08,.105,reach+.08,sill)
    }
    if(tall) {
      const a = len/2
      b.quad(pt(-a-.84,5.02,.84), pt(a+.84,5.02,.84),
        pt(a+.2,5.91,.2), pt(-a-.2,5.91,.2), skin)
      for(let i=-a;i<a;i+=.32)
        b.box(...pt(i,5.46,.52),.057,1.12,.091,sill,yaw,0,-.625)
    }
  }
  wing(t,seam,h)
  wing(seam,d,low)
}

// Central plant. Long wall runs carry surface pipes below a pale cap.
export function plantWall(len,h,box,plane) {
  box(len/2,h-.62,len+.28,1.23,.1,.28,'#ddcfb7')
  if(len<12) return
  const n=Math.round(len/6.35), w=len/n
  for(let i=0;i<n;i++){
    const u=(i+.5)*w
    for(const s of [-1,1]){
      plane(u+s*.83-.64,1.26,1.28,2.65,.051,'#433f3b')
      for(let j=-2;j<=2;j++)
        box(u+s*.83+j*.226,2.59,.059,2.65,.12,.16,'#635d53')
    }
    box(i*w+.23,1.59,.077,3.78,.37,.081,'#857e73')
  }
  for(const v of [1.12,1.64,2.02])
    box(len/2,v,len,.17,.39,.17,'#b6b4ad')
  if(len<24)return
  for(const s of [-1,1]){
    const u=len/2+s*2.68
    box(u,2.89,.24,6.23,.59,.24,'#eddfc6')
  }
  box(len/2,6,5.57,.24,.59,.24,'#eddfc6')
}
