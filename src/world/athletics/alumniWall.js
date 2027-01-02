import { engrave } from '../broad/broadLettering'

// Brown Gym, short face to the west of the orange panel. Facilities
// defines the corners. Offsets and letter spacing follow the 2024 walk.
export function alumniWall(b,len,plane,box,pos) {
  plane(.012,-.34,len-.024,3.64,.015,'#e1d9cf',.91)
  box(len/2,3.29,len-.015,.101,.021,.095,'#ddd7c8')
  const center=len*.537, strokes=[]
  for(const [name,w,h] of [['ALUMNI',2.24,1.977],['SWIMMING POOL',2.61,1.651]]) {
    engrave(points=>strokes.push(points),name,center-w/2,w,h,.186)
  }
  for(const path of strokes)
    b.quad(...path.map(([u,v])=>pos(u,v,.053)),'#88847f',.69)
  b.fine(()=>{
    for(const path of strokes) for(let i=0;i<4;i++) {
      const a=path[i], c=path[(i+1)%4]
      b.quad(pos(...c,.053),pos(...a,.053),pos(...a,.014),pos(...c,.014),'#534f48')
    }
    for (const u of [.139,.247,len-.694,len-.511,len-.348]) {
      const w=u<.4?.052:.108
      box(u,1.591,w,3.36,.028+w/2,w,'#bac0c1')
      for(const h of [.46,1.94,2.86])
        box(u,h,w+.023,.037,.031+w/2,w+.026,'#797e81')
    }
  })
}

// Corrugated lower panel beneath the final strip of shaded glass. The
// existing returns set the width and the opening stays closed.
export function orangePanel(b,base) {
  const x=-108.08, w=1.888, low=-.304
  b.box(x,base+(1.592+low)/2,416.221,w,1.592-low,.04,'#bc5341')
  b.box(x,base+1.578,416.187,w,.036,.042,'#6b4741')
  b.fine(()=>{
    for(let i=0;i<29;i++)
      b.box(x+w*((i+.5)/29-.5),base+(1.56+low)/2,416.197,.018,1.56-low,.019,'#d66c54')
  })
}
