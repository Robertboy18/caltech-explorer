import { CylinderGeometry, IcosahedronGeometry } from 'three'
import { strapLeaves } from '../grounds/strapLeaves'
import { deckY, railZ } from './poolRail'

// The east position is estimated from the corner downpipes. The other
// four are the centres of the B23 cap clusters. Heights from the same
// returns and the lamps outside Brown, banner sizes from the walk.
const poles=[-113.42,-121.93,-135.21,-148.42,-161.58]
const lampZ=414.22, edge=lampZ-.082, width=.746, depth=.032
const low=2.072, high=3.009, top=3.51
const grey='#464c4d'
const mast = new CylinderGeometry(1,1,1,8)
const diffuser = new CylinderGeometry(1,.28,1,10)
const clump = new IcosahedronGeometry(1,0)

// Below the lettering are tall upright leaves. The low planting line
// further west follows the silver pipe and stops before either gate.
const ranges=[[-166.47,-118.47],[-115.72,-109.63]]
const cabinets=[[-131.3,1.08,.93],[-124.62,.664,.85]]
const blades=['#729358','#86ac68','#5d914f']
function garden(b,ground) {
  for (const [l,r] of ranges) {
    const n=Math.floor((r-l)/.418)
    for(let i=0;i<n;i++) {
      const x=l+(i+.5)*(r-l)/n
      if(cabinets.some(([u,w])=>Math.abs(x-u)<w/2+.38) ||
          poles.some(u=>Math.abs(x-u)<.28)) continue
      const tall=x> -113.18 && x< -109.81
      const z=414.31+.074*Math.sin(i*22.14), y=ground(x,z)-.063
      const h=(tall?2.92:1.18)+.16*Math.sin(7.8*i)
      strapLeaves(b,x,y,z,i,h,tall?1.29:1.04,blades)
      if (tall) strapLeaves(b,x+.08,y,z+.21,i+23,h-.35,1.06,blades)
      if(i%7===1&&x< -136) {
        b.box(x,y+.355,z,.009,.764,.009,'#8f9d52')
        b.shape(clump,x,y+.731,z,.061,.059,.055,'#aaa4cc',i)
      }
    }
  }
}

function border(b,ground) {
  const silver='#abaeab', z=railZ-.435, y=deckY
  const left=-166.52, right=-121.49
  const width=right-left, mid=(right+left)/2
  b.contacts?.box(mid,z,width,.193,0,y+.35,y+.54)
  for(const [x,w,h] of cabinets) {
    b.contacts?.box(x,414.29,w,.445,0,y-.07,y+h)
    if (!b.shape) continue
    b.box(x,y+h*.5,414.29,w,h,.445,'#909892')
    b.box(x,y+h,414.29,w+.031,.046,.479,'#b8bcb8')
    b.box(x,y+h*.55,414.053,w-.084,h*.79,.031,'#adb5ad')
    b.box(x+.32*w,y+h*.72,414.016,.044,.071,.047,'#444941')
  }
  for(const x of [-167.98,-167.27,-166.56,-126.12,-125.47]) {
    const high=x< -160?1.53:.89
    b.contacts?.circle(x,414.31,.354,y-.04,y+high)
    if (!b.shape) continue
    b.shape(clump,x,y+.44*high,414.31,.473,high*.52,.429,'#33482b')
    b.steps?.shrubs?.push([x,y-.057,414.31,high,.907])
  }
  if (!b.shape) return
  b.shape(mast,mid,y+.445,z,.096,width,.096,silver,0,Math.PI/2)
  for(const x of [left,right])
    b.shape(mast,x,y+.198,z,.103,.487,.103,silver)
  b.fine(()=>{
    for(let x=left+.8;x<right;x+=2.92)
      b.shape(mast,x,y+.445,z,.105,.039,.105,'#777b79',0,Math.PI/2)
    garden(b,ground)
  })
}

export function poolWalk(b,ground) {
  border(b,ground)
  for(const x of poles) {
    const y=ground(x,lampZ), center=edge-width/2
    b.contacts?.circle(x,lampZ,.052,y-.1,y+top)
    b.contacts?.circle(x,lampZ,.204,y+3.142,y+top)
    b.contacts?.box(x,center,depth,width,0,y+low,y+high)
    if(!b.shape) continue
    b.shape(mast,x,y+1.527,lampZ,.05,3.23,.05,grey)
    b.shape(diffuser,x,y+3.219,lampZ,.199,.154,.199,'#fff0bc')
    b.shape(mast,x,y+3.403,lampZ,.204,.214,.204,grey)
    b.beam(x,y+(low+high)/2,center,depth,high-low,width,'#c9472a')
    for (const h of [low,high]) {
      b.beam(x,y+h,lampZ-.423,.04,.021,.846,grey)
      b.cyl(x,y+h,lampZ,.066,.037,'#a4a7a6')
    }
  }
}

// Use both sides of each sheet. The text reads left to right for
// visitors walking west to Braun and east to Brown.
export function poolFaces(i,ground,emit) {
  const x=poles[i],y=ground(x,lampZ)
  for(const side of [-1,1]) {
    emit((u,v)=>[
      x+side*(depth/2+.005),
      y+(v<0 ? low+.013 : high-.013),
      edge-width/2-u*side*(width/2-.008)
    ])
  }
}
