import { loungeWest as west, loungeEast as east, loungeHeight, crestZ } from './dabneyPlan'

// Split the flat west block exactly on the two slightly oblique eaves.
// The roof shader adds the barrel courses without high-frequency geometry.
export function dabneyRoof(b, p, top, wall) {
  const edge = (a, end) => {
    const [x,z]=a, [X,Z]=end
    return [west,z+(Z-z)*(west-x)/(X-x)]
  }
  const north=edge(p[0],p[1]), south=edge(p[5],p[4])
  const deck=[north,...p.slice(1,5),south]
  const point=([x,z])=>[x,loungeHeight(z),z]
  const nw=point(north),ne=point(p[0]),sw=point(south),se=point(p[5])
  const rw=point([west,crestZ]),re=point([east,crestZ])
  const tile='#af6549'
  b.quad(nw,rw,re,ne,tile,.83)
  b.quad(se,re,rw,sw,tile,.83)
  // The tall west parapet backs onto the two slopes. The paired
  // triangular ends on the east sit above the lower service wing.
  const up=([x,,z])=>[x,top,z], low=([x,,z])=>[x,-4,z]
  for(const [a,c] of [[sw,rw],[rw,nw]]) b.quad(a,c,up(c),up(a),wall,.7)
  for(const [a,c] of [[se,re],[re,ne]]) b.quad(low(a),low(c),c,a,wall,.56)
  const cx=(east+west)/2
  b.box(west-.105,top-.04,(nw[2]+sw[2])/2,.21,.11,sw[2]-nw[2],'#dfd2b9')
  // A short roll cap with a shaded shoulder along the ridge.
  const cap='#be7556'
  const arc = (x,i) => {
    const a=i*Math.PI/4, z=crestZ+Math.sin(a)*.115
    const y=Math.abs(i)===2 ? loungeHeight(z) : rw[1]+Math.cos(a)*.12-.044
    return [x,y,z]
  }
  for (let j=-2;j<2;j++) {
    const a=arc(east,j), c=arc(east,j+1)
    b.quad(arc(west,j),arc(west,j+1),c,a,cap,.94)
    for (const v of [re,a,c]) b.vertex(...v,cap,.68)
  }
  for(const [a,c] of [[nw,ne],[se,sw]]) {
    const yaw=Math.atan((a[2]-c[2])/(c[0]-a[0]))
    b.box(cx,(a[1]+c[1])/2-.103,(a[2]+c[2])/2,east-west,.18,.24,'#70432e',yaw)
    b.box(cx,(a[1]+c[1])/2-.027,(a[2]+c[2])/2,east-west,.06,.29,tile,yaw)
  }
  return deck
}
