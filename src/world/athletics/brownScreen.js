// Brown's north end, seen approaching along the tennis walk. Facilities
// edge 3 is a screened utility bay. Keep the service spaces closed.
// Panel widths, grille depth and the outlines behind the wire are estimates.
const steel='#646e6d', rim='#a7b1af', recess='#3e4448', oxide='#886053'

// Share the single transparent draw used by the adjacent court fences.
export function brownWire(panel) {
  panel(-39.874,418.268,-64.74,418.298,.51,3.32,3.25,15)
}

export function brownScreen(b,len,plane,box,pos) {
  const w=len-.14
  plane(.068,-.12,w,3.39,.018,'#808b8b',.66)
  // Two dark angular enclosures step up to the soffit. A narrow red
  // frame catches the light along the edges, behind the grey screen.
  const hood=(x,X,y,Y,d)=>{
    const point=(u,v)=>pos(u,v,d)
    b.quad(point(x,.17),point(X,.17),point(X,Y),point(x,y),recess,.51)
    const trim=(u,v)=>pos(u,v,d+.012)
    b.quad(trim(x,y-.084),trim(X,Y-.084),trim(X,Y),trim(x,y),oxide)
    box(x,.13+y/2,.065,y-.075,d+.014,.053,oxide)
  }
  hood(2.4,5.49,1.01,2.21,.046)
  hood(5.49,7.62,2.21,2.21,.072)
  hood(7.62,8.82,2.21,3.15,.067)
  hood(8.82,10.76,3.15,3.15,.094)
  hood(10.76,12.42,3.15,1.37,.06)
  hood(15.45,16.93,1.03,3.12,.047)
  hood(16.93,20.39,3.12,3.12,.088)
  hood(20.39,21.51,3.12,1.33,.069)
  for(const u of [1.45,22.53]) {
    plane(u-.71,1.36,1.42,.95,.12,'#41494c')
    b.fine(()=>{
      for(let i=0;i<8;i++) box(u,1.46+.111*i,1.45,.04,.141,.039,rim)
    })
  }
  box(len/2,.143,w,.83,.171,.049,'#505859')
  box(len/2,1.693,w,.055,.243,.043,steel)
  box(len/2,3.242,w,.077,.28,.08,recess)
  for(let i=0;i<=10;i++) box(.07+w*i/10,1.82,.059,2.98,.237,.046,rim)
  b.fine(()=>{
    for(let i=0;i<7;i++)
      box(len/2,.028+i*.081,w,.022,.208,.037,'#818b89')
  })
}

// White segmented sheet above the screened face, below the barrel lip.
// Use the exact roof chord endpoints so the trim doesn't scallop in flight.
export function brownCladding(b,arc) {
  const z=420.5, pale='#f9fafa', seam='#bbc1c2'
  const point=(i,cut=0,depth=.046)=>{
    const [x,y]=arc(i,z)
    return [x,y-cut,z-depth]
  }
  for (let i=0;i<36;i++) {
    b.quad(point(i,.158),point(i+1,.158),point(i+1),point(i),'#d6dad9')
    b.quad(point(i,0,0),point(i+1,0,0),point(i+1),point(i),pale)
    b.quad(point(i,.158,0),point(i+1,.158,0),point(i+1,.158),point(i,.158),seam)
  }
}
