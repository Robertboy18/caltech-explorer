import { painted } from '../../interiors/roomKit'

// The lobby looks into a roofed former court. Keep the maker lab and
// test floor outside the playable rectangle. See docs/cast.md for scale.
const pale = '#dddcd3', iron = '#45494b', alloy = '#acb1b2'
const side = -Math.PI / 2, signs = [-1, 1]

function bankFace() {
  // One mipmapped face replaces 1,296 individual rotating assemblies.
  // The dark subdivisions show the twelve carriers across the support.
  return painted(768,768,c => {
    c.fillStyle='#10161a'
    c.fillRect(0,0,768,768)
    for (let row=0;row<12;row++) for (let col=0;col<12;col++) {
      const x=col*64, y=row*64
      c.fillStyle='#686d6e'
      c.fillRect(x+1,y+1,62,62)
      c.fillStyle='#080a0b'
      c.fillRect(x+6,y+7,56,56)
      c.fillStyle='#252729'
      c.fillRect(x+11,y+9,51,51)
      for (let u=0;u<3;u++) for (let v=0;v<3;v++) {
        for (const [r,fill] of [[9,'#05080a'],[6,'#515456'],[3.8,'#121415']]) {
          c.beginPath()
          c.fillStyle=fill
          c.arc(x+12+20*u,y+12+20*v,r,0,2*Math.PI)
          c.fill()
        }
      }
    }
  })
}

function fans({ box, panel }) {
  const x=10.47, z=-3.74, span=3.048, y=.635+span/2
  const face=panel(x-.109,y,z,span,span,bankFace(),side)
  face.name='CAST fan array'
  box(x,y,z,.21,span,span,'#1c1f1f','metal')
  for (const s of signs) {
    box(x,y,z+s*1.557,.26,span+.132,.066,alloy,'metal')
    box(x,y+s*1.557,z,.26,.066,span,alloy,'metal')
    box(x-.169,.32,z+s*.79,.31,.475,1.48,iron,'metal')
    for (let j=0;j<6;j++) {
      const v=z+s*(.201+.233*j)
      box(x-.346,.328,v,.066,.384,.159,'#202326')
      box(x-.404,.41,v,.129,.085,.084,'#696765','metal')
      box(x-.465,.33,v,.052,.196,.058,'#222326','matte',0,0,.21)
      box(x-.403,.224,v,.149,.047,.053,'#222326')
    }
    for (const t of signs) {
      const u=x-1.23+t*1.34
      box(u,.078,z+s*1.44,.17,.156,.138,iron,'metal')
      box(u,.13,z+s*1.44,.223,.069,.185,alloy,'metal')
    }
    box(x-1.19,.198,z+s*1.53,2.78,.079,.092,alloy,'metal')
    box(x-.62,.81,z+s*1.57,1.66,.084,.05,alloy,'metal',0,0,.78)
  }
  for (const u of [x-2.528,x-.49,x+.147])
    box(u,.196,z,.075,.082,3.06,alloy,'metal')
  box(x-.193,.579,z,.67,.105,3.19,alloy,'metal')
}

function testCourt(k) {
  const {box}=k
  const start=4.91, end=18.72, mid=(start+end)/2, length=end-start
  const north=-8.21, south=2.02
  // Run the slabs under the glass and both sides of the partition.
  box(mid-.035,-.064,-3.067,length+.07,.125,10.286,'#777d80')
  for (let i=-2;i<=5;i++) box(9.72+i*1.524,.001,-3.095,.013,.004,10.23,'#e2e2df')
  for (let i=-3;i<=3;i++) box(mid,.001,-2.978+i*1.524,length-.03,.003,.012,'#e2e2df')
  // The grid and dark test carriage sit in the pool of light beneath
  // the membrane. Soft strips carry the contact under the two runners.
  for (const s of signs) for (let i=0;i<3;i++)
    box(9.32,.004+i*.001,-3.74+s*1.47,3.07-i*.19,.0008,.39-i*.106,
      ['#666b6e','#555a5e','#43474a'][i])
  fans(k)
  box(mid,6.3,north-.09,length,12.6,.18,pale)
  box(mid,7.65,south+.06,length,9.9,.12,'#ebe9df')
  box(mid+1.24,1.35,south+.06,length-2.48,2.7,.12,'#ebe9df')
  for (const x of [4.988,7.33]) box(x,1.36,south,.072,2.72,.087,alloy,'metal')
  box(6.159,1.33,south,2.289,2.66,.032,'#adc1cb','glass')
  box(6.16,1.34,south,.081,2.68,.083,alloy,'metal')
  box(start-.05,1.58,north+.99,.13,3.16,2.02,pale)
  box(start-.05,1.58,-5.97,.13,3.16,.493,pale)
  box(start-.06,7.84,-3.095,.12,9.36,10.23,pale)
  // Two storeys of existing laboratory windows survive above the court.
  for (const y of [5.84,9.67]) for (let j=0;j<5;j++) {
    const z=north+1.15+1.86*j
    box(start+.02,y,z,.079,1.81,1.01,iron,'metal')
    box(start+.074,y,z,.03,1.685,.907,'#728188')
    box(start+.092,y,z,.022,1.715,.045,alloy,'metal')
    box(start+.092,y+.23,z,.023,.04,.96,alloy,'metal')
  }
  for (let i=0;i<5;i++) {
    const x=6.1+i*2.77
    box(x,6.38,north+.04,1.24,2.6,.08,iron,'metal')
    for (const s of signs) for (let row=-1;row<=1;row++)
      box(x+s*.284,6.38+row*.78,north+.103,.514,.715,.045,'#68747b')
  }
  // Conduits, grey service cabinets and camera rail on the north wall.
  for (let i=0;i<6;i++) {
    const x=8.28+i*.75, h=3.65-i*.092
    box(x,1.49,north+.195,i<2?.53:.225,i<2?.665:.34,.275,'#898e8a','metal')
    box(x,h/2+.72,north+.13,.05,h-1.44,.051,'#6599b6','metal')
    box((x+6.23)/2,h,north+.13,x-6.19,.05,.052,'#6599b6','metal')
  }
  for (const z of [north+.223,south-.223]) {
    for (const y of [4.23,4.43]) box(mid,y,z,length,.029,.068,iron,'metal')
    for (let i=0;i<8;i++) {
      const x=5.22+1.85*i
      box(x,4.34,z,.058,.29,.16,iron,'metal')
      box(x,4.52,z,.211,.145,.315,'#eeeae1','metal')
      box(x,4.52,z-Math.sign(z)*.161,.154,.103,.013,'#fff6d1','light')
    }
  }
  // Arched steel ribs and the translucent roof stop before the open end.
  for (let i=0;i<8;i++) {
    const p = t => [north+t*10.23,11.67+.83*4*t*(1-t)]
    const [a,y]=p(i/8),[b,h]=p((i+1)/8)
    const run=Math.hypot(b-a,h-y), angle=-Math.atan2(h-y,b-a)
    box(10.64,(y+h)/2,(a+b)/2,11.5,.046,run+.01,'#fff9e8','skylight',0,angle)
    for (let j=0;j<4;j++)
      box(5.12+3.7*j,(y+h)/2-.094,(a+b)/2,.137,.142,run+.016,pale,'metal',0,angle)
  }
  // Return of the glazed control alcove, seen just left of the array.
  for (const z of [-7.95,-6.48,-5.68])
    box(7.64,1.42,z,.075,2.84,.073,alloy,'metal')
  for (const y of [.052,2.83]) {
    box(7.64,y,-6.823,.075,.105,2.35,alloy,'metal')
    box(6.28,y,-5.68,2.72,.105,.08,alloy,'metal')
  }
  box(7.64,1.42,-6.823,.027,2.77,2.35,'#accbd1','glass')
  box(6.28,1.42,-5.68,2.72,2.77,.027,'#accbd1','glass')
  box(6.28,2.935,-6.85,2.83,.121,2.58,alloy,'metal')
  box(6.42,.762,-6.031,2.1,.048,.57,'#cec8bc')
  for (const s of signs) box(6.42+s*.982,.37,-6.031,.064,.74,.56,'#838b8a')
  // End gate and catwalk. A narrow strip of the adjacent masonry
  // arcade can be seen over the mesh from the entrance.
  box(end+1.32,2.09,-3.095,.16,4.18,10.23,'#ddd5bf')
  box(end+.046,2.09,-3.095,.076,4.18,10.23,'#99a2ab','glass')
  for(let i=0;i<9;i++) box(end-.018,2.04,north+.07+1.259*i,.074,4.08,.061,'#888e90','metal')
  for(let i=0;i<3;i++) box(end-.018,.18+1.866*i,-3.095,.075,.065,10.23,'#8d9799','metal')
  box(end-.38,4.17,-3.095,.91,.185,10.23,alloy,'metal')
  for (let i=0;i<9;i++) box(end-.82,4.71,north+.36+1.19*i,.046,1.08,.046,iron,'metal')
  for (let i=0;i<3;i++) box(end-.82,4.51+i*.37,-3.095,.045,.041,10.23,iron,'metal')
  box(end+1.52,8.98,-3.095,.16,9.76,13.5,'#c0a988')
  for(let i=0;i<6;i++) {
    const z=north+.69+i*1.96
    box(end+1.41,8.55,z,.091,3.1,1.3,'#5f5348')
    for(let i=0;i<8;i++) {
      const t=(i+.5)*Math.PI/8
      box(end+1.41,10.099+.316*Math.sin(t),z+.316*Math.cos(t),.087,.659,.266,
        '#5e5348','matte',0,Math.PI/2-t)
      box(end+1.354,10.097+.723*Math.sin(t),z+.723*Math.cos(t),.217,.162,.321,
        '#deca9e','matte',0,Math.PI/2-t)
    }
    for(const s of signs)
      box(end+1.34,8.54,z+s*.717,.221,3.13,.156,'#dcc69e')
    box(end+.975,7.01,z,.938,.14,1.97,'#cbb595')
    for (let i=0;i<11;i++)
      box(end+.53,7.55,z-.89+i*.178,.033,.983,.037,iron,'metal')
  }
  box(end+.53,8.047,-2.62,.051,.053,11.81,iron,'metal')
  box(end+1.257,11.04,-2.62,.401,.19,11.91,'#f2d6aa')
}

// Only the end of the work hall visible through the lobby doors.
function workshop({box,drum}) {
  const x=11.55, z=5.71
  box(x,-.066,z-.055,13.41,.128,7.25,'#49484a')
  box(x,4.29,z,13.36,.18,7.14,'#e4e3dd')
  box(18.28,2.14,z,.1,4.28,7.14,'#ebeae3')
  box(x,2.16,9.29,13.36,4.32,.11,pale)
  for (let i=0;i<6;i++) {
    const u=6.04+i*2.185
    if(i>0) {
      box(u,1.53,2.193,2.181,3.04,.074,i===5 ? pale : '#f7bd0c','metal')
      if(i===3) box(u,1.565,2.247,1.85,1.32,.028,'#eeeae2')
      if(i===5) for (const s of signs) {
        box(u+s*.49,1.805,2.264,.885,2.1,.093,'#656c70')
        for(let r=0;r<4;r++)
          box(u+s*.49,1.136+.503*r,2.329,.927,.033,.09,pale)
      }
    }
    box(u,2.23,9.185,1.51,2.48,.106,'#ccc9bc')
    box(u,2.26,9.106,1.369,2.356,.042,'#d4e2e3','skylight')
    box(u,2.26,9.055,.063,2.39,.04,alloy,'metal')
    box(u,.9,8.69,2.17,.084,.84,'#454643')
    box(u-.43,.423,8.69,.72,.84,.69,'#e8ab10','metal')
    for(let j=0;j<4;j++) box(u-.43,.2+.171*j,8.328,.62,.029,.046,alloy,'metal')
    box(u,3.97,z,.19,.49,7.12,'#eae9df')
    box(u,3.67,z,.174,.21,5.88,pale)
    box(u,3.556,z,.17,.026,5.85,'#fff9e3','light')
    if(i<5) {
      for(let r=0;r<3;r++) box(u+1.1,1.72+.446*r,8.958,1.12,.055,.561,pale)
      box(u+.845,.998,8.683,.457,.12,.331,iron,'metal')
      box(u+.845,1.24,8.81,.409,.421,.055,'#2d3135')
      box(u+.965,.492,7.761,.513,.108,.483,'#545556')
      box(u+.965,.94,7.57,.503,.851,.072,'#595a57')
      box(u+.965,.292,7.761,.083,.467,.078,iron,'metal')
      box(u+.965,.034,7.761,.411,.064,.452,iron,'metal')
    }
  }
  for(let i=0;i<4;i++) box(17.958,.923+i*.532,z,.625,.042,6.74,pale)
  for(let i=0;i<6;i++) {
    box(18.194,1.36,2.546+1.26*i,.167,2.72,.064,alloy,'metal')
    box(17.946,.564,2.822+1.13*i,.54,.705,1.109,'#cbc6bd')
    box(17.937,1.082,2.972+1.093*i,.423,.289,.546,'#46494a')
  }
  // Overhead trolley and yellow cable reels above rolling tables.
  for(const s of signs) {
    const v=z+s*1.63
    box(12.06,3.11,v,11.2,.185,.082,alloy,'metal')
    for(let i=0;i<5;i++) {
      const u=6.8+2.5*i
      box(u,3.55,v,.044,.83,.053,alloy,'metal')
      box(u,3.011,v,.18,.145,.163,'#eda808','metal')
      if(s<0) box(u,3.24,z,.065,.104,3.34,alloy,'metal')
    }
  }
  for(const u of [6.49,17.62]) box(u,3.11,z,.08,.18,3.24,alloy,'metal')
  for(const u of [8.37,10.76,13.15,15.54]) {
    box(u,.91,z,1.12,.072,3.02,'#c4c0ac')
    for(const s of signs) {
      for(const t of signs) {
        box(u+s*.491,.495,z+t*1.435,.062,.838,.067,alloy,'metal')
        box(u+s*.491,.058,z+t*1.435,.073,.116,.094,iron)
      }
      box(u+s*.491,.224,z,.056,.062,2.888,alloy,'metal')
      box(u+s*.252,1.038,z+s*.37,.44,.19,.27,iron,'metal')
      drum(u-.96,.651,z+s*.56,.406,.078,.406,iron)
      box(u-.96,.335,z+s*.56,.051,.59,.051,alloy,'metal')
      box(u-.96,.032,z+s*.56,.419,.06,.408,iron)
    }
  }
}

export function castCourt(kit) {
  testCourt(kit)
  workshop(kit)
}
