import { painted } from '../../interiors/roomKit'

// The renovation notes put lending on the west side. Reproduce the
// worktop and stacks from the tour, not the artwork on individual boxes.
const dark = '#24262a', maple = '#d9b184', white = '#efebe2'
const both = [-1, 1]

export function techLending(k) {
  const desk = k.fixture(-9.46,1.31,Math.PI/2)
  const top = .836
  desk.solid(0,0,2.25,.88,true,1.27)
  desk.box(0,top-.044,0,2.25,.088,.873,'#916a49','wood')
  desk.box(0,.374,-.151,2.136,.748,.49,maple,'wood')
  for (const s of both) {
    desk.box(s*1.033,.377,0,.075,.754,.814,maple,'wood')
    const x = .438*s
    desk.box(x,top+.0285,-.051,.291,.057,.199,dark)
    desk.box(x,.978,-.099,.071,.196,.057,dark)
    desk.box(x,1.108,-.074,.519,.31,.061,dark)
    desk.box(x,1.108,-.039,.497,.28,.019,'#364146')
    desk.box(x,top+.0195,.14,.423,.039,.125,dark)
    for (let j=0;j<4;j++) desk.box(x,top+.041,.1+j*.026,.392,.004,.018,'#535152')
  }
  desk.box(-.34,top+.0095,.299,.342,.019,.172,'#bbc2cd','metal')
  desk.box(-.34,.857,.299,.281,.007,.118,'#d5dadc','metal')
  desk.box(.043,.866,.251,.074,.068,.162,'#393c48','matte',.283)
  const wall = k.fixture(-9.973,2.616,Math.PI/2)
  for(let i=0;i<20;i++)
    wall.box(0,.055+i*.111,0,4.89,.102,.045,maple,'wood')
  const rack = k.fixture(-9.61,3.159,Math.PI/2)
  rack.solid(0,0,1.155,.57,true,1.86)
  for(const s of both) rack.box(s*.561,.923,0,.041,1.846,.527,white)
  const ink = ['#c99739','#952a30','#42486e','#f5ead8','#574568','#9e592f','#376259']
  for(let i=0;i<4;i++) rack.box(0,.164+i*.553,0,1.132,.05,.541,white)
  for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
    let y=.189+i*.553
    for(let h=0;h<6-(j+i)%3;h++) {
      const index = (h*5+j*2+i)%ink.length
      const x = (j-1)*.345, thick = .065+.008*(index%3), w=.31-.015*(index%4)
      rack.box(x,y+thick/2,.021,w,thick,.341,ink[index])
      rack.box(x-.012,y+thick/2,.193,w*.56,.012,.005,index===3?dark:white)
      rack.box(x+w*.401,y+thick/2,.193,.024,.021,.005,index===3?dark:white)
      y+=thick
    }
  }
  // The lobby also hosts a digital Archives display. Don't freeze a
  // particular exhibition or a loan inventory into a present-day visit.
  wall.box(1.286,1.884,.042,1.287,.699,.059,dark)
  wall.panel(1.286,1.884,.076,1.236,.653,painted(512,270,(c,w,h)=>{
    c.fillStyle='#30383e'
    c.fillRect(0,0,w,h)
    c.fillStyle='#d26628'
    c.fillRect(0,0,w,17)
    c.fillStyle='#efe7db'
    c.font='bold 31px sans-serif'
    c.fillText('Caltech Archives',25,79)
    c.fillStyle='#bdc4c8'
    c.font='22px sans-serif'
    c.fillText('Special Collections',27,115)
    for(let j=0;j<13;j++) {
      c.fillStyle=j%3?'#ceb895':'#ac9479'
      c.fillRect(27+j*36,164+j%3*8,32,80-j%3*8)
      c.fillStyle='#e3ddc6'
      c.fillRect(31+j*36,180+j%3*8,24,11)
    }
  }))
}
