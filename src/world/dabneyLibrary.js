import { painted } from '../roomKit'
import { chandelier, clerestory } from '../roomFurniture'
import { stacks } from './bookcases'
import { libraryDesk, loungeGroup, referenceCases, studyTable } from './dabneyFittings'

// Caltech Library plans 67021769 and 67021785 (March 2022), north up.
// Preserve the relative positions of public spaces. Widths, ceiling
// heights and individual fittings are estimates. No staff rooms are open.
const sides = [-1, 1]
const iron = '#292831', frame = '#41201c', wood = '#583225'

function tag(k,text,x,y,z,width,yaw=0) {
  const ink=painted(384,64,(c,w,h)=>{
    c.fillStyle='#3f3024'
    c.fillRect(0,0,w,h)
    c.fillStyle='#f7e8be'
    c.textAlign='center'
    c.font='bold 34px Georgia,serif'
    c.fillText(text,w/2,45,w-20)
  })
  k.panel(x,y,z,width,width/6,ink,yaw)
}

// Ironwork around the south entry, seen in Caltech Filming, Library 3.
// The inner door marks the end of the model at the landing.
function entrance(k) {
  const {box,d}=k
  const grille=painted(520,1010,c=>{
    // Project the scrolls round the bend in a single cutout. Keep the
    // negative spaces transparent to show the plaster of the reveal.
    c.strokeStyle='#231f1c'
    c.fillStyle='#28221d'
    function bar(x,y,u,v,weight) {
      c.lineWidth=weight
      c.beginPath()
      c.moveTo(x,y)
      c.lineTo(u,v)
      c.stroke()
    }
    function diamond(x,y,angle) {
      c.save()
      c.translate(x,y)
      c.rotate(angle)
      for(const s of sides) {
        for(const t of sides) {
          bar(0,s*42,t*37,0,4)
          c.lineWidth=3
          c.beginPath()
          c.ellipse(12*s,13*t,9,20,-s*t*.71,0,Math.PI*2)
          c.stroke()
        }
      }
      c.fillRect(-4,-4,8,8)
      c.restore()
    }
    for(const s of sides) for(let j=0;j<9;j++) diamond(260+s*215,295+j*84,0)
    for(let j=0;j<8;j++) {
      const a=Math.PI*(j+.5)/8
      diamond(260+215*Math.cos(a),253-215*Math.sin(a),-a)
    }
    for(const r of [174,252]) {
      c.beginPath()
      c.lineWidth=10
      c.moveTo(260-r,1010)
      c.arc(260,253,r,Math.PI,2*Math.PI)
      c.lineTo(260+r,1010)
      c.stroke()
    }
    c.fillStyle='#aaa699'
    c.beginPath()
    c.arc(260,253,168,Math.PI,2*Math.PI)
    c.lineTo(428,426)
    c.lineTo(92,426)
    c.fill()
    for(const s of sides) {
      bar(260+s*131,136,260+s*168,65,12)
      bar(260+s*79,99,260+s*79,424,6)
    }
    bar(260,82,260,426,7)
    bar(109,183,411,183,6)
    bar(7,253,513,253,9)
  })
  k.panel(0,2.02,d-.054,2.08,4.04,grille,Math.PI)
  box(0,2.372,d-.087,1.516,.061,.1,iron)
  for(const s of sides) {
    box(s*.754,1.202,d-.087,.059,2.404,.112,iron)
    box(s*.362,1.171,d-.097,.707,2.33,.076,'#675444','wood')
    box(s*.362,1.401,d-.145,.584,1.697,.042,'#647379')
    box(s*.107,.961,d-.186,.049,.355,.064,'#ae8743','metal')
    box(s*1.59,2.02,d-.1,.064,.43,.153,iron)
    box(s*1.59,2.028,d-.21,.128,.31,.13,'#fff1c7','light')
    // The paired exterior doors and high transom face the northern stair.
    box(s*.482,1.237,-d+.064,.964,2.474,.128,frame,'wood')
    box(s*.482,1.525,-d+.143,.769,1.474,.049,'#576769')
    box(s*.116,1.062,-d+.218,.049,.339,.11,'#bc9a63','metal')
    for(const u of [-1,1]) box(s*.482+u*.136,1.525,-d+.174,.021,1.491,.036,iron)
    for(let i=-1;i<=1;i++) box(s*.482,1.525+.37*i,-d+.178,.779,.032,.044,iron)
  }
  const skylight=k.panel(0,3.2,-d+.035,1.96,1.32,painted(96,144,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#ceebfa')
    g.addColorStop(1,'#fdf5db')
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  }))
  k.dayPanes.push(skylight)
  for(let i=-3;i<=3;i++) box(i*.322,3.2,-d+.08,.033,1.344,.05,iron)
  for(let i=-2;i<=2;i++) box(0,3.2+i*.331,-d+.086,1.979,.032,.049,iron)
  for(const h of [2.492,3.918]) box(0,h,-d+.1,2.2,.096,.19,wood,'wood')
}

function periodicals(k,x) {
  const z=-3.823
  k.solid(x,z,1.806,.612,true,0,1.164)
  k.box(x,.55,z,1.789,1.1,.557,frame,'wood')
  k.box(x,1.116,z,1.832,.058,.629,wood,'wood')
  for (const y of [.19,.5,.81]) {
    k.box(x,y,z+.282,1.8,.04,.074,wood)
    for (let j=-3;j<=3;j++)
      k.box(x+.236*j,y+.136,z+.289,.211,.242,.018,
        ['#9d4c2a','#b38558','#424955','#dfd4b1'][(j+4+Math.round(y*3))%4])
  }
  // Tilted folios rest on the flat rim, open toward the room.
  for(const s of sides) k.box(x+s*.161,1.228,z,.32,.045,.421,'#e5d2b2','matte',.14,.22,s*.131)
}

function reading(k) {
  const {w,d,h,box}=k
  const cabinet=referenceCases(k)
  for(const s of sides) {
    cabinet(s*3.895,-d+.236,0,5)
    for(const t of sides) cabinet(s*(w-.237),t*2.593,-s*Math.PI/2,3)
    const pane=clerestory(k,s,0,2.165,.73,4.08)
    k.dayPanes.push(pane)
    box(s*(w-.102),3.614,0,.032,.955,2.18,'#efecd8')
    box(s*(w-.141),2.347,0,.102,3.455,.09,wood,'wood')
    loungeGroup(k,s*4.12)
    libraryDesk(k,s*4.14,-2.63)
    periodicals(k,s*1.83)
    chandelier(k,s*2.78,0,h,3.164,.483)
    box(s*3.64,h-.12,0,.24,.24,2*d,'#e1d9ca')
    box(s*(w-.073),h-.173,0,.15,.077,2*d,'#dbd2c2')
    box(0,h-.173,s*(d-.068),w*2,.077,.144,'#dbd2c2')
  }
  libraryDesk(k,-4.663,2.664)
  libraryDesk(k,-2.064,2.664)
  libraryDesk(k,2.871,2.664,true)
  // The current Library guide explicitly lists no public printer. Keep
  // that corner clear and the staff side closed.
  cabinet(5.196,d-.251,Math.PI,2)
  box(2.71,1.195,d-.03,1.32,2.39,.059,wood,'wood')
  for(const s of sides) box(2.71+s*.256,1.594,d-.07,.419,1.199,.035,'#bfc6c4')
  entrance(k)
  box(-1.67,.541,d-.183,.845,1.082,.365,wood,'wood')
  box(-1.67,.871,d-.369,.62,.095,.025,'#261e18')
  k.solid(-1.67,d-.183,.845,.365,true,0,1.082)
  tag(k,'Book Return',-1.67,1.322,d-.03,1,Math.PI)
  tag(k,'Current Periodicals',1.83,1.039,-3.49,1.165)
  stairDoor(k,-5.88,d,'Basement')
  return {
    spawn:{x:0,z:d-1.215},
    northSpawn:{x:0,z:1.215-d,yaw:Math.PI},
    stair:{x:-5.88,z:3.72,to:2,title:'Basement stacks'},
    leaveAt:({x,z})=>Math.abs(x)<.822 && Math.abs(z)>d-.613,
    exitZone:[0,d-.613,.822],
    customDoor:true,
    floor:{resolution:[1024,768]},
    paint(c) {
      for(let i=-18;i<=18;i++) for(let j=-12;j<=12;j++) {
        const x=i*.38,z=j*.38
        c.fillStyle='#563324'
        c.fillRect(x-.05,z-.05,.1,.1)
        c.fillStyle='#502e1b22'
        c.fillRect(x,z,.014,.38)
        c.fillRect(x,z,.38,.014)
      }
    },
  }
}

function stairDoor(k,x,z,label) {
  const {box}=k.fixture(x,z,0)
  box(0,1.105,-.056,1.132,2.21,.114,frame,'wood')
  box(0,1.564,-.135,.918,.991,.056,'#495451')
  box(-.413,.944,-.15,.061,.153,.086,'#ae8d5d','metal')
  tag(k,label,x,2.349,z-.024,1.04,Math.PI)
}

// The basement plan shows nineteen close-packed ranges, with the western
// seven one bay longer than the eastern seven. Show only the faces exposed
// to an aisle. The separation of the banks is estimated for circulation.
function lower(k) {
  const {box,solid,d,w,h}=k
  const shelves=stacks(k,5,false,['#762e27','#43616a','#203a45','#804d2c','#584a2f','#373329'])
  function bank(x,count,length) {
    const z=-6.2+length/2, width=.53*count
    solid(x,z,width,length,true,0,2.04)
    box(x,1,z,width-.087,2,length-.014,'#756e61')
    for(const s of sides) shelves(x+s*(width/2-.196),z,s*Math.PI/2,length)
    for(let j=0;j<count;j++) {
      const u=x+(j-(count-1)/2)*.53
      box(u,1,z+length/2,.506,2.03,.066,'#c5bfae','metal')
      box(u,1.654,z+length/2+.037,.277,.166,.022,'#eadbb9')
      box(u,1.649,z+length/2+.053,.163,.023,.019,iron)
      box(u,.096,z+length/2+.025,.52,.136,.062,'#535048')
    }
  }
  for(const side of sides) {
    bank(side*5.552,4,side<0?6:5)
    bank(side*2.485,4,side<0?6:5)
  }
  bank(0,3,5)
  // From here the connected public floor extends only as far as the
  // stair and the AV study area. The adjoining offices have no entrances.
  function wall(x,z,width,depth) {
    box(x,h/2,z,width,h,depth,'#e4e0d4')
    solid(x,z,width,depth,false)
  }
  for(const s of sides) {
    wall(s*3.8,1.297,6,.162)
    wall(s*3.91,2.935,3,.167)
  }
  wall(-3.546,3.69,6.51,.173)
  wall(-.367,5.165,.16,3.16)
  wall(.747,3.965,2.24,.175)
  wall(1.808,5.354,.162,2.892)
  wall(1.836,3.063,.172,.456)
  wall(-2.476,3.29,.154,.657)
  solid(-3.91,3.294,3,.69,false)
  box(3.119,.546,.847,3.986,1.092,.727,'#776a54','metal')
  solid(3.119,.847,3.986,.727,true,0,1.092)
  for(let i=0;i<7;i++) for(let j=0;j<4;j++)
    box(1.463+i*.551,.19+j*.247,.466,.528,.225,.048,'#beb7a8','metal')
  tag(k,'Microfiche',3.12,1.382,1.205,1.397,Math.PI)
  tag(k,'A  –  K',0,1.261,-1.161,1.214)
  tag(k,'AV Materials',4.555,2.222,2.844,1.522,Math.PI)
  stairDoor(k,-5.71,3.607,'Reading Room')
  shelves(4.52,3.221,0,3)
  shelves(4.52,d-.247,Math.PI,3)
  shelves(w-.25,4.846,-Math.PI/2,3)
  studyTable(k,4.223,4.913)
  for(const z of [-4.822,-1.949,2.165,4.886]) {
    for(const x of z>4?[4.2]:[-4.66,0,4.66]) {
      box(x,h-.048,z,2.205,.09,.355,'#aaa99c')
      box(x,h-.105,z,2.118,.034,.292,'#fff9e8','light')
    }
  }
  return {
    customDoor:true, windowless:true,
    spawn:{x:-5.741,z:2.176,yaw:1.5},
    stair:{x:-5.741,z:2.176,to:1,title:'Reading room',isExit:true},
    leaveAt:({x,z})=>Math.abs(x+5.71)<.69 && z>2.989,
    exitZone:[-5.71,2.989,.69],
    outside:(x,z)=>Math.abs(x)>w-.35 || Math.abs(z)>d-.32 ||
      (z>3.64 && x<0) || (z>3.965 && x<1.81),
  }
}

export const dabneySpaces = {
  1:['Dabney Library · Reading room',6.8,4.65,4.56,reading,'#ddbd8d'],
  2:['Dabney Library · Basement stacks',6.8,6.8,2.838,lower,'#b5ac98'],
}
