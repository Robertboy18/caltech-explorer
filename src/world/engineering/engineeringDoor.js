import { SphereGeometry } from 'three'

const silver='#c6c8c4', pull='#bbb9b1', glass='#27343b', steel='#464446'
const plaque='#29292b', globe='#ffe0a4'
const ball=new SphereGeometry(1,16,10)

// East-facing double doors, repeated on the platform above, with a globe
// light before each. The wall plane is x=199.61. Sizes are estimates.
export function engineeringDoors(b,base){
  const north=-188.12, south=-186.56, middle=(north+south)/2
  for(const y of [base,base+4]){
    // Rails run into the jambs and sit 5 mm behind them, so no faces meet.
    for(const z of [north+.035,south-.035])b.box(199.66,y+1.515,z,.08,3.01,.07,silver)
    for(const v of [2.22,2.98])b.box(199.6575,y+v,middle,.075,.06,1.43,silver)
    b.box(199.64,y+2.6,middle,.03,.68,1.4,glass)
    for(const s of [-1,1]){
      b.box(199.64,y+1.105,middle+s*.353,.03,2.15,.69,glass)
      const z=middle+s*.07
      b.box(199.7025,y+1.08,z,.025,.42,.025,pull)
      for(const v of [.91,1.25])b.box(199.6725,y+v,z,.045,.022,.018,pull)
    }
    b.shape(ball,200.7,y+3.37,-187.37,.13,.13,.13,globe)
    b.box(200.7,y+3.66,-187.37,.025,.34,.025,steel)
  }
  b.box(199.6275,base+1.45,north-.26,.015,.16,.22,plaque)
}
