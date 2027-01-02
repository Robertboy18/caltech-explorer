import { hedge } from '../grounds/walkDetails'

// West entry of #046. The 2.21 × .56 m recess is the footprint, not
// the clear door width. Estimate sections and colours from the pond walk.
// The bronze surround, gridded glazing, tall tablet and bench pair are
// distinct from Guggenheim's silver door on the opposite side of the walk.
const sides=[-1,1]
const bronze='#3d2c22', steel='#272522', limestone='#c7b299'

export function karmanEntry(sill,plane,box) {
  const center=1.105, bottom=sill+1.2
  plane(center-.82,sill,1.64,2.4,.05,'#333842')
  // Vertical stiles run through the transom. The short bars butt against
  // each stile so none share a face over the pane.
  for (const s of sides) {
    box(center+s*.888,bottom,.136,2.4,.076,.152,bronze)
    box(center+s*.435,bottom,.064,2.4,.083,.056,steel)
    // The jamb ends at the transom cap, with a separate head return.
    for(const [y,height,n] of [[sill,2.504,4],[sill+2.504,1.02,2]]) {
      box(center+s*1.029,y+height/2,.146,height,.222,.448,bronze)
      const course=height/n
      for(let j=0;j<n;j++)
        box(center+s*1.029,y+(j+.5)*course,.148,course-.006,.50,.108,limestone)
    }
  }
  for (const [du,w] of [[-.6435,.353],[0,.806],[.6435,.353]]) {
    box(center+du,sill+.07,w,.14,.08,.073,bronze)
    for (const y of [.48,.853,1.226,1.599,1.972])
      box(center+du,sill+y,w,y===1.972?.053:.023,.08,.053,steel)
  }
  // Two pulls on the dark meeting stile left of the wider pane.
  box(center-.435,sill+.956,.155,.37,.124,.026,'#614832')
  for(const s of sides) box(center-.435+s*.051,sill+.956,.032,.36,.158,.042,'#29272a')
  box(center,sill+2.45,1.912,.10,.076,.152,bronze)
  box(center,1.967,1.912,.786,.06,.114,'#684732')
  box(center,1.966,1.614,.55,.129,.026,'#886349')
  box(center,2.477,1.912,.234,.255,.51,bronze)
  box(center,2.676,2.21,.175,.501,.107,limestone)
  // A shallow, contrasting return under the head. The back light is
  // behind the top row and doesn't require a separate light source.
  plane(center-.122,sill+2.084,.244,.211,.055,'#b7b194')
}

// The 2020 approach shows an uninterrupted plaster wall above the head.
// The survey's recess continues below it. Return the plaster to within
// 3 mm of the adjacent faces and reveal the upper lights in that wall.
export function karmanUpper(h,first,light,box,cream) {
  const start=2.7635, top=h-.01, depth=.557, u=1.39, w=1.26
  const left=u-w/2, right=u+w/2
  function plaster(a,b,lo,hi) {
    if(hi>lo) box((a+b)/2,(lo+hi)/2,b-a,hi-lo,depth/2,depth,cream)
  }
  plaster(0,left,start,top)
  plaster(right,2.21,start,top)
  let sill=start
  for(let v=first;v+1.025<top;v+=3.85) {
    plaster(left,right,sill,v-1.025)
    light(u,v,1.12,1.91,2,2,undefined,.427)
    sill=v+1.025
  }
  plaster(left,right,sill,top)
}

export function karmanInscription(base,label) {
  label([1762,8,270,96],[37.997,base+1.966,141.265],1.548,.479,-Math.PI/2,
    ['KARMAN LABORATORY','OF FLUID MECHANICS','AND JET PROPULSION'],
    '#cfb896','center','sans-serif','bold ')
  // Edge 4 is slightly oblique. Follow its actual normal.
  label([8,400,422,58],[37.601,base+.416,144.28],3.34,.342,-Math.atan2(4.07,.06),
    ['CENTER FOR','AUTONOMOUS SYSTEMS AND TECHNOLOGIES'],'#46372a','left','sans-serif','bold ')
}

// Bench centres estimated from the 2020 approach. Low returns in B23
// agree with the northern row and a break through the middle.
export function karmanWalk(b,ground) {
  const x=36.162, length=2.14, width=.526
  for (const s of sides) {
    const z=141.25+s*1.95, y=ground(x,z)+.45
    b.bench(x,z,y,length,width,s>0?Math.PI:0)
    b.box(x,y-.068,z,length-.328,.136,width,'#af9b88')
    for(const end of sides) {
      const u=x+end*(length-.164)/2
      const floor=Math.min(ground(u-.082,z),ground(u+.082,z))-.063
      b.box(u,(y+floor)/2,z,.164,y-floor,width,'#dfd7c9')
    }
  }
  hedge(b,ground,37.067,135.53,0,2.567,1.13)
  hedge(b,ground,37.058,144.28,0,1.229,.983)
}
