import { CylinderGeometry } from 'three'

// The east position is estimated from the corner downpipes. The other
// four are the centres of the B23 cap clusters. Heights from the same
// returns and the lamps outside Brown, banner sizes from the walk.
const poles=[-113.42,-121.93,-135.21,-148.42,-161.58]
const lampZ=414.22, edge=lampZ-.082, width=.746, depth=.032
const low=2.072, high=3.009, top=3.51
const grey='#464c4d'
const mast = new CylinderGeometry(1,1,1,8)
const diffuser = new CylinderGeometry(1,.28,1,10)

export function poolWalk(b,ground) {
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
