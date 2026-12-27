import { ductDepth, eastRacks, frameDepth, trayDepth, residenceDucts, roofServices, solarBanks, westTie, westTab } from './bechtelRoofPlan'

// A single pitched carrier per bank keeps a dark silhouette at distance.
// The glazed modules intersect the steel tray by a few millimetres.
function rack(b,base,p) {
  const angle=Math.atan(p.slope), scale=Math.hypot(1,p.slope)
  const y=base+p.top, deck=base+p.bottom
  if (p.cols) {
    const dx = p.w/p.cols, dz = p.d/p.rows
    b.box(p.x,y-.059*scale,p.z,p.w,trayDepth,p.d*scale,'#5b6871',0,0,angle)
    for (let row=0;row<p.rows;row++) {
      const z=(row-(p.rows-1)/2)*dz
      for(let i=0;i<p.cols;i++)
        b.box(p.x+(i-(p.cols-1)/2)*dx,y-z*p.slope-.0175*scale,p.z+z,
          .97,.035,1.89,i%4?'#293944':'#384952',0,0,angle)
    }
  } else {
    b.box(p.x,y-.046*scale,p.z,p.w,frameDepth,p.d*scale,'#394652',0,0,angle)
  }
  const spans=Math.max(1,Math.ceil(p.w/4.8))
  for(const s of [-1,1]) {
    const z=s*p.d*.39, height=p.top-p.bottom-z*p.slope-.044*scale
    for(let i=0;i<=spans;i++)
      b.box(p.x+(p.w-.52)*(i/spans-.5),deck+height/2-.015,p.z+z,.092,height+.03,.093,'#777976')
  }
}

// One cross frame per station carries the duct above the roof deck.
function duct(b,base,{x,z,w,d,bottom,top}) {
  b.box(x,base+top-ductDepth/2,z,w,ductDepth,d,'#adb2b3')
  const alongX=w>d, length=Math.max(w,d), spans=Math.ceil(length/4.8)
  const height=top-ductDepth-bottom
  for(let i=0;i<=spans;i++) {
    const u=(length-.7)*(i/spans-.5)
    b.box(x+(alongX?u:0),base+bottom+height/2,z+(alongX?0:u),
      alongX?.09:w-.16,height+.06,alongX?d-.16:.09,'#777976')
  }
}

export function bechtelRoof(b,base) {
  for (const p of solarBanks) rack(b,base,p)
  rack(b,base,westTie)
  rack(b,base,westTab)
  for (const p of eastRacks) rack(b,base,p)
  for (const {x,z,w,d,bottom,top} of roofServices) {
    // Sink the body into adjoining roofs to close the joint under G-A.
    const foot=bottom-.16, head=top-.16
    b.box(x,base+(foot+head)/2,z,w-.12,head-foot,d-.12,'#cfccc2')
    b.box(x,base+top-.08,z,w,.16,d,'#e6e3da')
  }
  for (const p of residenceDucts) duct(b,base,p)
}
