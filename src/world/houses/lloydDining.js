import { Color, Float32BufferAttribute, LatheGeometry, Mesh, MeshPhongMaterial, RepeatWrapping, Vector2 } from 'three'
import { painted } from '../../interiors/roomKit'
import { chairShell } from '../../interiors/stackingChair'
import { mural, shield } from './lloydMural'

// The crest side is local +X, the serving counter -Z. These estimates
// describe the dining room only. No through route into the service bay.
const W=5.61, D=6.52, H=3.34, step=3.075
const dark='#392a25', steel='#abaeaa', ivory='#eee9de', pair=[-1,1]
const quarter=Math.PI/2

function tables(k) {
  const shell=k.profile('Banquet cushion','matte',chairShell(.038))
  for (const x of [-3.24,0,3.24]) for (const z of [-1.34,1.34]) {
    const {box,solid}=k.fixture(x,z,0)
    solid(0,0,1.10,2.674,true,.762)
    box(0,.728,0,1.10,.068,2.674,'#ca833b','wood')
    box(0,.767,0,1.063,.011,2.635,'#d99b53','wood')
    for(const s of pair) {
      box(.45*s,.618,0,.046,.16,2.42,dark,'wood')
      box(0,.618,1.18*s,.93,.16,.048,dark,'wood')
      for(const t of pair) box(.46*s,.35,1.208*t,.085,.70,.085,dark,'wood')
      // Curved upholstered seat with a steel hoop and splayed legs.
      for(const i of [-1.5,-.5,.5,1.5]) {
        const u=x+s*.843,v=z+i*.66, angle=-s*quarter
        const a=k.fixture(u,v,angle)
        shell(u,0,v,'#874c32',angle)
        a.box(0,.406,0,.423,.064,.4,'#733e2c')
        a.box(0,.857,-.224,.376,.026,.027,dark,'metal')
        for(const t of pair) {
          a.box(t*.191,.212,.172,.024,.43,.024,dark,'metal',0,-.143)
          a.box(t*.191,.212,-.175,.024,.43,.024,dark,'metal',0,.194)
          a.box(t*.191,.423,-.155,.024,.111,.024,dark,'metal',0,-.52)
          a.box(t*.191,.668,-.2,.024,.4,.024,dark,'metal',0,-.126)
        }
        a.solid(0,0,.469,.492,true,.895)
        k.seats.push({x:u,z:v,y:1.224,yaw:angle})
      }
    }
  }
}

function walls({panel,box,dayPanes}) {
  const art=panel(W-.051,1.732,0,4*step,3.149,painted(2048,512,mural),-quarter)
  art.name='Lloyd mural'
  const light=painted(72,360,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#b7cddd')
    g.addColorStop(.28,'#f2fafb')
    g.addColorStop(.62,'#eef7ee')
    g.addColorStop(.85,'#cecfa8')
    g.addColorStop(1,'#a3b298')
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  })
  for(let i=-2;i<=2;i++) {
    const z=i*step
    box(W-.07,1.66,z,.083,3.317,.477,'#928f83','metal')
    dayPanes.push(panel(W-.118,1.66,z,.401,3.22,light,-quarter))
    for(const s of pair) box(W-.121,1.66,z+s*.218,.036,3.317,.034,ivory,'metal')
    for(const y of [.052,1.033,2.397,3.27]) box(W-.125,y,z,.044,.049,.438,ivory,'metal')
  }
  box(W-.49,H-.074,-step/2,.181,.148,3.6,ivory)
  box(W-.49,H-.146,-step/2,.034,.034,3.54,'#71695b')
  for(const s of pair) box(W-.49,H-.033,-step/2+1.64*s,.967,.045,.032,steel,'metal')

  // Closed curtains on the opposite wall share one repeating print.
  const curtains=painted(128,256,(c,w,h)=>{
    for(let x=0;x<w;x++) {
      const f=.72+.18*Math.cos(x*Math.PI/16)+.073*Math.sin(x*Math.PI/8)
      c.fillStyle='rgb('+[254,238,209].map(t=>Math.round(t*f)).join(',')+')'
      c.fillRect(x,0,1,h)
    }
    c.fillStyle='#80705866'
    c.fillRect(0,247,w,1)
  })
  curtains.wrapS=RepeatWrapping
  curtains.repeat.x=13
  const cloth=panel(-W+.123,1.62,0,12.8,3.10,curtains,quarter)
  return day=>{
    art.material.color.setScalar(.56+day*.35)
    cloth.material.color.setScalar(.58+day*.4)
  }
}

function gong(k) {
  const {box,solid}=k.fixture(1.71,-4.05,0)
  solid(0,0,1.89,.768,true,2.018)
  box(0,1.962,0,2.173,.112,.11,dark,'wood')
  for(const s of pair) {
    box(.888*s,.966,0,.108,1.93,.104,dark,'wood')
    box(.888*s,.06,0,.114,.12,.768,dark,'wood')
    box(.766*s,1.797,0,.081,.398,.088,dark,'wood',0,0,s*Math.PI/4)
    box(.21*s,1.785,0,.015,.284,.015,'#554c38','metal',0,0,-s*.21)
  }
  // A rolled rim, shallow dish, hammer marks and raised boss on a single
  // surface. Keep the metallic variation in vertices rather than a map.
  const rings=[
    [0,-.11,0x8e632e],[.22,-.063,0x96703e],[.55,-.044,0x6e4c29],
    [.592,-.088,0x382921],[.617,-.086,0x302523],[.622,-.064,0x3b2d28],
    [.622,.044,0x2b261f],[.617,.059,0x6b593e],[.603,.065,0x493726],
    [.54,.056,0x392921],[.529,.058,0xc59a5b],[.383,.054,0xa57b44],
    [.322,.066,0xb68e53],[.257,.054,0x937444],[.226,.053,0xb08c59],
    [.21,.063,0x664d2b],[.196,.061,0x917449],[.176,.071,0x7f5d3d],
    [.15,.074,0x604425],[.116,.097,0xb98e5a],[.084,.108,0xc99a57],[0,.112,0xba8c50],
  ]
  const disc=new LatheGeometry(rings.map(([r,y])=>new Vector2(r,y)),48)
  const tones=rings.map(([,,hex])=>new Color(hex)), colors=[]
  for(let i=0;i<=48;i++) for(const [j,tint] of tones.entries()) {
    const f=rings[j][0]===0?1:1+.091*Math.cos((i%48)*81+j*5)
    colors.push(tint.r*f,tint.g*f,tint.b*f)
  }
  disc.setAttribute('color',new Float32BufferAttribute(colors,3))
  const bronze=new Mesh(disc,new MeshPhongMaterial({
    vertexColors:true,shininess:23,specular:0x69553c,
  }))
  bronze.rotation.x=quarter
  bronze.name='Suspended drum metal'
  bronze.position.set(1.71,1.11,-4.05)
  k.assembly.add(bronze)
}

function service({box,panel,solid,drum}) {
  box(0,H-.248,-D+.758,2*W,.499,1.517,ivory)
  for(const x of [-4.64,2.907]) {
    box(x,1.429,-D+.101,.304,2.856,.203,steel,'metal')
    solid(x,-D+.101,.304,.203)
  }
  const cloth=painted(192,224,(c,w,h)=>{
    c.fillStyle='#1b1d1a'
    c.fillRect(0,0,w,h)
    shield(c,w/2,h*.45,1.76,'#232120')
  })
  panel(-1.14,1.893,-D+.03,.78,.91,cloth)
  box(-1.14,2.351,-D+.03,.929,.031,.044,dark)
  // Steel serving ledge with stacks of crockery. Leave the work area closed.
  solid(-1.097,-5.985,6.84,1.032,true,0,1.12)
  box(-1.097,.456,-5.985,6.764,.912,.97,'#96968d','metal')
  box(-1.097,.928,-5.985,6.84,.071,1.032,'#cecac0','metal')
  for(const x of [-4.24,-3.407,-2.56,-1.716,-.86,0,.856,1.74]) {
    box(x,.46,-5.485,.017,.802,.049,'#75756b','metal')
    box(x,.979,-5.963,.73,.033,.471,'#766b5d','metal')
  }
  for(const x of [-4.174,-3.4,.856]) {
    for(let i=0;i<5;i++) drum(x,1.006+i*.021,-5.996,.269,.021,.269,'#fcf6e7')
  }
  // Open rack under the end of the soffit.
  solid(4.04,-6.05,1.83,.684,true,0,2.21)
  for (let i=0;i<=4;i++)
    box(4.04,.198+i*.476,-6.05,1.83,.036,.684,steel,'metal')
  for (const s of pair) for(const t of pair)
    box(4.04+s*.896,1.104,-6.05+t*.315,.037,2.208,.037,steel,'metal')

  for(const z of [4.242,5.059]) {
    solid(5.067,z,.82,.814,true,0,1.9)
    box(5.115,.95,z,.724,1.9,.804,ivory)
    for(const y of [.634,1.594])
      box(4.712,y,z,.104,y<1?1.221:.599,.801,'#f6f5ef')
    for(const y of [1.006,1.474])
      box(4.63,y,z-.35,.071,.294,.042,steel,'metal')
  }
}

function ceiling({box}) {
  for(const x of [-3.996,-1.332,1.332,3.996]) {
    for(let i=-2;i<=2;i++) {
      const z=i*2.16+.45
      box(x,H-.015,z,.678,.031,.667,'#bcb8b0','metal')
      box(x,H-.04,z,.609,.019,.606,'#fff9e6','light')
    }
  }
  for(const x of [-3.996,1.332]) for (const z of [-2.768,3.681]) {
    box(x,H-.022,z,.651,.044,.595,'#343436')
    for(let i=-4;i<=4;i++) box(x,H-.049,z+i*.059,.56,.022,.018,'#58585a','metal')
  }
}

function dining(k) {
  const light=walls(k)
  tables(k)
  service(k)
  ceiling(k)
  gong(k)
  return {
    light,
    paint(c) {
      for(let i=0;i<24000;i++) {
        c.fillStyle=i%2?'#fffaf373':'#402e2140'
        c.fillRect((k.random()*2-1)*W,(k.random()*2-1)*D,.018,.022)
      }
    },
  }
}

export const lloydSpaces=[null,['Lloyd dining hall',W,D,H,dining,'#cebda2']]
