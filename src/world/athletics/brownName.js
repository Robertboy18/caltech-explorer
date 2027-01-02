import { engrave } from '../broad/broadLettering.js'

// The walk shows a continuous exposed-aggregate face from the north
// slider across the corner, behind the three red racks. Fit it between
// the surveyed door return and the next service bay. Letter sizes and
// relief are estimated from the close view, not from the roof returns.
const west = -76.852, east = -72.979, front = 415.05
const width = east-west, centre = (west+east)/2

export function nameWall(base, emit) {
  const depth = 416.26 - front
  emit(centre,front+depth/2,width,depth,base-.24,base+2.78,'#c2a68e')
  // The smooth coping projects a little over the east end. It needs
  // its own contact above the wall and below the roof.
  emit(centre,415.121,width+.012,.31,base+2.727,base+3.347,'#e8dece')
}

export function brownName(b, base) {
  nameWall(base,(x,z,w,d,lo,hi,color)=>{
    b.box(x,(lo+hi)/2,z,w,hi-lo,d,color)
    b.contacts?.box(x,z,w,d,0,lo,hi)
  })

  // The cast letters face north. Their pale fronts carry through middle
  // distances. Only draw the darker returns close to the wall.
  const strokes = []
  const span = 3.21, stretch = 1.18
  for (const [text, height] of [['SCOTT BROWN',2.29],['GYMNASIUM',1.94]]) {
    engrave(path => strokes.push(path.map(([u,v]) =>
      [centre+span/2-u*stretch,base+v,front-.034])),
    text,0,span/stretch,height,.186)
  }
  for (const stroke of strokes) b.quad(...stroke,'#f2f6f8')
  b.fine(()=>{
    for (const stroke of strokes) for (let i=0;i<4;i++) {
      const a=stroke[i], c=stroke[(i+1)%4]
      b.quad(c,a,[a[0],a[1],front+.002],[c[0],c[1],front+.002],'#6d7376')
    }
  })
}
