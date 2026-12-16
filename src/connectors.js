// The Facilities driveway crosses the north end of South Mudd.
// Both collision and rendering use the same estimated soffit height.
const mudd = {
  x: -205.41,
  z: 129.28,
  length: 10.48,
  depth: 3.62,
  clearance: 5.15,
  bays: 4,
}
export function belowLink(o, x, z, y) {
  if (o.code === '021')
    return z < mudd.z + mudd.depth / 2 && y < o.base + mudd.clearance
  if (o.code === '096' && x > -166.82) {
    if(x>=-156.25) return (z<=-219.6 && y<o.stairBase+3) || y>o.stairBase+2*o.h/3+1.1
    const level=(y-o.stairBase)/(o.h/3)
    return level<.94 || (level>1.23 && level<1.94) || level>2.23
  }
  return false
}

export function linkFace(o, i) {
  return o.code === '021' && (i === 0 || i === 10 || i === 11)
}

export function connector(b, o) {
  const { x, z, length, depth, clearance, bays } = mudd
  const stone = '#cbb595', trim = '#e3c89f'
  const box = (u, h, v, l, H, w, c) => b.box(x+u,o.base+h,z+v,l,H,w,c)
  // The footprint mesh already caps the link. Stop both infill solids below it.
  const cap=o.h-.12
  box(0, (cap - 4) / 2, 3.44, length, cap + 4, 3.26, stone)
  box(0, (clearance + cap) / 2, 0, length, cap - clearance, depth, stone)
  // Continue the courtyard ribbon windows over the drive and around
  // both returns. Clip the lower band to the clearance above the road.
  function ribbon(span, bottom, panel) {
    const count=Math.max(1,Math.round(span/5.4)), pitch=span/count
    for(let j=0;j<3;j++){
      const v=j*o.h/3
      if(v+o.h/3<=bottom)continue
      const sill=Math.max(bottom+.22,v+.94),head=v+3.21
      const base=Math.max(bottom,v)
      panel(0,(base+sill)/2,span,sill-base,.78,1.74,stone)
      panel(0,v+3.64,span,.3,.84,1.86,trim)
      for(let k=0;k<count;k++){
        const u=(k+.5)*pitch-span/2
        panel(u,(sill+head)/2,pitch*.96,head-sill,.06,.08,'#292e31')
        panel(u,(sill+head)/2,pitch*.96-.12,head-sill-.13,.11,.04,'#466875')
        panel(u,(sill+head)/2,.09,head-sill,.15,.08,trim)
      }
    }
  }
  ribbon(length,clearance,(u,v,w,h,d,t,c)=>box(u,v,-depth/2-d,w,h,t,c))
  for(const side of [-1,1]){
    const end=side*length/2
    const face=offset=>(u,v,w,h,d,t,c)=>box(end+side*d,v,u+offset,t,h,w,c)
    ribbon(depth,clearance,face(0))
    ribbon(3.26,0,face(3.44))
  }
  for (let i = 0; i < bays; i++) {
    const u = length * ((i + 0.5) / bays - 0.5)
    box(u, clearance - 0.02, 0, 0.14, 0.09, depth, trim)
    if (i % 2 === 0) box(u, clearance - 0.08, 0, 0.28, 0.04, 1.05, '#fff1c8')
  }
}
