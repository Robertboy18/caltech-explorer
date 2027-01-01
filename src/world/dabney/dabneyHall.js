import { PlaneGeometry } from 'three'
import { painted } from '../../interiors/roomKit'
import { courtGlass } from '../../interiors/courtGlass'
import { divisions, gardenAxes, gardenFrame, radius, rise, spring } from './dabneyBays'

const oak = '#985f39', walnut = '#684029', iron = '#2b2723', pale = '#cfc4ae'
const sides = [-1, 1]

// Caltech Filming's two opposite views of the east hall. The shallow
// gallery is scenery. Keep all travel on the event floor underneath.
export function galleryEnds({ box, w, d }) {
  for (const side of sides) {
    const wall = side * (d-.041)
    const half = side < 0 ? 1.532 : 1.187
    for (const s of sides) {
      const x=s*(w+half)/2, width=w-half
      box(x,1.29,wall,width,2.58,.08,oak,'wood')
      for(let j=0;j<=4;j++)
        box(x,.18+j*.579,side*(d-.085),width,.058,.064,'#b27746','wood')
      for(let j=0;j<=6;j++)
        box(x+(j-3)*width/6,1.31,side*(d-.086),.048,2.42,.072,'#ae6f43','wood')
    }
  }
  const front=d-2.39
  box(0,3.39,d-1.22,2*w,.58,2.44,oak,'wood')
  box(0,3.69,front,2*w,.088,.158,'#aa7143','wood')
  box(0,4.53,front,2*w,.09,.138,walnut,'wood')
  const step = w/16
  for (let i=-16;i<=16;i++) {
    const stile = i%8===0
    box(i*step,stile?3.875:4.108,front-(stile?.048:0),stile?.114:.044,
      stile?1.44:.819,stile?.128:.068,oak,'wood')
    if (i===16) continue
    for (const s of sides) {
      const slope=(i%2===0 ? s:-s)*Math.atan2(.32,step)
      box((i+.5)*step,4.108+s*.16,front,Math.hypot(step,.32),.042,.048,oak,'wood',0,0,slope)
    }
  }
  // High doors behind the lattice, reached only from outside this hall.
  for (const s of sides) {
    box(1.25+s*.471,4.738,d-.068,.934,2.12,.132,walnut,'wood')
    box(1.25+s*.076,4.71,d-.158,.034,.265,.06,'#a57e45','metal')
  }
  box(1.25,5.84,d-.085,2.03,.124,.17,oak,'wood')
  box(1.25,6.27,d-.193,3.92,.04,.04,iron)
  for(const s of sides) box(1.25+s*1.857,6.19,d-.107,.05,.22,.22,iron)
  box(-2.67,4.959,d-.06,2.65,1.592,.12,walnut,'wood')
  box(-2.67,4.959,d-.117,2.502,1.448,.034,'#374144')
}

export function gardenWindows(k) {
  const pane = courtGlass('dabney',0,9.4)
  const height=spring+radius-rise, center=rise+height/2
  // Build the arch on the window itself so its silhouette also clips
  // reflections. One shared buffer and a single map for the whole wall.
  const arch=new PlaneGeometry(radius*2,height,divisions,1)
  const pos=arch.getAttribute('position')
  for(let j=0;j<=divisions;j++){
    const a=Math.PI*(1-j/divisions)
    pos.setXY(j,radius*Math.cos(a),spring+radius*Math.sin(a)-center)
    pos.setX(j+divisions+1,radius*Math.cos(a))
  }
  for(const z of gardenAxes){
    const frame=k.fixture(-k.w+.236,z,Math.PI/2)
    const window=pane(frame,center,radius*2,height)
    window.geometry.dispose()
    window.geometry=arch
    k.dayPanes.push(window)
    gardenFrame((u,y,r,w,h,d,c,roll=0)=>frame.box(u,y,r,w,h,d,c,'wood',0,0,roll),.236)
    for (const side of sides) {
      const a=side*1.516
      frame.box(a,2.278,.044,.256,4.556,.224,oak,'wood')
      for (const dx of [-.09,0,.09]) frame.box(a+dx,2.278,.183,.069,4.556,.139,'#b47e53','wood')
    }
    frame.box(0,4.56,.106,3.412,.118,.401,walnut,'wood')
  }
}

export function hearth({ box, oval, solid, d, h }) {
  const back = -d
  // A tall plaster chimney, moulded stone lintel and shallow fireguard.
  box(0,1.83,back+.342,3.064,3.66,.716,pale)
  box(0,(3.66+h)/2,back+.27,2.06,h-3.66,.57,'#e0d6c4')
  for(const s of sides) {
    const rise = h-3.66, run = .473
    box(s*1.02,3.66+rise/2,back+.327,.486,Math.hypot(rise,run),.57,'#e0d6c4',
      'matte',0,0,s*Math.atan2(run,rise))
    for (const i of [0,1]) {
      const x=s*(2.24+i*1.38)
      box(x,4.264,back+.038,.897,.235,.076,'#62605a')
      for (let j=-1;j<=1;j++) box(x,4.264+j*.06,back+.083,.89,.019,.039,'#79766d')
    }
  }
  box(0,1.576,back+.466,3.31,.28,.94,'#d4c6ad')
  box(0,1.773,back+.51,3.39,.11,.968,'#e3d8c4')
  for(let i=-14;i<=14;i++) box(i*.111,1.694,back+.93,.069,.083,.068,'#baac98')
  box(0,.694,back+.701,2.087,1.388,.041,'#211b1b')
  for (const s of sides) box(1.262*s,.701,back+.733,.44,1.4,.243,'#d9cdbc')
  box(0,.425,back+.904,2.879,.042,.048,iron)
  for(let i=-8;i<=8;i++) box(i*.175,.22,back+.904,.032,.44,.042,iron)
  box(0,2.652,back+.721,1.09,1.333,.08,'#a98551','metal')
  box(0,2.652,back+.78,.96,1.211,.057,'#302924')
  oval(0,2.88,back+.812,.264,.36,.039,'#9e7655')
  oval(0,2.422,back+.812,.617,.552,.042,'#282122')
  solid(0,back+.43,3.31,.94)
}

// An original woven pattern based on the colours and size of the hanging.
// The reference photograph is never sampled into a game texture.
export function hanging(k) {
  const { w, random } = k
  const tex=painted(384,448,(c,W,H)=>{
    const colors=['#86412e','#944d36','#b27a48','#5d5235','#927949','#725732','#d2aa71']
    c.fillStyle='#643823'
    c.fillRect(0,0,W,H)
    for(let j=0;j<5;j++){
      const pad=4+j*4
      c.fillStyle=colors[5-j]
      c.fillRect(pad,pad,W-2*pad,H-2*pad)
    }
    for(let i=0;i<1650;i++){
      const a=random()*2*Math.PI, r=Math.sqrt(random())
      const x=W*.5+W*.42*r*Math.cos(a), y=H*.5+H*.43*r*Math.sin(a)
      c.fillStyle=colors[(random()*colors.length)|0]
      c.beginPath()
      c.ellipse(x,y,3+random()*6,6+random()*11,a+random(),0,2*Math.PI)
      c.fill()
    }
    for(let i=0;i<H;i+=3){
      c.fillStyle=i%2 ? '#fff9dd27':'#31181628'
      c.fillRect(0,i,W,1)
    }
  })
  // Span the clear bay between the trusses. The pitched ceiling is
  // 5.27 m above the floor here, considerably lower than at the ridge.
  k.box(w-.096,5.106,.2,.036,.04,2.58,iron)
  for(const side of sides) k.box(w-.05,5.079,.2+side*1.213,.116,.122,.04,iron)
  const fabric=k.panel(w-.109,3.947,.2,2.004,2.312,tex,-Math.PI/2)
  return day => fabric.material.color.setScalar(.29+.52*day)
}

export function eventChair(k,x,z) {
  const { box, solid }=k
  solid(x,z,.49,.49,true,0,.97)
  box(x,.446,z,.47,.067,.456,'#28272a','upholstery')
  box(x,.792,z+.236,.443,.321,.037,'#c67a44','wood',0,.143)
  for(const side of sides) {
    box(x+side*.21,.372,z+.213,.024,.744,.027,iron)
    box(x+side*.21,.327,z-.156,.024,.654,.027,iron)
    box(x+side*.21,.647,z+.024,.039,.032,.384,'#845334','wood')
  }
  k.seats.push({x,z,y:1.19,yaw:0})
}
