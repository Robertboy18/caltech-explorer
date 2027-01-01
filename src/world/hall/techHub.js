import { Box3, Vector3 } from 'three'
import { hall, hallLifts, northLandingZ, northPane, techDoor, techSouthPanes } from './hallPlan'
import { painted } from '../../interiors/roomKit'
import { techBench } from './techBench'
import { techLending } from './techLending'

// The two west doors share their plan axes with the tower. The cutaway
// drawings establish adjacencies, not room dimensions. Stop at the screened
// east end of the work bay. See docs/techhub.md.
const width = 10, depth = 6.6, east = 3.4, height = 3.21
const graphite = '#303338', iron = '#555a5c', warm = '#eee9de', glass = '#89a7b7'
const both = [-1,1]

function perimeter({box}) {
  const panes = []
  // A wall with actual openings. Preserve each individual aperture for
  // off-axis visibility, even when the desk or a mullion fills the view.
  for (const s of both) {
    const wall = s * depth
    let from = -width
    function fill(x,y,w,h) {
      if (w>0 && h>0) box(x,y,wall,w,h,.123,warm)
    }
    function opening(x, w, sill, top, bar, door = false) {
      const lo = x-w/2, hi = x+w/2
      fill((from+lo)/2,height/2,lo-from,height)
      fill(x,sill/2,w,sill)
      fill(x,(top+height)/2,w,height-top)
      from = hi
      panes.push(new Box3(new Vector3(lo,sill,wall-.084),new Vector3(hi,top,wall+.084)))
      box(x,(sill+top)/2,wall,w,top-sill,.024,glass,'glass')
      for (const t of both) {
        box(x+t*(w/2-.031),(sill+top)/2,wall,.062,top-sill,.149,graphite,'metal')
        if (door) {
          box(x+t*.102,1.08,wall-s*.112,.034,.446,.067,'#cbc7bd','metal')
          box(x+t*.102,1.01,wall-s*.074,.032,.038,.077,iron,'metal')
        }
      }
      for (const y of [top-.033,bar,sill+.034]) box(x,y,wall,w,.066,.146,graphite,'metal')
      if (door) {
        box(x,1.23,wall,.073,2.45,.164,graphite,'metal')
        box(x,2.53,wall,w,.173,.139,iron,'metal')
        box(x,.085,wall,w,.118,.132,iron,'metal')
      }
    }
    opening(techDoor,2.22,.012,3,1.01,true)
    if (s>0) {
      for (const [x,w,sill] of techSouthPanes) opening(x,w,sill,sill+2.66,sill+1.03)
    } else {
      for (const x of [-6.2,-4.65]) opening(...northPane(x),.028,height,1.35)
    }
    fill((from+east)/2,height/2,east-from,height)
  }
  box(-width-.066,height/2,0,.132,height,2*depth,warm)
  box(east+.066,height/2,0,.132,height,2*depth,'#b5c0bd')
  for (const z of [3.69,5.61]) {
    box(east-.022,1.57,z,.021,3.08,1.82,'#a6b7b9','metal')
    box(east-.036,1.57,z,.01,3.08,1.82,glass,'glass')
  }
  for (const z of [2.75,4.64,6.55]) box(east-.006,height/2,z,.06,height,.052,graphite)
  // The north arm ends behind the plotter. No circulation inferred past it.
  box(-3.646,height/2,-4.65,.184,height,3.9,'#c9956a','wood')
  box(.034,height/2,-4.65,7.168,height,3.81,warm)
  for (const x of [-9.97,east-.029]) box(x,.069,0,.062,.138,2*depth,iron)
  box(-3.3,height+.077,0,east+width,.154,depth*2,warm)
  for(let i=0;i<11;i++) box(-9.98+i*1.22,height-.006,0,.018,.018,depth*2,'#d0c8bc')
  for (const z of [-4.82,-1.64,1.62,4.8]) for (const x of [-8.16,-5.72,-2.06,.38,2.82]) {
    if (Math.abs(z)<4 && x>-4) continue
    if (z<0 && x>-4) continue
    box(x,height-.027,z,.575,.051,1.77,'#bbb8ae','metal')
    box(x,height-.061,z,.516,.036,1.69,'#fffaf0','light')
  }
  return panes
}

function core({box,solid,panel}) {
  // The west elevator face aligns with the two upper landings.
  box(-.3,height/2,0,7.4,height,5.4,'#b68c6c','wood')
  solid(-.3,0,7.4,5.4)
  solid(-.115,-4.65,7.25,3.9)
  box(-4.012,.089,0,.045,.178,5.4,iron)
  for (const z of hallLifts) {
    box(-4.029,1.134,z,.066,2.268,1.528,graphite)
    for (const t of both) {
      box(-4.063,1.093,z+t*.35,.027,2.183,.691,'#9fa3a5','metal')
      box(-4.053,1.132,z+t*.731,.145,2.264,.074,'#b4b2ac','metal')
      box(-4.037,1.174,z+t*.856,.062,.366,.116,iron,'metal')
      box(-4.072,1.21,z+t*.856,.014,.045,.043,'#fff3d0','light')
    }
    box(-4.069,2.23,z,.132,.115,1.534,'#b4b2ac','metal')
    box(-4.041,2.438,z,.076,.143,.39,graphite)
    box(-4.086,2.438,z,.019,.083,.02,'#ffbd57','light')
  }
  box(-4.042,1.497,-.052,.086,1.22,1.028,graphite)
  panel(-4.088,1.497,-.052,.978,1.162,painted(320,380,(c,w,h)=>{
    c.fillStyle='#2a3539'
    c.fillRect(0,0,w,h)
    c.fillStyle='#ef874c'
    c.font='bold 23px sans-serif'
    c.fillText('Caltech Library',22,62)
    c.fillStyle='#e4e6df'
    c.font='39px sans-serif'
    c.fillText('TECHHUB',22,110)
    c.fillRect(22,143,270,2)
    c.font='25px sans-serif'
    c.fillText('9    Lookout',22,204)
    c.fillText('1    TechHub',22,281)
  }),-Math.PI/2)
  // Narrow horizontal grooves on the maple printer wall.
  box(-.3,height/2,2.704,7.394,height,.023,'#45372f')
  for (let i=0;i<27;i++) box(-.3,.059+.119*i,2.719,7.394,.11,.02,'#f7d4a8','wood')
  for (const x of [-3.85,-1.25,1.46]) {
    box(x,1.83,2.757,.202,.129,.055,'#e4e0d6')
    for(const s of both) box(x+s*.05,1.83,2.789,.04,.038,.019,iron,'metal')
  }
  box(-3.75,.07,-4.65,.03,.14,3.88,graphite)
}

function divider(k, x, z, w, angle) {
  const {box,solid} = k.fixture(x,z,angle)
  box(0,.109,0,w,.218,.091,warm)
  box(0,.906,0,w,1.377,.027,'#61a1bc','glass')
  box(0,1.599,0,w,.029,.047,iron,'metal')
  for (const s of both) box(s*(w/2-.012),.9,0,.024,1.41,.035,iron,'metal')
  solid(0,0,w,.085,false,1.6)
}

function armchair(k,x,z,yaw,tint,approach) {
  const {box,rounded,solid} = k.fixture(x,z,-yaw)
  rounded(0,.411,0,.62,.133,.545,tint,'upholstery')
  rounded(0,.612,.231,.645,.45,.117,tint,'upholstery',0,.155)
  for (const s of both) {
    rounded(s*.29,.525,0,.062,.26,.493,tint,'upholstery')
    for (const t of both) box(.222*s,.184,t*.172,.042,.383,.045,iron,'metal',0,.096*t)
  }
  solid(0,0,.638,.582,true,.855)
  k.seats.push({x,z,y:1.236,yaw,approach})
}

function lobby(k) {
  const {box,solid,drum} = k
  divider(k,-6.474,5.469,2.161,Math.PI/2)
  divider(k,-5.824,4.395,1.312,0)
  armchair(k,-5.712,5.231,Math.PI,'#63828b',[-6.18,4.68,-4.45,5.55])
  // Break in the divider between the glass waiting nook and north door.
  divider(k,-6.254,-1.285,2.621,Math.PI/2)
  divider(k,-8.107,.023,3.7,0)
  box(-6.641,.172,-1.24,.68,.344,2.23,'#554637','wood')
  for (const z of [-1.983,-1.24,-.497]) {
    box(-6.641,.396,z,.692,.125,.724,'#93a255','upholstery')
    k.seats.push({x:-6.642,z,y:1.225,yaw:-Math.PI/2,approach:[-7.58,-2.75,-7.19,-.18]})
  }
  solid(-6.641,-1.24,.689,2.23,true,.479)
  const nook = [-9.65,-2.85,-8.16,-.18]
  armchair(k,-9.248,-.612,1.397,'#80405c',nook)
  armchair(k,-9.248,-1.729,1.857,'#914668',nook)
  drum(-8.073,.486,-1.166,.527,.049,.527,warm)
  drum(-8.073,.237,-1.166,.065,.457,.065,iron,'metal')
  drum(-8.073,.029,-1.166,.398,.046,.398,iron,'metal')
  solid(-8.073,-1.166,.484,.484,true,.511)
}

function carpet(k) {
  // Keep the ribbing in a mipmapped floor texture.
  return c => {
    c.fillStyle='#585960'
    c.fillRect(-width,-depth,width+east,depth*2)
    c.fillStyle='#777575'
    c.fillRect(-4,2.71,east+4,3.89)
    for (const z of [3.57,5.525]) {
      c.fillStyle='#555254'
      c.fillRect(-4,z,east+4,.168)
    }
    for(let i=0;i<310;i++) {
      c.fillStyle=i%2?'#ffffff15':'#10131416'
      c.fillRect(-width+i*.044,-depth,.021,2*depth)
    }
    for (let i=0;i<17000;i++) {
      c.fillStyle=i%2?'#ffffff1a':'#1c1a1d20'
      c.fillRect(k.random()*(width+east)-width,k.random()*2*depth-depth,.02,.037)
    }
    for(let i=0;i<3;i++) for (let j=0;j<9;j++) {
      c.fillStyle=(i+j)%2?'#cfc1a6':'#d5c9b2'
      c.fillRect(-5.86+i*.617,-2.709+j*.601,.608,.594)
    }
    for(const z of [-6.6,5.7]) {
      c.fillStyle='#302f33'
      c.fillRect(techDoor-1.102,z,2.204,.9)
    }
  }
}

function techHub(k) {
  const panes = perimeter(k)
  core(k)
  techBench(k)
  techLending(k)
  lobby(k)
  return {
    panes,
    customDoor: true,
    extent: [-width,-depth,width+east,2*depth],
    carpet: true,
    paint: carpet(k),
    outside: (x,z) => x < -width+.35 || x > east-.35 || Math.abs(z) > depth-.32,
    spawn: {x:techDoor,z:5.42,yaw:.85,pitch:-.045},
    exitTo({x,z}) {
      if (Math.abs(x-techDoor)>.99 || Math.abs(z)<6.05) return
      return {x:hall.doorX,z:z>0 ? hall.terrace[1] : northLandingZ,
        yaw:z>0 ? Math.PI : 0,pitch:-.06}
    },
  }
}

export const techSpaces = [null,['TechHub · First floor',width,depth,height,techHub,'#57595a']]
