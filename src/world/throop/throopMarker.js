import { BufferGeometry, Float32BufferAttribute } from 'three'

export const eastMarker = [28.59, 90.45]
const [x,z] = eastMarker, names = 1.24, plan = 2.51
const tilt = .48, radius = .478, level = .744, depth = .055
const ct = Math.cos(tilt), st = Math.sin(tilt)

// Both bronze backs intersect the same two flat cuts. Keep the rough
// edges of the block inside its original survey and movement envelope.
function granite() {
  const g = new BufferGeometry(), vertices = [], faces = []
  const sides = 28
  const rings = [[-.18,.559],[.03,.669],[.33,.672],[.516,.673],
    [.68,.645],[.802,.609],[.97,.532],[1.086,.426],[1.182,.282],[1.215,.105]]
  for (const [j,[h,r]] of rings.entries()) {
    for (let i=0;i<sides;i++) {
      const a = 2*Math.PI*(i+.24*Math.sin(3*j+i))/sides
      const y = h+.014*Math.sin(71*i+j*7)
      let d = r*(.979+.025*Math.sin(3*a+2.2*y)+.005*Math.cos(i*8))
      for (const yaw of [names,plan]) {
        const projection = Math.cos(a-yaw)
        if (projection > 0) d = Math.min(d, (radius-(y-level)*st/ct)/projection)
      }
      vertices.push(d*Math.sin(a),y,d*Math.cos(a))
      if (!j) continue
      const k = j*sides+i, n = j*sides+(i+1)%sides
      faces.push(k-sides,n-sides,k,k,n-sides,n)
    }
  }
  const peak = vertices.length/3
  vertices.push(.002,1.23,-.013)
  for (let i=0;i<sides;i++) faces.push(peak-sides+i,peak-sides+(i+1)%sides,peak)
  g.setAttribute('position',new Float32BufferAttribute(vertices,3))
  g.setIndex(faces)
  return g
}

function position(y,angle,u,t,offset) {
  const distance = radius + offset*ct - t*st
  const c = Math.cos(angle), s = Math.sin(angle)
  return [x + distance*s + u*c, y + level + t*ct + offset*st, z + distance*c - u*s]
}

// 24:24–24:27 in the east walk. Only the heading is transcribed. The
// lower rows and the raised garden diagram are simplified relief.
export function markerTitle(ground, label) {
  label([972,162,418,34],position(ground(x,z),names,0,.143,depth/2+.005),
    .384,.031,names,['THROOP MEMORIAL GARDEN'],'#d5b991','center','sans-serif','',tilt)
}

const bronze = '#987456'
export function gardenMarker(b,y) {
  b.shape(granite(),x,y,z,1,1,1,'#bab6aa')
  b.contacts.circle(x,z,.68,y-.21,y+1.3)
  for (const yaw of [names,plan]) {
    const pos = (u,v,t=.004)=>position(y,yaw,u,v,depth/2+t)
    const plate = (w,h,v,color,t,u=0) =>
      b.quad(pos(u-w,v-h,t),pos(u+w,v-h,t),pos(u+w,v+h,t),pos(u-w,v+h,t),color)
    b.box(...position(y,yaw,0,0,0),.438,.417,depth,bronze,yaw,0,-tilt)
    plate(.205,.193,0,'#342e2b',.002)
    b.fine?.(()=>{
      // Short raised runs with breaks at the ends of the paragraphs.
      const dedication = yaw===names
      for (let i=0;i<(dedication?13:4);i++) {
        const h = (dedication ? .102 : -.084) - .02*i - .007*Math.floor(i/5)
        const end = i%5===4 || i===12 ? .114 : .181
        for (let u=-.181, j=i*37;u<end-.009;j++) {
          const w = Math.min(end-u,.04+.023*Math.sin(j*67.1))
          plate(w/2,.0031,h,bronze,.004,u+w/2)
          u+=w+.008
        }
      }
      if (dedication) return
      // A single raised line around the diagram and two linked pools.
      function raised(points) {
        let [u,v] = points.at(-1)
        for (const [a,d] of points) {
          const s=.0025/Math.hypot(a-u,d-v), l=(v-d)*s, m=(a-u)*s
          b.quad(pos(u-l,v-m),pos(a-l,d-m),pos(a+l,d+m),pos(u+l,v+m),bronze)
          u=a
          v=d
        }
      }
      raised([[-.18,-.05],[.18,-.05],[.18,.172],[-.18,.172]])
      raised([[-.17,.069],[-.118,.108],[-.061,.115],[-.031,.083],[-.068,.05],
        [-.041,.017],[-.023,-.047],[-.072,-.01],[-.13,.018],[-.122,.057]])
      raised([[.03,.17],[.101,.133],[.176,.122],[.131,.076],[.061,.044],[.02,.075],[.067,.121]])
      raised([[-.10,.166],[-.04,.133],[-.014,.10],[-.031,.05],[.012,.018],[.059,.029],
        [.133,.043],[.157,.001],[.123,-.035],[.07,-.027],[.01,-.006],[-.049,.041],[-.036,.106]])
    })
  }
}
