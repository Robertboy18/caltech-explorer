import { painted } from '../../interiors/roomKit'

// Work tops and equipment from the library walkthrough. Cabinet dimensions
// from the manufacturer. Spacing, materials and the feeder are estimates.
const maple = '#ffdfa9', edge = '#d7b287', iron = '#22242b'
const red = '#c72732', blue = '#51bcdf', ash = '#e0ded5', brass = '#d5ab4e'
const both = [-1, 1]

function table(k, x, z, width, depth, yaw = 0, top = .94) {
  const bench = k.fixture(x, z, yaw)
  const { box, solid } = bench
  solid(0, 0, width, depth, true, top)
  box(0,top-.032,0,width,.064,depth,maple,'wood')
  box(0,top-.116,0,width-.064,.114,depth-.12,edge,'wood')
  for (const sign of both) {
    const end = sign * (width/2-.074)
    for (const side of both) box(end,top/2-.042,side*(depth/2-.086),.082,top-.084,.082,maple,'wood')
    box(end,.174,0,.076,.076,depth-.14,maple,'wood')
  }
  return {...bench,top}
}

function unit(machine, i) {
  const { box, drum, solid } = machine
  // The front sheet, inset print bed, and small angled touchscreen
  // complete the 389 mm cabinet at the front edge.
  solid(0,0,.389,.389,false,1.63)
  box(0,1.1685,-.012,.389,.457,.364,'#e1e6ed','metal')
  box(0,1.17,.176,.34,.434,.012,iron)
  box(0,1.176,.184,.335,.31,.006,'#172124')
  box(0,1.018,.189,.315,.012,.011,'#9da4a3','metal')
  box(0,1.351,.188,.348,.055,.012,ash,'metal')
  box(-.104,1.374,.211,.128,.087,.024,iron,'matte',0,-.37)
  box(-.104,1.378,.224,.112,.065,.006,'#364e5a','matte',0,-.37)
  box(-.127,1.392,.233,.042,.023,.004,blue,'light',0,-.37)
  box(.159,1.18,.198,.013,.078,.019,'#a6b2b7','metal')
  box(0,1.162,.194,.313,.313,.009,'#899db8','glass')
  for (const side of both) {
    box(.179*side,1.169,.181,.024,.451,.022,'#dfe2df','metal')
    for (const d of both) {
      box(.195*side,1.185,.014+d*.022,.002,.034,.033,'#454953')
      box(.195*side,1.142,d*.022,.002,.034,.033,'#33373e')
    }
  }
  const t = (i%3-1)*.078
  box(t,1.277,.19,.082,.079,.009,ash)
  box(t,1.229,.189,.035,.023,.009,'#737479')
  // A small part on one bed, as in the close-up. Other beds are empty.
  if (i === 3) {
    box(0,1.05,.19,.084,.051,.008,red)
    box(.017,1.087,.19,.048,.024,.008,red)
  }
  // The dark, arched feed unit sits above the silver enclosure. The
  // transverse reel axes are visible through its tinted cover.
  box(0,1.424,0,.372,.056,.269,iron)
  box(0,1.464,0,.378,.035,.287,'#35363d')
  for (let j = 0; j < 4; j++) {
    const x = (j-1.5)*.086
    drum(x,1.506,0,.167,.062,.167,[ash,red,brass,iron,blue,iron][(j+i)%6],
      'matte',0,0,Math.PI/2)
    for (const s of both)
      drum(x+s*.034,1.506,0,.184,.008,.184,'#242529','matte',0,0,Math.PI/2)
    box(x,1.469,.148,.032,.006,.003,'#bad9df','light')
  }
  // Four facets describe the smoked cover. The pale top edge is the
  // reflection from the strips directly above the row.
  box(0,1.604,0,.377,.006,.113,'#485160','glass')
  box(0,1.607,.047,.37,.002,.004,'#b1c5d0','metal')
  for (const s of both) {
    box(0,1.521,s*.141,.375,.095,.006,'#52667c','glass')
    box(0,1.585,s*.099,.375,.007,.094,'#60768b','glass',0,s*.421)
    box(.182*s,1.504,0,.011,.092,.286,iron)
    box(.182*s,1.56,0,.011,.029,.239,iron)
    box(.182*s,1.587,0,.011,.034,.16,iron)
    // A short length of cable drops behind the housing.
    box(s*.147,1.233,-.245,.013,.503,.013,'#d9d5c2')
    box(s*.147,1.48,-.184,.013,.013,.121,'#d9d5c2')
  }
}

function stool(k,x,z) {
  const {box,solid} = k.fixture(x,z,0)
  solid(0,0,.399,.398,true,.905)
  box(0,.686,0,.399,.038,.368,red,'metal')
  box(0,.793,.193,.395,.211,.024,red,'metal',0,.23)
  for (const s of both) {
    for (const t of both) {
      box(s*.164,.338,t*.179,.019,.686,.019,red,'metal',0,-t*.088)
      box(s*.164,.01,t*.208,.024,.021,.027,iron)
    }
    box(s*.164,.222,0,.018,.018,.376,red,'metal')
    box(0,.222,s*.189,.34,.018,.018,red,'metal')
  }
  k.seats.push({x,z,y:1.479,yaw:0})
}

function monitor(desk, x, lit) {
  const {box,panel,top} = desk
  box(x,top+.01,0,.29,.02,.207,iron)
  box(x,.937,-.074,.047,.34,.055,iron)
  box(x,1.087,-.02,.573,.336,.054,'#24272c')
  if (lit) {
    panel(x,1.087,.009,.541,.305,painted(352,198,(c,w,h)=>{
      c.fillStyle='#e7ebef'
      c.fillRect(0,0,w,h)
      c.fillStyle='#4b716e'
      c.fillRect(0,0,w,11)
      c.fillStyle='#cad1d3'
      c.fillRect(0,26,79,h-26)
      for (let j=0;j<19;j++) {
        c.fillStyle=j%6===0 ? '#6f908c' : '#a3a7a8'
        c.fillRect(8,32+8*j,42+6*(j%5),4)
      }
      c.save()
      c.translate(217,111)
      c.rotate(.496)
      c.fillStyle='#505660'
      c.fillRect(-68,-68,136,136)
      c.fillStyle='#70757a'
      for (let j=-60;j<=60;j+=12) {
        c.fillRect(-68,j,136,.83)
        c.fillRect(j,-68,.83,136)
      }
      c.fillStyle='#468e8a'
      c.fillRect(-38,-20,76,40)
      c.fillStyle='#72c7bd'
      for (let j=-31;j<38;j+=9) c.fillRect(j,-18,3,34)
      c.restore()
    }))
  } else box(x,1.087,.009,.544,.306,.007,'#172327')
  box(x,top+.0145,.211,.346,.029,.119,'#202327')
  for (let j=0; j<4; j++) box(x,top+.032,.175+j*.024,.321,.006,.015,'#404147')
  box(x-.227,top+.017,.203,.053,.034,.087,iron)
}

function plotter(k) {
  const {box,panel,solid} = k.fixture(-4.083,-4.75,-Math.PI/2)
  solid(0,0,1.62,.67,true,1.21)
  for (const s of both) {
    box(s*.67,.485,0,.067,.95,.137,iron,'metal')
    box(s*.67,.048,0,.074,.085,.654,iron)
  }
  box(0,.953,0,1.61,.42,.665,'#424343','metal')
  box(0,1.046,.009,1.36,.21,.68,'#959ea4','metal')
  box(0,.991,.355,1.318,.109,.051,iron)
  box(0,.872,.39,1.18,.009,.201,ash,'matte',0,.55)
  for (const x of [-.49,0,.49]) box(x,1.211,-.251,.147,.13,.019,iron,'matte',0,-.39)
  box(-.743,1.17,.136,.058,.014,.142,blue)
  // A schematic redrawn from the same loaded geometry as the campus map.
  panel(0,1.95,-.336,1.65,.96,painted(512,300,(c,w,h)=>{
    c.fillStyle='#f3f0ea'
    c.fillRect(0,0,w,h)
    c.fillStyle='#bd5a30'
    c.fillRect(0,h-11,w,11)
    c.font='bold 18px sans-serif'
    c.fillText('Caltech',16,23)
    c.fillStyle='#c1d592'
    c.fillRect(14,33,330,238)
    c.save()
    c.translate(185,126)
    c.scale(.32,.32)
    for (const {code,p} of k.footprints ?? []) {
      if (!code || !p?.length || p.some(([x,z])=>Math.abs(x)>490 || z < -288 || z>450)) continue
      c.fillStyle=code==='032' ? '#d24825' : '#655162'
      c.beginPath()
      c.moveTo(...p[0])
      for (let i=1;i<p.length;i++) c.lineTo(...p[i])
      c.fill()
    }
    c.restore()
    c.fillStyle='#434348'
    c.fillText('Campus',358,57)
    c.font='14px sans-serif'
    for (const [i,color,label] of [[0,'#655162','Buildings'],[1,'#d24825','Caltech Hall']]) {
      c.fillStyle=color
      c.fillRect(358,82+i*26,18,12)
      c.fillText(label,385,93+i*26)
    }
  }))
}

export function techBench(k) {
  for (const x of [-2.495,.502]) table(k,x,3.155,2.987,.817)
  table(k,-3.609,3.956,.777,.741,-Math.PI/2)
  table(k,2.38,4.036,2.554,.746,-Math.PI/2)
  for (let i=0;i<7;i++) unit(k.fixture(-3.54+i*.84,3.12,0),i)
  unit(k.fixture(-3.609,3.946,-Math.PI/2),7)
  for (let i=0;i<2;i++) unit(k.fixture(2.378,3.757+i*.778,-Math.PI/2),8+i)
  for (const x of [-2.56,-1.77,-.41,.51]) stool(k,x,4.027)
  const desk = table(k,-4.62,6.162,3.407,.758,Math.PI,.75)
  for (const x of [-1.072,0,1.072]) monitor(desk,x,x===0)
  for (const x of [-.67,.68]) {
    desk.box(x,desk.top+.172,-.073,.149,.344,.324,'#323131')
    desk.box(x,.994,.093,.12,.011,.017,iron)
    desk.box(x-.039,.874,.091,.018,.013,.012,blue,'light')
  }
  const {box,top} = table(k,-1.762,6.162,1.851,.758,Math.PI,.75)
  box(0,top+.007,0,.917,.014,.655,'#728faa')
  box(0,top+.062,-.08,.64,.096,.265,ash)
  box(0,.963,-.193,.64,.233,.018,ash,'matte',0,-.19)
  box(0,.859,-.011,.59,.046,.101,iron)
  box(0,.882,.037,.285,.009,.269,'#78bfd3')
  for (const s of both) box(s*.248,.897,.027,.033,.053,.033,ash)
  plotter(k)
}
