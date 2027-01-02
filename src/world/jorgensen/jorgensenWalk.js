import { IcosahedronGeometry } from 'three'
import { apronEdge, apronPost, apronPanel } from './jorgensenPlan'
import { hedge } from '../grounds/walkDetails'

// Direction sign at the foot of the main walk, distinct from the post at
// the low end of the ramp. Draw the symbol without relying on an emoji font.
function direction(b) {
  const { x, z, bottom } = apronPost
  const { angle,w,d } = apronPanel
  const c = Math.cos(angle), s = Math.sin(angle)
  const y = (apronPanel.top+apronPanel.bottom)/2
  b.box(x, (bottom+y)/2, z, .1, y-bottom, .074, '#718398', angle)
  b.box(apronPanel.x, y, apronPanel.z, w, apronPanel.top-apronPanel.bottom, d, '#4f7296', angle)
  b.fine(() => {
    const face = d/2+.004
    const point = (u,v) => [apronPanel.x + c*u + s*face, y+v, apronPanel.z - s*u + c*face]
    function line(u,v,a,d,w=.018) {
      const m = w / (2 * Math.hypot(u-a,v-d))
      const i = (v-d)*m, j = (a-u)*m
      b.quad(point(u-i,v-j),point(a-i,d-j),point(a+i,d+j),point(u+i,v+j),'#f9faf6')
    }
    const arc = (u,v,r,start,end,steps,w) => {
      const p = i => {
        const t = start + i*(end-start)/steps
        return [u+r*Math.cos(t), v+r*Math.sin(t)]
      }
      for (let i=0; i<steps; i++) line(...p(i), ...p(i+1),w)
    }
    arc(-.039,.157,.011,0,Math.PI*2,10,.024)
    arc(-.03,.014,.064,2.05,5.92,15)
    line(-.039,.124,-.031,.04,.023)
    line(-.035,.096,.021,.096)
    line(-.038,.045,.045,.045,.022)
    line(.036,.049,.073,-.022)
    line(.067,-.02,.101,-.01)
    line(-.068,-.135,.066,-.135)
    for (const sign of [-1,1]) line(.062,-.135,.024,-.135+.041*sign)
  })
}

const ball = new IcosahedronGeometry(1,0)

// Clipped mounds turn with the kerb beside a low drift of pink spikes.
// Fit the bed to the mapped paving. Sizes and species are estimates.
export function labApron(b, ground) {
  direction(b)
  for (let i=0;i<16;i++) {
    const z = -19.63-i*.642
    const x = apronEdge(z)+.56
    const y = ground(x,z), h = .59 + .069*Math.sin(i*2.2)
    b.steps?.shrubs?.push([x,y,z,h,.56+.043*Math.cos(i*3)])
    b.shape(ball,x,y+h*.42,z,.38,h*.505,.36,'#496632',i)
  }
  // The flowering hedge sits in bed 604, south of the west crosswalk.
  hedge(b,ground,127.02,-24.83,-.835,4.89,1.064,'#f5f1ea')
  // Low tufts under the name board stop below its 36.5 cm lower lip.
  for (let i=0;i<28;i++) {
    const x = 121.3 + (i%7)*.592 + .107*Math.sin(91*i)
    const z = -18.93 + Math.floor(i/7)*.59 + .113*Math.cos(17*i)
    const y = ground(x,z), h = .237+.033*Math.cos(13*i)
    b.steps?.shrubs?.push([x,y,z,h,.504])
    b.shape(ball,x,y+h*.29,z,.263,h*.465,.249,'#607337',i)
  }
  b.steps?.shrubs?.push([134.33,ground(134.33,-19.52),-19.52,.54,.598])
  hedge(b,ground,135.03,-29.47,3.45,1.77,1.08,'#cc483d')
  hedge(b,ground,135.05,-19.43,5.49,-2.43,.514)
  b.fine(()=>{
    // Rigid stems wash out beyond the first distance band.
    for (let i=0;i<45;i++) {
      const x = 134.62 + (i%5)*.718 + .139*Math.cos(i*41)
      const z = -20.97 - (x-134.56)*.45 - Math.floor(i/5)*.675 + .148*Math.sin(i)
      const y = ground(x,z)
      const rise=.415+.067*Math.cos(i*13)
      b.steps?.shrubs?.push([x,y,z,rise,.732])
      b.shape(ball,x,y+.122,z,.335,.164,.364,'#625c38',i)
      for (let j=0;j<8;j++) {
        const a=i*61+j*2.4, c=Math.cos(a), s=Math.sin(a)
        const h=y+rise+.218+.132*Math.cos(a*7)
        const p = (w,t) => [x+c*(.18+(t-y)*.147)-s*w,t,z+s*(.18+(t-y)*.136)+c*w]
        b.quad(p(-.008,y+.122),p(.008,y+.122),p(.007,h),p(-.007,h),'#b8947e')
        b.quad(p(-.021,h-.126),p(.018,h-.105),p(.014,h+.004),p(-.012,h+.018),
          ['#bb6056','#d37c73','#b88979','#e2ac97'][j%4])
      }
    }
  })
}
