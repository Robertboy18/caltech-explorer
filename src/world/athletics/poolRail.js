// Piers along the north edge of the two 25-yard pools. The B23 tops
// run in a line 1.0 m south of the old rail, on ~4.44 m centres. Gate
// openings and picket spacing are estimates from the September walk.
export const deckY = -3.94
export const railZ = 415.04
const piers = [-174.94,-172.92,-168.48,-164.04,-159.6,-155.16,-150.72,-146.28,
  -141.84,-137.4,-132.96,-128.52,-124.08,-119.64,-114.44]
const stone='#e1d7c6', steel='#222f32', ridge='#354243'
const sill=.74, barTop=2.62, pierTop=3.05, tip=2.83

// A full-width gate interrupts the plinth, with a continuous row of
// spears above it. Walking and flight use the same closed gates.
export const northRails=piers.slice(1).map((r,i)=>{
  const l=piers[i]
  return [l,railZ,r,railZ,i===1 || i===piers.length-2 ? 'gate':'rail']
})

// The low face is continuous, including the closed gate leaves.
// Only check individual pier corners when the visitor clears the tips.
export function frontBarrier(x,z,h,pad) {
  const dz=Math.max(0,Math.abs(z-railZ)-.26)
  if (dz>pad || h>pierTop) return false
  if (h<=tip) {
    const dx=Math.max(0,piers[0]-.28-x,x-piers.at(-1)-.28)
    return dx*dx+dz*dz<=pad*pad
  }
  return piers.some(u=>{
    const dx=Math.max(0,Math.abs(x-u)-.28)
    return dx*dx+dz*dz<=pad*pad
  })
}

export function railPanels(panel) {
  const y=deckY
  const x=piers[0], end=piers.at(-1)
  panel((x+end)/2,railZ,end-x,.34,y-.19,y+tip)
  for(const u of piers) panel(u,railZ,.56,.52,y-.27,y+pierTop)
}

function pickets(b,l,r,lo,y) {
  // Two crossed strips let the narrow bars read even looking almost
  // parallel to the fence. Only the close batch needs the pointed tips.
  const n=Math.max(1,Math.floor((r-l)/.127))
  for(let i=0;i<n;i++) {
    const x=l+(r-l)*(i+.5)/n
    const p=(u,h,d=0)=>[x+u,y+h,railZ+d]
    b.quad(p(.012,lo),p(-.012,lo),p(-.012,barTop),p(.012,barTop),steel,.82)
    b.quad(p(0,lo,.015),p(0,lo,-.015),p(0,barTop,-.015),p(0,barTop,.015),ridge)
    b.fine(()=>{
      b.quad(p(.012,barTop),p(-.012,barTop),p(-.012,tip-.08),p(.012,tip-.08),steel)
      b.quad(p(0,tip-.13),p(-.034,tip-.087),p(0,tip),p(.034,tip-.087),steel)
    })
  }
}

export function poolRail(b) {
  const y=deckY
  const solid=(x,h,w,H,d,c)=>b.beam(x,y+h,railZ,w,H,d,c)
  for(const x of piers) {
    solid(x,(pierTop-.27)/2,.56,pierTop+.27,.52,stone)
  }
  for(const [start,,end,,kind] of northRails) {
    const l=start+.28, r=end-.28, mid=(l+r)/2
    solid(mid,barTop-.024,r-l,.048,.063,steel)
    solid(mid,2.37,r-l,.042,.052,steel)
    function fixed(a,d) {
      solid((a+d)/2,(sill-.24)/2,d-a,sill+.24,.37,stone)
      solid((a+d)/2,sill+.053,d-a,.044,.062,steel)
      pickets(b,a,d,sill+.063,y)
    }
    if(kind!=='gate') {
      fixed(l,r)
      continue
    }
    const w=1.31
    fixed(l,mid-w/2)
    fixed(mid+w/2,r)
    for(const u of [-1,1]) solid(mid+u*(w/2-.03),1.285,.06,2.57,.081,steel)
    for(const h of [.08,2.046]) solid(mid,h,w-.12,.084,.069,steel)
    solid(mid+.492,1.087,.19,.265,.124,steel)
    pickets(b,mid-w/2+.06,mid+w/2-.06,.118,y)
  }
}
