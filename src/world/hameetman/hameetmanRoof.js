// Both roof planes use heights above the Hameetman entrance datum.
// The April 2026 Facilities layer resolves the southwest well and the
// notches in the solar fields. The flight survey supplies the heights.
// Box seams, rack counts and the smaller cabinet height are estimates.
const north = 9.04, south = 10.69, deck = 9.23
const well = [116.5,124.8,53.75,66.9]
// Centres, dimensions, top and the number of lid sections.
const cases = [
  [120.55,56.8,3,5.6,11.52,5],
  [118.1,63.45,2.85,5.7,11.5,5],
  [118.2,56.5,1.5,5.2,11.09,3],
]

// A run is a single row on two transverse rails. The stair bank alone
// has portrait modules. Leave the white gap in the twelfth row open.
const runs = []
function add(x,z,cols,top,portrait=false) {
  const pitch = portrait ? 1.2 : 2.04
  runs.push({ x:x+pitch*cols/2, z, cols, pitch, top, portrait })
}
for (let row=0;row<20;row++) {
  const z = 27 + 1.15*(row+.5)
  const start = [0,0,0,0,0,0,1,2,2,1,1,3,0,1,2,2,2,2,2,2][row]
  if (row===11) add(117.6,z,2,north)
  add(117.6+start*2.04,z,7-start,north)
}
for (let row=0;row<10;row++) add(126.5,54.9+1.15*(row+.5),10,south)
for (const z of [48.8,50.8]) add(114.6,z,3,north,true)

export function centerTower(x, z) {
  // Include the Float32 corners of the uploaded cap.
  const pad = .00001
  return x >= 113.765-pad && x <= 115.695+pad && z >= 44.885-pad && z <= 53.835+pad
}

export function centerRoof(x,z) {
  const [l,r,t,d]=well
  if (x>l && x<r && z>t && z<d) {
    for (const [X,Z,w,h,top] of cases)
      if (Math.abs(x-X)<=w/2+.00001 && Math.abs(z-Z)<=h/2+.00001) return top
    return deck
  }
  // Use the high edge of a row for clearance. Following each individual
  // tilt would bump the flight camera every metre.
  for (const p of runs)
    if (Math.abs(z-p.z)<=(p.portrait?1:.575) && Math.abs(x-p.x)<=p.pitch*p.cols/2)
      return p.top+(p.portrait?.35:.32)
  return centerTower(x,z) ? 9.12 : (z<53 ? north : south)+.07
}

export function centerLids(box, snow) {
  // The two-storey mass carries over the open east passage. The four
  // wings around the service floor all have an exposed white border.
  const [l,r,t,d]=well
  const fill=(left,right,front,back,top,material=snow)=>{
    box((left+right)/2,(top+4.05)/2,(front+back)/2,
      right-left,top-4.05,back-front,material)
  }
  box(124.63,(north+4.05)/2,39.275,17.87,north-4.05,27.45,snow)
  box(124.63,north+.03,39.275,17.87-.38,.08,27.45-.38,'#adaca5')
  fill(115.7,l,53,67.88,south)
  fill(r,149.1,53,67.88,south)
  fill(l,r,53,t,south)
  fill(l,r,d,67.88,south)
  const trim=.19
  const cap=(left,right,front,back)=>{
    box((left+right)/2,south+.03,(front+back)/2,right-left,.08,back-front,'#adaca5')
  }
  cap(115.7+trim,l-trim,53+trim,67.88-trim)
  cap(r+trim,149.1-trim,53+trim,67.88-trim)
  cap(l-trim,r+trim,53+trim,t-trim)
  cap(l-trim,r+trim,d+trim,67.88-trim)

  fill(l,r,t,d,deck-.07)
  box((l+r)/2,deck-.04,(t+d)/2,r-l,.08,d-t,'#c4c3be')
  for (const [x,z,w,h,top,n] of cases) {
    const rise=top-deck
    box(x,deck+(rise-.05)/2,z,w-.11,rise-.05,h-.1,'#a6a49c')
    box(x,top-.045,z,w,.054,h,'#807e75')
    for (let i=0;i<n;i++)
      box(x,top-.014,z+h*((i+.5)/n-.5),w,.028,h/n-.026,'#d6d3c8')
  }

  const tilt = -.061
  for (const { x,z,cols,pitch,portrait,top } of runs) {
    const offset = portrait ? .64 : .36
    for (const dz of [-offset,offset]) {
      const h=.23-.05-dz*Math.tan(tilt)-.07
      box(x,top+.07+h/2,z+dz,cols*pitch-.33,h,.102,'#494b4b')
    }
    for (let i=0;i<cols;i++)
      box(x+pitch*(i-(cols-1)/2),top+.23,z,portrait?1.147:1.988,
        .11,portrait?1.94:1.09,'#364955',0,0,tilt)
  }
}
