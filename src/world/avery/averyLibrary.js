import { painted } from '../../interiors/roomKit'
import { stacks } from '../../interiors/bookcases'
import { chairShell } from '../../interiors/stackingChair'
import { library, libraryFrame, sideGlass } from './averyThreshold'
import { courtGlass } from '../../interiors/courtGlass'

// Caltech Dining gives about 900 sq ft and four tables for six. Model the
// classroom arrangement, not the catered reception. North is local -X.
// The room proportions, joinery and spacing are estimates. See docs/avery-library.md.
const sides = [-1, 1]
const wood = '#96532d', oak = '#bc7642', dark = '#33241f', iron = '#27242a'
const { w:width, d:depth } = library

function tables(k) {
  const shell = k.profile('Meeting chair','matte',chairShell())
  for (const x of library.tables) for (const z of library.rows) {
    const { box, solid } = k.fixture(x,z,0)
    solid(0,0,2.28,1.03,true,.77)
    box(0,.729,0,2.28,.073,1.03,oak,'wood')
    for (const s of sides) {
      box(0,.641,s*.436,2.08,.105,.042,wood,'wood')
      box(s*1.013,.64,0,.043,.11,.867,wood,'wood')
      for (const end of sides) box(s*1.009,.35,end*.401,.098,.70,.098,wood,'wood')
      for (let i=-1;i<=1;i++) {
        const u=x+i*.736, v=z+s*.807, angle=s>0 ? Math.PI : 0
        const chair=k.fixture(u,v,angle)
        shell(u,0,v,'#353539',angle)
        for(const side of sides) {
          chair.box(side*.18,.23,.165,.023,.48,.023,iron,'metal',0,-.196)
          chair.box(side*.18,.236,-.177,.023,.49,.023,iron,'metal',0,.182)
          chair.box(side*.18,.517,-.192,.024,.21,.046,iron,'metal',0,-.124)
        }
        chair.solid(0,0,.467,.491,true,.87)
        k.seats.push({ x:u, z:v, y:1.222, yaw:Math.PI-angle })
      }
    }
  }
}

// Display cases, not additional book stacks, line the wall facing the
// court. Draw the exhibit as graphic panels without copying photos or text.
function cases(k) {
  function display(x,z,yaw,span,heading) {
    const {box,panel}=k.fixture(x,z,yaw)
    const map=painted(heading ? 1024 : 480,304,(c,w,h)=>{
      c.fillStyle=heading?'#d9c19b':'#bf9957'
      c.fillRect(0,0,w,h)
      if (heading) {
        c.textAlign='center'
        c.fillStyle='#894226'
        c.font='bold 23px Georgia, serif'
        c.fillText(heading,w/2,32)
      }
      const n=heading ? 11 : 5
      for(let i=0;i<n;i++){
        const a=17+i*(w-18)/n
        const y=(heading?54:24)+k.random()*23
        const tint=['#cfb289','#866950','#ac8763','#615146'][i%4]
        c.fillStyle='#f9e9c6'
        c.fillRect(a,y,69,73)
        c.fillStyle=tint
        c.fillRect(a+6,y+5,57,52)
        // Abstract landscape/print blocks stand in for unpublished exhibits.
        c.fillStyle='#f4dcaf85'
        c.fillRect(a+6,y+5,57,i%3===0?33:18)
        for (let j=0;j<4;j++) {
          c.fillStyle=j%2 ? '#373a3288' : '#89654d83'
          const h=13+(i*23+j*7)%21
          c.fillRect(a+9+j*12,y+57-h,12,h)
        }
        c.fillStyle='#5c4e44'
        c.fillRect(a+11,y+64,46,2)
        c.fillStyle=i%3 ? '#ead8ac' : '#f5eee1'
        c.fillRect(a-2,165,i%2?72:79,i%2?98:111)
        c.fillStyle='#887866'
        for(let j=0;j<10;j++) c.fillRect(a+5,179+j*8,36+21*k.random(),1.9)
      }
    })
    box(0,1.739,.046,span,1.408,.102,wood,'wood')
    panel(0,1.739,.11,span-.098,1.29,map).material.color.setScalar(.78)
    box(0,1.739,.14,span-.06,1.324,.025,'#d5e1df','glass')
    for(const side of sides) {
      box(0,1.739+side*.682,.107,span,.061,.217,oak,'wood')
      box(side*(span/2-.025),1.739,.104,.048,1.32,.185,wood,'wood')
      box(side*span*.207,.975,.08,.06,.119,.158,dark)
    }
    for(let i=1;i<(heading?4:2);i++)
      box(span*(i/(heading?4:2)-.5),1.739,.163,.016,1.318,.016,'#967753','metal')
  }
  for(const x of library.cases) display(x,-depth,0,3.08)
  display(width,0,-Math.PI/2,5.944,'R. Stanton Avery')
}

// A small, deliberately non-identifying silhouette in lieu of a scan.
function mantelArt(c,w,h) {
  const wash=c.createLinearGradient(0,0,w,h)
  wash.addColorStop(0,'#252835')
  wash.addColorStop(.63,'#92603d')
  wash.addColorStop(1,'#301d24')
  c.fillStyle=wash
  c.fillRect(0,0,w,h)
  function shape(x,y,a,b,tint) {
    c.fillStyle=tint
    c.beginPath()
    c.ellipse(x,y,a,b,-.12,0,2*Math.PI)
    c.fill()
  }
  shape(102,229,86,85,'#242333')
  shape(96,162,25,28,'#eddac0')
  shape(102,187,9,31,'#613b33')
  shape(94,89,42,60,'#d0bda3')
  shape(99,99,38,53,'#946145')
  shape(116,95,23,39,'#d6a572')
  shape(86,130,27,21,'#644032')
  shape(88,64,36,21,'#dfbf8c')
  for(let i=2;i<w;i+=3) {
    c.fillStyle=i%2 ? '#532e2022' : '#edcb910e'
    c.fillRect(i,0,1,h)
  }
}

function ends(k) {
  const {box,w,d}=k
  for (const s of sides) {
    box(s*(w-.036),.461,0,.076,.924,2*d,wood,'wood')
    box(s*(w-.07),.937,0,.156,.067,2*d,oak,'wood')
  }
  box(0,.45,-d+.045,2*w,.907,.083,wood,'wood')
  box(0,.938,-d+.071,2*w,.066,.15,oak,'wood')
  // Return the low panelling beneath each sill, leaving the entry clear.
  for (const s of sides) {
    box(s*(w+1)/2,.232,d-.045,w-1,.464,.083,wood,'wood')
    box(s*(w+1)/2,.46,d-.069,w-1,.049,.14,oak,'wood')
  }
  const ends = stacks(k,7,true,['#653c27','#483027','#433538','#34343b','#293436','#976340'],{wood})
  for(const side of sides) ends(-w+.244,side*2.216,Math.PI/2,2)
  const hearth=k.fixture(-w,0,Math.PI/2)
  hearth.solid(0,.255,2.36,.515)
  hearth.box(0,1.47,.184,2.371,2.94,.38,'#e3c9a6')
  hearth.box(0,.473,.402,1.58,.857,.083,dark)
  hearth.box(0,.415,.449,1.433,.741,.042,'#241d20')
  hearth.box(0,1.067,.278,2.12,.107,.62,wood,'wood')
  hearth.box(0,.056,.29,2.105,.112,.68,'#cfa372')
  hearth.box(0,1.993,.405,1.17,1.434,.117,dark,'wood')
  hearth.box(0,1.993,.47,1.042,1.33,.024,'#d4b783')
  hearth.box(0,1.993,.49,.987,1.27,.022,'#363846')
  hearth.panel(0,1.993,.505,.956,1.24,painted(192,248,mantelArt)).material.color.setScalar(.76)
  // The public listing describes a retracted projection screen to the north.
  box(-w+.755,k.h-.442,0,.35,.881,d*2,'#e2d7bf')
  box(-w+.548,k.h-.836,0,.216,.055,4.11,'#a19581')
}

function lights(k) {
  const {h,box,drum,oval}=k
  for (let i=-4;i<=4;i+=2) for (const side of sides)
    drum(i,h-.025,side*2.9,.146,.061,.146,'#fff6da','light')
  for (const x of library.bowls) {
    const y=h-.761
    drum(x,h-.054,0,.151,.103,.151,iron,'metal')
    for(const a of [0,2*Math.PI/3,4*Math.PI/3])
      box(x+.171*Math.sin(a),h-.396,.171*Math.cos(a),.012,.803,.012,iron,'metal',a,-.45)
    drum(x,y,0,.837,.058,.837,iron,'metal')
    oval(x,y-.024,0,.761,.357,.761,'#ffedc5','light')
  }
}

function daylight(k) {
  const {w,d,box}=k
  const bright=painted(32,128,(c,W,H)=>{
    const wash=c.createLinearGradient(0,0,0,H)
    wash.addColorStop(0,'#94a9b3')
    wash.addColorStop(1,'#fff5d6')
    c.fillStyle=wash
    c.fillRect(0,0,W,H)
  })
  for (const x of library.cases) {
    box(x,2.973,-d+.01,.34,.86,.047,dark)
    k.dayPanes.push(k.panel(x,2.973,-d+.036,.269,.782,bright))
  }
  const glass=courtGlass('avery',0,25.6)
  const west=k.fixture(0,d,Math.PI)
  const court=[]
  libraryFrame((x,y,a,b,r,t,color)=>west.box(x,y,r,a,b,t,color,'metal'))
  for (const s of sides) {
    court.push(glass(west,1.306,.86,2.21,{x:s*.46,inset:.068}))
    const x=s*sideGlass.offset
    west.box(x,1.673,.045,2.25,2.384,.121,dark)
    west.box(x,1.66,.081,.061,2.27,.108,wood)
    west.box(x,1.31,.081,2.14,.041,.108,wood)
    court.push(glass(west,sideGlass.middle,sideGlass.width,sideGlass.height,{x,inset:.114}))
    box(x,.494,d-.109,2.38,.075,.247,oak,'wood')
  }
  k.dayPanes.push(...court)
  // The arcade sees the blue night sky. Leave the clerestories on the
  // default warm setting and adjust just the four court panes.
  return day => {
    for(const p of court) p.material.color.setRGB(.033+.967*day,.05+.95*day,.098+.902*day)
  }
}

// The table aisles are parallel to the carpet modules. Vary the grain
// direction on adjacent squares, all on a single floor texture.
function carpet(c) {
  c.fillStyle='#948e83'
  c.fillRect(-width,-depth,2*width,2*depth)
  for(let i=-10;i<10;i++) for(let j=-7;j<7;j++) {
    c.save()
    c.translate(i*.61+.305,j*.61+.305)
    if ((i+j)%2) c.rotate(Math.PI/2)
    c.fillStyle='#433c3224'
    for(let line=-.298;line<.305;line+=.031) c.fillRect(-.305,line,.61,.013)
    c.fillStyle='#645a462e'
    c.fillRect(-.305,-.305,.028,.61)
    c.restore()
  }
}

function study(k) {
  tables(k)
  ends(k)
  cases(k)
  lights(k)
  const light=daylight(k)
  return {customDoor:true,carpet:true,paint:carpet,light,spawn:{x:0,z:2.79,pitch:-.069}}
}

export const averySpaces=[null,['Avery House Library',width,depth,library.h,study,'#938877']]
