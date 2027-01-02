import { inside } from '../../engine/polygons'
import { ShapeUtils, Vector2 } from 'three'

const cream='#ede5da', cap='#e1dccc'

// Face the changes of level behind Guggenheim. The street walls continue
// to their own membranes in oliveLabFace, leaving no full-height rear box.
export function flightRoofs(b,o) {
  const {fields,plant}=o.lab
  for (const {ring,deck,rim} of fields) {
    const plan=ring.map(([x,z])=>new Vector2(x,z))
    for (const tri of ShapeUtils.triangulateShape(plan,[])) {
      for (const i of tri) b.vertex(ring[i][0],deck,ring[i][1],'#d4cfc2')
    }
    let [x,z]=ring.at(-1)
    for (const [u,v] of ring) {
      const a=(x+u)/2, c=(z+v)/2, w=Math.hypot(u-x,v-z), yaw=Math.atan2(z-v,u-x)
      b.box(a,(deck+rim)/2-.044,c,w+.024,rim-deck-.028,.217,cream,yaw)
      b.box(a,rim-.036,c,w+.054,.072,.3,cap,yaw)
      x=u
      z=v
    }
  }
  if (fields.length>1) {
    const [main,west,east]=fields
    function returnWall(a,c,top,foot) {
      const [x,z]=a,[u,v]=c
      b.quad([x,foot,z],[u,foot,v],[u,top,v],[x,top,z],cream)
    }
    if (o.lab.returns) {
      for (const edge of o.lab.returns) returnWall(...edge)
    } else {
      for (let i=5;i<9;i++)
        returnWall(main.ring[i],main.ring[i+1],main.deck,i===8?east.deck:west.deck)
      returnWall(east.ring.at(-1),east.ring[0],east.deck,west.deck)
    }
  }

  for (const {l,t,r,d,top} of plant) {
    const x=(l+r)/2, z=(t+d)/2, w=r-l, depth=d-t
    // Where a second enclosure stands on a lower one, only draw the
    // portion above it. The photographs cannot resolve individual fans.
    const support=plant.find(q=>q.l<=l && q.t<=t && q.r>=r && q.d>=d && q.top<top)
    const below=fields.find(f=>inside(f.ring,x,z))
    const foot=support?.top ?? (below||fields[0]).deck
    const vent=w<2.1
    b.box(x,(top+foot-.126)/2,z,w-.082,top-foot-.126,depth-.082,vent?'#73787a':'#c5c2b9')
    b.box(x,top-.063,z,w-.01,.126,depth-.01,'#e9e7dd')
    // Fine standing joints and the seam below the lid disappear at range.
    // Slat proportions and joint spacing are estimates. The large
    // lower roofs are pale and continuous in the 2024 aerial.
    if (vent) {
      for(const s of [-1,1]) {
        b.box(x+s*(w/2-.12),(top+foot-.126)/2,z,.095,top-foot-.126,depth-.065,'#afb5b7')
      }
    }
    b.fine(()=>{
      if (vent) {
        for (const s of [-1,1]) for (let y=foot+.18;y<top-.2;y+=.16)
          b.box(x,y,z+s*(depth/2-.016),w-.22,.061,.07,'#a5a9a8')
        return
      }
      for(let j=1;j<Math.ceil(w/3.8);j++) {
        const u=l+w*j/Math.ceil(w/3.8)
        b.box(u,top+.002,z,.026,.008,depth-.2,'#cecbbf')
      }
      const count=Math.ceil(w/2.24)
      for (const s of [-1,1]) {
        const side=z+s*(depth/2-.036)
        b.box(x,top-.22,side,w-.1,.09,.026,'#a5a297')
        for (let j=1;j<count;j++) {
          b.box(l+w*j/count,(foot+top-.264)/2,side,.028,top-foot-.264,.023,'#b5b2a7')
        }
      }
    })
  }
}
