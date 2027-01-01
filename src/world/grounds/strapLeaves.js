// Three triangles per blade. Kept in the close batch on the Brown and
// Alumni walks, where the width of a single plant stays under a metre.
const grass=['#87ac53','#73a44d','#9fba61']
export function strapLeaves(b,x,y,z,seed,size=1,width=1,colors=grass) {
  for(let j=0;j<9;j++) {
    const angle=seed+2.4*j, c=Math.cos(angle), s=Math.sin(angle)
    const point=(r,h,w)=>[x+width*(c*r-s*w), y+size*h, z+width*(s*r+c*w)]
    const reach=.12+j*.024, h=.51-.025*j+.058*Math.sin(j*5+seed)
    const color=colors[(j+seed)%colors.length]
    const left=point(.54*reach,.75*h,-.049), right=point(.54*reach,.75*h,.049)
    b.quad(point(0,0,-.023),point(0,0,.023),right,left,color,.44)
    b.vertex(...left,color)
    b.vertex(...right,color)
    b.vertex(...point(reach,h,0),color,1.32)
  }
}
