import { MeshPhongMaterial, RepeatWrapping } from 'three'
import { uvFinish } from '../../materials/finishMaps'
import { painted } from '../../interiors/roomKit'
import { stacks } from '../../interiors/bookcases'

const dark = '#2e2020', walnut = '#412626', wine = '#ba3927', iron = '#28282b'
const sides = [-1, 1]

// Runs of matching bound journals alternate with individual volumes and
// partially filled shelves. A pale band at the foot reads as a call label.
export function referenceCases(k) {
  const bays = 6, rows = 6, random = k.random
  const tones = ['#173638','#433737','#753227','#543331','#314345','#56312b',
    '#35403e','#849282','#d1c9b0','#ad622c','#34484d','#722926','#3c423b']
  const map=painted(320*bays,rows*96,(c,w,h)=>{
    c.fillStyle='#36211d'
    c.fillRect(0,0,w,h)
    for (let j=0;j<bays;j++) for(let i=0;i<rows;i++) {
      const base=(i+1)*96-1
      const end=320*(j+1)-5-(random()<.22 ? random()*117 : 0)
      if(j===3 && i===2) continue
      let x=320*j+6
      while(x<end-14) {
        const series=random()<.22
        const count=series?3+Math.floor(random()*10):1
        const size=series?71:51+random()*34
        const width=11+random()*14
        const color=tones[Math.floor(random()*(series?7:tones.length))]
        for(let m=0;m<count && x+width<=end;m++,x+=width+1.4) {
          const y=base-size
          c.fillStyle=color
          c.fillRect(x,y,width,size)
          c.fillStyle='#ffffff35'
          c.fillRect(x+2,y,1.3,size)
          c.fillStyle='#efe2bb'
          c.fillRect(x+3,y+7,width-6,1.7)
          c.fillRect(x+4,y+12,width-8,1.3)
          if (random()<.81) {
            c.fillStyle='#fffdee'
            c.fillRect(x+1,base-18,width-2,12)
            c.fillStyle='#96968a'
            c.fillRect(x+2,base-14,width*.55,1.2)
          }
        }
        if(x+width>end) break
      }
    }
  })
  map.wrapS=RepeatWrapping
  return stacks(k,rows,true,undefined,{
    map,bays,wood:'#39201d',brightness:.86,
    trim(box,h,n) {
      box(0,h+.062,.038,n+.097,.046,.586,dark,'wood')
      for(let i=0;i<n*9;i++)
        box(-n/2+(i+.5)/9,h-.065,.26,.06,.062,.076,walnut,'wood')
      box(0,.082,.244,n,.164,.101,'#282222','wood')
    },
  })
}

// A small woven leaf and flower repeat for the rolled backs. One room-owned
// texture, shared by all eight armchairs. It contains no reference imagery.
function damask() {
  let seed=41
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  return painted(384,384,(c,w,h)=>{
    c.fillStyle='#a69a80'
    c.fillRect(0,0,w,h)
    function dab(x,y,rx,ry,angle,color) {
      c.fillStyle=color
      c.beginPath()
      c.ellipse(x,y,rx,ry,angle,0,2*Math.PI)
      c.fill()
    }
    for (let i=0;i<165;i++) {
      const x=random()*w, y=random()*h, a=random()*Math.PI*2
      const leaf=['#626747','#585e54','#34484a','#8a8d65','#6d765f'][i%5]
      for(let j=0;j<5;j++) {
        const u=x+j*8*Math.cos(a),v=y+j*8*Math.sin(a)
        dab(u,v,14,4+random()*3,a+.42*(j%2?1:-1),leaf+'a0')
      }
    }
    for (let i=0;i<25;i++) {
      const x=random()*w,y=random()*h,r=6+random()*18
      const flower=['#b49076','#864348','#53616a','#d5b385','#906250'][i%5]
      for (let j=0;j<12;j++) {
        const a=j*2.4,s=r*(1-j/13)
        dab(x+.63*s*Math.cos(a),y+.63*s*Math.sin(a),s*.76,s*.42,a+1.52,flower+'cf')
        dab(x+s*Math.cos(a),y+s*Math.sin(a),s*.48,s*.172,a+1.5,'#f2e0b84f')
      }
      dab(x,y,2,2.5,0,'#6d4833')
    }
    for(let i=0;i<7200;i++) {
      c.fillStyle=i%2 ? '#ffefcf2b' : '#32261827'
      c.fillRect(random()*w,random()*h,1.4,2.7)
    }
  })
}

function leather() {
  return painted(320,240,(c,w,h)=>{
    c.fillStyle='#bf4131'
    c.fillRect(0,0,w,h)
    c.fillStyle='#76251e'
    for(let i=0;i<w;i++) {
      c.fillRect(i,0,1,5)
      c.fillRect(i,h-5,1,5)
    }
    for(const x of [11,309]) for(let i=10;i<234;i+=18) stud(x,i)
    for(const y of [10,226]) for(let i=28;i<304;i+=18) stud(i,y)
    function stud(x,y) {
      c.fillStyle='#613424'
      c.fillRect(x-3,y-2,7,7)
      c.fillStyle='#e0ad60'
      c.beginPath()
      c.arc(x,y,3,0,Math.PI*2)
      c.fill()
      c.fillStyle='#fff7c8'
      c.fillRect(x-1.9,y-1.9,2.5,2.5)
    }
  })
}

export const libraryFinishes = {
  studded: () => new MeshPhongMaterial({ map: leather(), ...uvFinish('panel', .00088),
    shininess: 34, specular: 0x6a5350 }),
  damask: () => new MeshPhongMaterial({ map: damask(), ...uvFinish('cloth', .00086),
    shininess: 7, specular: 0x25221c }),
}

function armchair(k,x,z,yaw) {
  const { box, rounded, drum, solid }=k.fixture(x,z,yaw)
  solid(0,0,.81,.822,true,.995)
  const cover=['#fcecdc','damask']
  rounded(0,.293,0,.787,.234,.78,...cover)
  rounded(0,.45,.035,.575,.139,.633,...cover)
  rounded(0,.682,-.311,.789,.624,.184,...cover,0,-.127)
  for (const s of sides) {
    rounded(s*.336,.473,.066,.129,.292,.682,...cover)
    drum(s*.343,.63,.073,.162,.709,.162,...cover,0,Math.PI/2)
    for (const t of sides) box(s*.317,.111,t*.34,.063,.222,.061,dark,'wood')
  }
  k.seats.push({x,z,y:1.23,yaw:Math.PI-yaw})
}

function readingSeat(k,x,z,yaw) {
  const {box,rounded,solid}=k.fixture(x,z,yaw)
  solid(0,0,.491,.512,true,.93)
  box(0,.397,0,.484,.062,.464,walnut,'wood')
  rounded(0,.453,.014,.47,.073,.452,wine,'leather')
  for (const s of sides) {
    box(s*.213,.201,.201,.042,.402,.043,dark,'wood')
    box(s*.213,.465,-.214,.042,.93,.043,dark,'wood',0,-.055)
    box(s*.213,.183,-.012,.035,.043,.432,walnut,'wood')
  }
  box(0,.765,-.234,.432,.319,.052,walnut,'wood',0,-.055)
  box(0,.172,-.201,.427,.051,.036,walnut,'wood')
  for(const t of sides) rounded(0,.762,-.234+t*.028,.381,.277,.035,'#fffbf7','studded',0,-.055)
  k.seats.push({x,z,y:1.21,yaw:Math.PI-yaw})
}

// Two separate prismatic reading lamps sit along each large table. The
// luminous sides feed the same warm light field as the pendant fixtures.
function readingLamp(k,x,z) {
  const {box}=k
  box(x,.806,z,.322,.051,.135,iron,'metal')
  for(const s of sides) {
    box(x+s*.122,1.016,z,.022,.41,.026,iron,'metal')
    box(x,1.272,z+s*.063,.504,.158,.012,'#f9dba0','light',0,-s*.689)
    box(x,1.21,z+s*.117,.556,.024,.026,iron,'metal')
    for(const t of sides)
      box(x+t*.259,1.273,z+s*.066,.018,.174,.021,iron,'metal',0,-s*.689)
  }
  box(x,1.342,z,.545,.021,.041,iron,'metal')
  box(x,1.212,z,.513,.011,.222,'#ffe4b8','light')
}

export function libraryDesk(k,x,z,small=false) {
  const w=small ? 1.4 : 1.82
  const {box}=k
  k.solid(x,z,w,.994,true,0,.784)
  box(x,.749,z,w,.07,.994,walnut,'wood')
  box(x,.685,z,w-.123,.099,.872,dark,'wood')
  for(const s of sides) {
    const end=x+s*(w/2-.119)
    if(small) {
      for(const t of sides) box(end,.352,z+t*.382,.082,.704,.082,dark,'wood')
    } else {
      box(end,.373,z,.109,.645,.492,dark,'wood')
      box(end,.098,z,.132,.072,.821,walnut,'wood')
      for(const t of sides) {
        box(end,.049,z+t*.35,.162,.098,.161,dark,'wood')
        box(end,.207,z+t*.295,.119,.273,.109,dark,'wood',0,-t*.68)
      }
    }
    for(const offset of small ? [0] : [-.418,.418])
      readingSeat(k,x+offset,z+s*.791,s>0 ? Math.PI : 0)
  }
  if(!small) box(x,.252,z,w-.22,.074,.089,dark,'wood')
  if(small) {
    for(const s of sides) {
      box(x+s*.164,.818,z,.339,.064,.429,'#efe0b9','matte',.22,0,s*.077)
      box(x+s*.17,.855,z,.325,.014,.403,'#fff5d8','matte',.22,0,s*.077)
    }
  } else for(const s of sides) readingLamp(k,x+s*.448,z)
}

// Four seats along the long edges of the north-south AV table.
export function studyTable(k,x,z) {
  k.solid(x,z,.934,1.446,true,0,.76)
  k.box(x,.734,z,.934,.052,1.446,'#956e4f','wood')
  for (const s of sides) for (const t of sides) {
    k.box(x+s*.357,.354,z+t*.608,.053,.71,.053,iron,'metal')
    readingSeat(k,x+s*.744,z+t*.351,-s*Math.PI/2)
  }
}

export function loungeGroup(k,x) {
  for (const s of sides) {
    for (const t of sides) armchair(k,x+s*1.108,t*.45,-s*Math.PI/2)
    for (const t of sides) k.box(x+s*.211,.207,t*.684,.056,.414,.056,dark,'wood')
  }
  k.box(x,.43,0,.613,.07,1.62,walnut,'wood')
  k.solid(x,0,.613,1.62,true,0,.465)
}
