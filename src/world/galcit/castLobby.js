import { painted } from '../../interiors/roomKit'
import { doorExit } from '../../interiors/roomBoundary'
import { castCourt } from './castCourt'
import { courtGlass } from '../../interiors/courtGlass'

// CO Architects' enclosure, case and millwork. Sections and positions
// are scaled from doors and stools, not an as-built floor plan.
const width=4.85, depth=5.78, height=3.16
const ivory='#ebeae3', metal='#959896', charcoal='#39383a', both=[-1,1]

function eastFront({box,panel}) {
  const x=width
  box(x,2.96,0,.116,.4,depth*2,ivory)
  // Closed viewing doors and clear fixed lights. No second pane or
  // decorative wall between the visitor and the fan carriage.
  const posts=[-5.74,-4.69,-3.09,-1.49,-.31]
  for(const z of posts) box(x,1.38,z,.104,2.76,.066,metal,'metal')
  for(let i=0;i<4;i++) {
    const z=(posts[i]+posts[i+1])/2, w=posts[i+1]-posts[i]-.066
    box(x,1.392,z,.026,2.602,w,'#9dbbc0','glass')
    box(x,2.725,z,.099,.07,w,metal,'metal')
    box(x,.063,z,.099,.126,w,metal,'metal')
  }
  for(const s of both) {
    const z=-3.09+s*.099
    box(x-.14,1.16,z,.036,.693,.034,metal,'metal')
    for(const y of [.856,1.458]) box(x-.081,y,z,.146,.026,.026,metal,'metal')
  }
  box(x,1.38,-.071,.154,2.76,.425,ivory)
  box(x,1.38,1.16,.024,2.76,2.04,'#acc6c8','glass')
  const strip=painted(1024,384,c=>{
    c.textAlign='center'
    c.fillStyle='#fbfbf2'
    c.font='bold 292px sans-serif'
    c.fillText('CAST',512,271,933)
    c.font='bold 31px sans-serif'
    c.fillText('CENTER FOR AUTONOMOUS SYSTEMS AND TECHNOLOGIES',512,328,958)
  })
  const brand=panel(x-.027,1.293,1.861,3.173,1.191,strip,-Math.PI/2)
  brand.name='CAST lettering'
  brand.renderOrder=1
  Object.assign(brand.material,{alphaTest:.04,transparent:true,depthWrite:false,opacity:.57})
  // A second view into the workshop, recognizable by its yellow wall.
  for(const z of [3.61,4.64,5.726])
    box(x,1.38,z,.114,2.76,.097,metal,'metal')
  box(x,1.38,2.18,.042,2.76,.017,metal,'metal')
  for(const [z,w] of [[2.874,1.388],[4.125,.933],[5.183,.989]]) {
    box(x,1.398,z,.031,2.56,w,'#8bb3b8','glass')
    box(x,2.716,z,.101,.088,w,metal,'metal')
    box(x,.065,z,.101,.13,w,metal,'metal')
  }
  for(const z of [4.562,4.718]) box(x-.078,1.06,z,.157,.24,.053,charcoal,'metal')
}

function ceiling({box,drum}) {
  box(0,height+.043,0,2*width,.086,depth*2,'#211e1a')
  // A field of bent vertical fins meets the white light box above
  // the freestanding glass exhibit. The reveal stays open underneath.
  for(let i=0;i<42;i++) {
    const z=-5.66+i*.276
    const lip=.176+.051*Math.sin(i*.31)
    const x=.19+.08*Math.sin(i*.24)
    const bend=.73*Math.sin(i*.209+.61)
    const edge=Math.hypot(width-x,bend)
    const angle=-Math.atan2(bend,width-x)
    box((x+width)/2,height-lip/2,z+bend/2,edge,lip,.036,'#4c453e','wood',angle)
    box((x+width)/2,height-lip,z+bend/2,edge,.009,.042,'#92877a','metal',angle)
    if(z>1.17 && z<2.98) {
      box((-width-2.88)/2,height-.093,z,width-2.88,.186,.04,'#594b3f','wood')
      box((x-.86)/2,height-lip/2,z,x+.86,lip,.036,'#615141','wood')
    } else {
      const d=.61*Math.sin(i*.21)
      const line=(a,b,from,to)=>{
        const len=Math.hypot(b-a,to-from)
        box((a+b)/2,height-.095,z+(from+to)/2,len,.19,.037,'#504840','wood',
          -Math.atan2(to-from,b-a))
      }
      line(x,-1.97,0,d)
      line(-1.97,-width,d,-d*.78)
    }
  }
  for (let i=0;i<5;i++) for (const x of [-3.57,.118,3.305]) {
    const z=-4.71+i*2.208
    drum(x,3.027,z,.162,.242,.162,'#413d38','metal')
    drum(x,2.903,z,.115,.014,.115,'#fff0d3','light')
  }
  box(-1.87,3.022,2.074,2.03,.27,1.83,'#fffae9')
  for(const x of [-2.48,-1.27]) for(const z of [1.55,2.61])
    drum(x,2.884,z,.09,.017,.09,'#fff9da','light')
}

function donorWall({panel,box}) {
  // The white relief flows around the CAST wordmark at the north door.
  const sign = painted(1024,320,c=>{
    for (let i=0;i<8;i++) {
      const y=78+i*23, side=i<4 ? -1:1
      const start=[94,63,46,14,18,48,69,83][i]
      for(const [offset,color] of [[6,'#96938b'],[0,'#d2d1c9']]) {
        c.strokeStyle=color
        c.lineWidth=17
        c.beginPath()
        c.moveTo(start,y+offset)
        c.lineTo(487,y+offset)
        c.bezierCurveTo(612,y+offset,627,y+side*62+offset,750,y+side*62+offset)
        c.bezierCurveTo(844,y+side*62+offset,874,y+side*48+offset,991-start*.28,y+side*48+offset)
        c.stroke()
      }
      // Engraving and seams, with no invented donor names.
      c.fillStyle='#99958d'
      for(let j=start+139;j<503;j+=139) c.fillRect(j,y-8,2,17)
      for(let j=0;j<16-i%4;j++)
        c.fillRect(start+7+j*5,y-4,2+j%3,5+j%4)
    }
    c.font='bold 87px serif'
    c.fillStyle='#999891'
    c.fillText('CAST',690,194)
    c.fillStyle='#f9f6ec'
    c.fillText('CAST',687,189)
  })
  panel(2.52,1.62,-depth+.025,4.19,1.31,sign)
  box(2.4,2.937,-depth+.115,4.72,.026,.202,'#fff2d3','light')
  box(2.4,2.948,-depth+.24,4.72,.134,.051,ivory)
  box(-.26,1.19,-depth+.021,1.126,2.38,.043,'#4c4b48')
  box(-.26,1.16,-depth+.058,.991,2.32,.046,'#333331')
  box(.107,1.06,-depth+.1,.152,.033,.065,metal,'metal')
  box(0,.049,-depth+.018,2*width,.096,.036,metal,'metal')
}

// High west glazing, a stair down from the exhibit landing and the
// glazed meeting bay. Do not fabricate rooms below the visible flight.
function westWall({box,drum,solid,contact,fixture,dayPanes}) {
  const x=-width
  const canopy=courtGlass('lawn',1.54,8.35)
  box(x-2.61,.72,4.167,.135,4.815,2.34,ivory)
  dayPanes.push(canopy(fixture(x-2.501,4.167,Math.PI/2),.458,1.69,4.354))
  for(const z of [3.35,4.167,4.984]) box(x-2.465,.458,z,.059,4.37,.052,charcoal,'metal')
  for(let i=0;i<7;i++) box(x-2.465,-1.706+.72*i,4.167,.067,.043,1.686,charcoal,'metal')
  for (const s of both) {
    const z=4.167+s*1.122
    box(x-1.35,.728,z,2.7,4.853,.121,ivory)
    // Handrails slope down the flight away from the threshold.
    box(x-1.23,.283,z-s*.114,2.912,.052,.055,charcoal,'metal',0,0,.512)
    for(let j=0;j<5;j++)
      box(x-.185-j*.561,.378-j*.312,z-s*.114,.035,1.071,.035,charcoal,'metal')
    box(x+.325,.982,z-s*.114,.742,.05,.05,charcoal,'metal')
    box(x+.677,.491,z-s*.114,.039,.982,.04,charcoal,'metal')
    box(x-.048,.413,z-s*.114,.041,1.106,.04,charcoal,'metal')
    solid(x+.323,z-s*.114,.753,.047,false,0,1.009)
  }
  for(let i=0;i<9;i++)
    box(x-.14-.28*i,-.215-i*.157,4.167,.281,.187,2.12,'#bbb8b3')
  box(x-.017,2.92,4.167,.14,.48,2.179,ivory)
  box(x-1.35,3.1,4.167,2.7,.14,2.343,'#aca59a')
  box(x,1.58,5.553,.16,3.16,.472,ivory)
  box(x,1.58,-1.379,.142,3.16,8.821,ivory)
  for (const z of [-3.85,-1.55,.75]) {
    box(x+.077,1.841,z,.063,2.15,1.653,metal,'metal')
    dayPanes.push(canopy(fixture(x+.126,z,Math.PI/2),1.84,1.54,2.016))
    for(const y of [1.26,1.77,2.278])
      box(x+.171,y,z,.064,.034,1.54,metal,'metal')
    for(const s of both) box(x+.168,1.84,z+s*.255,.064,2.016,.034,metal,'metal')
    box(x+.191,.753,z,.292,.085,1.786,'#a7a5a1')
  }
  // Glass office, opaque cabinet wall and a narrow communal table.
  box(-2.894,1.423,1.162,3.91,2.84,.024,'#93b2b6','glass')
  box(-.92,1.43,-2.308,.025,2.86,6.94,'#abc5c8','glass')
  for (const z of [-5.75,-3.37,-1.04,1.15]) box(-.929,1.44,z,.035,2.88,.029,metal,'metal')
  for (const z of [-.392,-.299]) {
    box(-.862,1.182,z,.03,.571,.023,metal,'metal')
    for(const y of [.905,1.45]) box(-.905,y,z,.096,.023,.023,metal,'metal')
  }
  for (const y of [.026,2.867]) {
    box(-.92,y,-2.308,.041,.052,6.94,metal,'metal')
    box(-2.89,y,1.157,3.94,.052,.054,metal,'metal')
  }
  for (let i=0;i<4;i++) {
    const u=-4.18+i*.731
    box(u,.438,-5.453,.725,.876,.61,'#c9c5bd')
    box(u,1.913,-5.518,.725,.84,.492,'#c6c4bd')
    box(u,1.481,-5.467,.725,.031,.343,'#fff8da','light')
  }
  box(-3.09,.88,-5.42,2.969,.082,.713,ivory)
  box(-2.981,.732,-1.754,1.28,.054,4.12,'#dad6c6')
  for (const s of both) {
    box(-2.98,.354,-1.754+s*1.58,1.063,.71,.118,ivory)
    for (let j=0;j<4;j++) {
      const u=-2.98+s*.914, z=.026-1.126*j
      box(u,.457,z,.42,.067,.458,charcoal)
      box(u+s*.194,.626,z,.033,.34,.46,charcoal)
      drum(u,.222,z,.054,.45,.054,metal,'metal')
      box(u,.022,z,.336,.044,.333,metal,'metal')
      contact(u,z,.41,.51,.29)
    }
  }
  solid(-2.88,-2.314,3.95,7.02,false)
}

// Seen beyond the case in CO's reverse view. The lift stays closed,
// as its stops and the spaces beyond them are not documented.
function lift({box}) {
  const x=-3.18
  box(x,1.195,depth-.027,2.146,2.39,.063,'#cdcbc6','metal')
  box(x,1.136,depth-.068,1.398,2.272,.031,'#5c5e5f','metal')
  for(const s of both) {
    box(x+s*.339,1.13,depth-.09,.658,2.26,.022,s<0?'#a2a6a3':'#bfc0ba','metal')
    box(x+s*.726,1.156,depth-.092,.079,2.312,.094,'#b0b4b0','metal')
  }
  box(x,2.306,depth-.093,1.431,.066,.093,'#b0b4b0','metal')
  box(x+.892,1.232,depth-.073,.122,.588,.044,'#a6acae','metal')
  box(x+.892,1.393,depth-.099,.089,.073,.011,'#382926')
  for(const h of [1.062,1.16]) box(x+.892,h,depth-.099,.037,.037,.014,charcoal,'metal')
}

function exhibit({box,drum,oval,solid,contact}) {
  const x=-1.87,z=2.077
  box(x,.007,z,2.02,.014,1.84,metal,'metal')
  box(x,.017,z,1.987,.009,1.805,'#767670')
  box(x,1.453,2.972,2,2.87,.019,'#9eb4bb','glass')
  for (const s of both) {
    box(x+s*.995,1.453,z,.019,2.87,1.79,'#afbdb7','glass')
    box(x+s*.995,1.453,2.976,.017,2.87,.017,metal,'metal')
  }
  drum(x,.043,z,.497,.051,.497,ivory)
  drum(x,.419,z,.052,.743,.052,ivory)
  drum(x,.791,z,.87,.052,.87,ivory)
  // Static display model. The exhibit changes between published views.
  oval(x,.969,z,.34,.175,.273,'#474744')
  oval(x,1.017,z,.297,.09,.25,'#a64f35')
  for (const s of both) for (const t of both) {
    const u=x+s*.264,v=z+t*.218
    box(x+s*.132,.988,z+t*.109,.365,.031,.039,charcoal,'metal',-s*t*.689)
    drum(u,1.006,v,.071,.095,.071,'#20201f','metal')
    box(u,1.067,v,.248,.012,.033,'#333230','metal',t*.31+s*1.08)
    box(x+s*.128,.865,z+t*.096,.028,.117,.022,charcoal,'metal',0,0,s*.16)
  }
  contact(x,z,2.02,1.84,.45)
  solid(x,z,2.02,1.84,false)
}

function lounge({box,rounded,solid,seats}) {
  for(const [x,z,yaw] of [[2.269,-4.07,.06],[2.52,.715,-.13]]) {
    box(x,.625,z,.496,.032,.488,'#d2c9ae','metal',yaw)
    box(x,.32,z,.039,.602,.064,metal,'metal',yaw)
    box(x,.018,z,.416,.036,.339,metal,'metal',yaw)
    solid(x,z,.43,.43,true,yaw,.65)
    for(const s of both) {
      const u=x+s*.834,v=z+s*.12
      rounded(u,.242,v,.56,.438,.541,'#cea338','upholstery',yaw)
      box(u,.027,v,.501,.054,.488,'#302c29','matte',yaw)
      solid(u,v,.547,.525,true,yaw,.47)
      seats.push({x:u,z:v,y:1.225,yaw:s>0?-1.37:1.33})
    }
  }
}

function lobby(k) {
  eastFront(k)
  ceiling(k)
  donorWall(k)
  westWall(k)
  lift(k)
  exhibit(k)
  lounge(k)
  castCourt(k)
  return {
    customDoor:true,
    spawn:{x:-3.49,z:4.245,yaw:1.083,pitch:-.055},
    ...doorExit(-4.276,4.167,.946,'west'),
  }
}

export const castSpaces=[null,['CAST · Aerodrome lobby',width,depth,height,lobby,'#393938']]
