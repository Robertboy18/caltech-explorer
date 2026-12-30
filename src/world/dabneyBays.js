// The mapped walk meets the centre arch at x=10.25. The other two axes
// are estimates from Caltech Library's garden photograph and the two
// views of the east hall. The room faces east along its local -z axis.
export const gardenAxes = [-5.44, -.73, 3.98]
export const gardenX = z => 9.52 - z
export const spring = 3.09, radius = 1.32, rise = .16
export const divisions = 16
const cedar = '#6f2e2a', stile = '#773530', iron = '#3c2924'

// Local horizontal coordinate, height above the garden walk, relief.
// The two views carry the same arched outline, side lights and fanlight.
export function gardenFrame(emit,back) {
  const reveal = (x,y,w,h,roll) => emit(x,y,(.095-back)/2,w,h,.095+back,cedar,roll)
  for(const s of [-1,1]) {
    reveal(s*radius,spring/2,.114,spring)
    emit(s*.775,spring/2,.036,.114,spring,.121,cedar)
    for(const y of [.93,1.62,2.31]) {
      emit(s*.386,y,.044,.732,.032,.066,stile)
      emit(s*1.043,y,.044,.455,.032,.066,stile)
    }
    emit(s*1.055,.359,.017,.448,.44,.067,cedar)
    emit(s*.385,.32,.025,.731,.374,.086,cedar)
    emit(s*.123,1.176,.096,.024,.355,.089,'#ceab68')
    for(const y of [1.017,1.335]) emit(s*.082,y,.093,.103,.026,.042,'#ceab68')
    for(const u of [.373,.789,1.1]){
      const h=Math.sqrt(radius*radius-u*u)
      emit(s*u,spring+h/2,.042,.041,h,.061,stile)
    }
  }
  emit(0,.072,.014,2.67,.144,.19,iron)
  emit(0,spring/2,.057,.089,spring,.116,cedar)
  emit(0,spring,.041,2*radius,.122,.146,cedar)
  emit(0,spring+.531,.035,2.41,.056,.094,stile)
  for(let i=0;i<divisions;i++){
    const angle = Math.PI*(i+.5)/divisions
    const apothem = radius*Math.cos(Math.PI/(2*divisions))
    reveal(Math.cos(angle)*apothem,spring+Math.sin(angle)*apothem,
      2*radius*Math.sin(Math.PI/(2*divisions))+.013,.107,angle-Math.PI/2)
  }
}

export function gardenDoors(b, {pt}, yaw, center) {
  const glass='#315565', glow=.36
  for (const z of gardenAxes) {
    const u=(gardenX(z)-center)/Math.cos(yaw)
    const sill = .464 // Concealed behind the solid lower panels.
    b.box(...pt(u,(sill+spring)/2,.054),2*radius,spring-sill,.068,glass,yaw,0,0,glow)
    const bottom = a => pt(u+a,spring,.088)
    for(let i=0;i<divisions;i++) {
      const a=Math.PI*i/divisions, t=Math.PI*(i+1)/divisions
      const x=radius*Math.cos(a), X=radius*Math.cos(t)
      b.quad(bottom(x),pt(u+x,spring+radius*Math.sin(a),.088),
        pt(u+X,spring+radius*Math.sin(t),.088),bottom(X),glass,1,glow,false)
    }
    gardenFrame((a,y,v,w,h,d,c,roll=0)=>
      b.box(...pt(u+a,y,v+.096),w,h,d,c,yaw,roll),.096)
  }
}
