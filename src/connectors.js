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
  const stone = '#f6f1e6', trim = '#e8dfce'
  const box = (u, h, v, l, H, w, c) => b.box(x+u,o.base+h,z+v,l,H,w,c)
  // The footprint mesh already caps the link. Stop both infill solids below it.
  const cap=o.h-.12
  box(0, (cap - 4) / 2, 3.44, length, cap + 4, 3.26, stone)
  box(0, (clearance + cap) / 2, 0, length, cap - clearance, depth, stone)
  // Match the South Mudd bays above the open drive.
  function baysAbove(span, bottom, panel) {
    const count=Math.round(span/1.94), pitch=span/count
    panel(0,o.h,span+.3,.34,.5,1.87,trim)
    for(let j=0;j<count;j++){
      const u=(j+.5)*pitch-span/2
      for(const v of [1.89,5.91,o.h-2.03]){
        if(v<bottom || (v===5.91 && j%2))continue
        const h=v===1.89?3.53:v===5.91?1.46:1.97
        panel(u,v,pitch-.3,h,.07,.09,'#344454')
        panel(u,v,.06,h,.14,.08,trim)
        if(v===5.91){
          for(const s of [-1,1])panel(u+s*(pitch/2-.07),6.06,.14,1.89,.54,1.06,stone)
          panel(u,6.96,pitch,.15,.5,.93,stone)
        }
      }
    }
  }
  baysAbove(length,clearance,(u,v,w,h,d,t,c)=>box(u,v,-depth/2-d,w,h,t,c))
  for(const side of [-1,1]){
    const end=side*length/2
    const face=offset=>(u,v,w,h,d,t,c)=>box(end+side*d,v,u+offset,t,h,w,c)
    baysAbove(depth,clearance,face(0))
    baysAbove(3.26,0,face(3.44))
  }
  for (let i = 0; i < bays; i++) {
    const u = length * ((i + 0.5) / bays - 0.5)
    box(u, clearance - 0.02, 0, 0.14, 0.09, depth, trim)
    if (i % 2 === 0) box(u, clearance - 0.08, 0, 0.28, 0.04, 1.05, '#fff1c8')
  }
}
