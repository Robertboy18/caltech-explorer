import { windowGlow } from './lighting'
import { hillSigns } from './eastCourts'
import { wilsonRim } from './resnickPlan'
import { metalTable } from './metalTable'
import { broadTables } from './broadCafe'
import { umbrellaOrange } from './commons'
import { athletics } from './athletics'
import { diningCourt, mallFurniture, lilyPools } from './plazas'
import { aquatics } from './aquatics'
import { campusEntrances } from './quads'
import { residences } from './residences'
import * as T from 'three'
const { sin: S, cos: C, PI } = Math,
  tau = 2 * PI
const ivory = '#fff7e9',
  steel = '#263842',
  glass = '#3c5b64',
  sand = '#d3c6ae'
export function facade(b, x, y, z, t) {
  const pt = (u, v, r) => [
    x + C(t) * u + S(t) * r,
    y + v,
    z - S(t) * u + C(t) * r,
  ]
  const box = (u, v, r, w, h, d, c) => b.box(...pt(u, v, r), w, h, d, c, t)
  return { pt, box }
}
// North and south screens each have three groups of five openings.
// Their depth and vertical spacing are estimated from the courtyard views.
export function hallScreen(b,{pt,box}){
  const white='#f1f0e9',glass='#182c50',depth=7.45
  box(0,20.91,depth+.05,22,32.42,.12,'#d7d5ca')
  for(const u of [-10.84,-3.62,3.62,10.84])box(u,20.92,depth+.27,.39,32.46,.49,white)
  for(let group=-1;group<=1;group++){
    for(let j=-2;j<=2;j++){
      const u=group*7.24+j*1.37
      if(j<2)box(u+.685,20.91,depth+.23,.24,32.44,.36,white)
      for(let k=0;k<8;k++){
        const v=4.97+3.59*k
        box(u,v+.9,depth+.14,1.1,1.8,.09,glass)
        box(u,v+2.69,depth+.15,.72,1.5,.09,'#c2c1b9')
        box(u,v+2.69,depth+.2,.59,1.4,.04,'#d0cfc9')
        box(u,v+2.67,depth+.24,1.13,.05,.15,'#b3b2aa')
      }
      const spring=35.85,r=.55
      box(u,(spring+33.69)/2,depth+.14,2*r,spring-33.69,.09,glass)
      // Share the light of the rectangular sash across its curved crown.
      const room=windowGlow(...pt(u,(spring+33.69)/2,depth+.14),2*r,spring-33.69)
      const point=(angle,R,d)=>pt(u+R*Math.cos(angle),spring+R*Math.sin(angle),depth+d)
      for(let k=0;k<12;k++){
        const a=k*PI/12,c=(k+1)*PI/12
        const center=pt(u,spring,depth+.185)
        b.quad(center,point(a,r,.185),point(c,r,.185),center,glass,1,room)
        b.quad(point(a,r,.38),point(a,.684,.38),point(c,.684,.38),point(c,r,.38),white)
        b.quad(point(a,r,.185),point(a,r,.38),point(c,r,.38),point(c,r,.185),white)
      }
    }
  }
  box(0,36.88,depth+.23,22,.38,.45,white)
}

function tower(b, y) {
  const x = -77.5,
    z = 92
  b.box(x,y+20.75,z,22,32.7,14.9,'#242f47')
  b.box(x,y+1.8,z,20,5.1,13.2,'#243440')
  b.box(-62, y + 1.9, z, 10, 5, 5, glass)
  b.cyl(-53, y + 2, z, 6.7, 5, '#243440')
  for (let i = 0; i < 24; i++) {
    const { box } = facade(b, -53, y, z, (i * tau) / 24)
    box(0, 2, 6.72, 0.14, 5, 0.16, ivory)
    box(0, 3.75, 6.79, 1.82, 0.1, 0.09, sand)
  }
  for (let h of [0.13, 4.52]) b.cyl(-53, y + h, z, 7.35, 0.35, ivory)
  // Pool elevation: two continuous smoked glass bays flanking a raised spine.
  const smoked='#182c50', silver='#dce1e5'
  for(let i=0;i<4;i++){
    const {box,pt}=facade(b,x,y,z,i*PI/2)
    const end=i%2===1, width=end?14.9:22, depth=end?11:7.45
    const bays=9, module=width/bays
    box(0,4.57,depth-.21,width,.31,.85,silver)
    if(end){
      for(let k=0;k<=bays;k++){
        const u=k*module-width/2
        box(u,20.91,depth+.055,.052,32.45,.09,'#304267')
        if(k===bays) break
        b.quad(pt(u,4.72,depth+.025),pt(u+module,4.72,depth+.025),
          pt(u+module,37.1,depth+.025),pt(u,37.1,depth+.025),smoked,.71)
      }
      for(let j=1;j<9;j++) box(0,4.72+j*3.6,depth+.06,width,.038,.055,'#243653')
    }else hallScreen(b,{pt,box})
    for(const s of [-1,1]){
      box(s*(width/2-.1),20.98,depth+.09,.22,32.73,.21,silver)
      for(const u of [width/2-.25,width/6])
        box(s*u,1.98,depth-.2,.45,5.03,.56,silver)
    }
    if(end){
      box(0,21.8,depth+.62,4.96,34.28,1.24,'#59739a')
      for(const s of [-1,1]) box(s*2.48,21.8,depth+.62,.14,34.34,1.35,silver)
      for(let j=1;j<18;j++) box(0,4.66+j*1.9,depth+1.25,4.91,.019,.024,'#496086')
      box(0,38.99,depth+.63,5.1,.12,1.38,silver)
    }
    box(0,37.19,depth,width,.16,.32,silver)
  }
  b.box(x,y+37.14,z,22,.14,14.9,'#778498')
  b.box(x,y+37.92,z,17,1.47,5,'#667590')
  for (let s of [-1, 1])
    for (let j = 0; j < 3; j++) {
      b.box(x + 6 * s, y + 38.96, z + 3 * j - 3, 3.51, 0.59, 2.6, '#d7d6cd')
      for (let n of [-1, 1])
        b.cyl(
          x + 6 * s + 0.81 * n,
          y + 39.28,
          z + 3 * j - 3,
          0.61,
          0.15,
          '#4e5350',
        )
    }
  for (let i = 0; i < 24; i++) {
    const f = facade(b, -53, y, z, (i * tau) / 24)
    f.box(0, 4.05, 6.92, 1.86, 0.12, 0.22, ivory)
    f.box(0, 0.32, 6.99, 1.86, 0.41, 0.35, '#aba193')
    f.box(0, 2, 6.94, 0.124, 4.18, 0.18, ivory)
    for (let j = 0; j < 3; j++)
      f.box(
        0,
        4.05 + 0.101 * j,
        6.92 + 0.05 * j,
        0.17 * (1 + j),
        0.12,
        0.23,
        ivory,
      )
  }
}
// The July 2024 view shows ivory panels with narrow recessed joints.
// Stagger alternate rows by half a panel and share the bottom of each
// V groove with its neighbour. Clip the end rows at the deck and soffit.
function auditoriumWall(b,x,y,z){
  const half=tau/144, rise=12.2/14
  for(let j=0;j<=14;j++)for(let i=j%2;i<144;i+=2){
    const {pt}=facade(b,x,y,z,i*half)
    const corners=[[-1,0],[0,-1],[1,0],[0,1]].filter(([,v])=>j+v>=0 && j+v<=14)
    const face=[],seam=[]
    for(const [u,v] of corners){
      face.push(pt(18*Math.sin(half*u*.98),rise*(j+v*.98),18*Math.cos(half)))
      seam.push(pt(17.97*Math.sin(half*u),rise*(j+v),17.97*Math.cos(half*u)))
    }
    b.quad(face[0],face[1],face[2],face[3]??face[2],ivory)
    for(let k=0;k<corners.length;k++){
      const next=(k+1)%corners.length
      if(corners[k][1]===corners[next][1])continue
      b.quad(seam[k],seam[next],face[next],face[k],ivory,.62)
    }
  }
}

// Estimated pendant drop and globe spacing relative to the columns.
const globe=new T.SphereGeometry(1,12,8)
function pendant(b,pt){
  const bronze='#423e35', r=19.72, h=4.12
  b.cyl(...pt(0,8.33,r),.016,7.82,bronze)
  b.cyl(...pt(0,12.09,r),.105,.09,bronze)
  b.cyl(...pt(0,h,r),.083,1.04,bronze)
  for(const s of [-1,1])
    for(const [u,v,d] of [[s*.285,0,0],[0,s*.285,0],[0,0,s*.285]])
      b.shape(globe,...pt(u,h+v,r+d),.207,.207,.207,'#fff3d4')
}

function auditorium(b, y) {
  const x = -22,
    z = -165.6
  b.cyl(x, y - 0.19, z, 24, 0.6, '#ddcdbc')
  // Back the grooves when distant geometry drops the narrow bevels.
  b.shape(new T.CylinderGeometry(17.92,17.92,12.2,72),x,y+6.1,z,1,1,1,ivory)
  auditoriumWall(b,x,y,z)
  for (let i = 0; i < 24; i++) {
    let t = (i * tau) / 24
    let { box, pt } = facade(b, x, y, z, t)
    if (i % 4 === 0) {
      for (let bay = 0; bay < 4; bay++) {
        const u = (bay - 1.5) * .86
        box(u, 1.32, 18, .86, 2.66, .3, '#282d30')
        box(u, 6.47, 18, .86, 7.64, .3, '#282d30')
      }
      for (let k = -2; k <= 2; k++)
        box(k * 0.86, 5.23, 18.19, 0.065, 10.46, 0.1, '#695844')
      box(0, 2.65, 18.22, 4, 0.17, 0.15, sand)
    } else pendant(b,pt)
    const f = facade(b, x, y, z, t + PI / 24)
    b.cyl(...f.pt(0, 5.75, 21.55), 0.27, 11.6, ivory)
    for (let j = 0; j < 5; j++) {
      const r = 0.26 + 2.56 * (j / 5) ** 2,
        R = 0.26 + 2.56 * ((j + 1) / 5) ** 2
      b.shape(
        new T.CylinderGeometry(R, r, 0.43, 12),
        ...f.pt(0, 10.37 + j * 0.42, 21.55),
        1,
        1,
        1,
        ivory,
      )
    }
  }
  for (let i = 0; i < 24; i++) {
    const f = facade(b, x, y, z, (i * tau) / 24 + PI / 24)
    f.box(0, 12.36, 22.83, 6.14, 0.28, 2.48, ivory)
    f.box(0, 12.19, 23.96, 6.25, 0.037, 0.089, '#b3a58d')
    f.box(0, 12.52, 24.12, 6.36, 0.127, 0.19, ivory)
    for (let side of [-1, 1])
      for (let j = 0; j < 9; j++) {
        const a = ((j + 0.5) * PI) / 18
        f.box(
          side * (0.23 + 2.43 * (1 - Math.cos(a))),
          9.94 + 2.32 * Math.sin(a),
          21.54,
          0.225,
          0.453,
          0.14,
          ivory,
          -side * a,
        )
      }
  }
  b.cyl(x, y + 12.32, z, 24, 0.42, ivory)
  b.shape(new T.ConeGeometry(24, 6.5, 48), x, y + 15.7, z, 1, 1, 1, '#fffcef')
  for (let i = 0; i < 96; i++) {
    const f = facade(b, x, y, z, (tau * i) / 96)
    b.box(
      ...f.pt(0, 15.716, 12),
      0.044,
      0.061,
      24.81,
      '#dedaca',
      (tau * i) / 96,
      0,
      0.2645,
    )
  }
  b.cyl(x, y + 19.25, z, 0.115, 2, steel)
  b.cyl(x, y + 19.1, z, 0.36, 0.3, '#a6845d')
}
function patio(b, x, y, z, color) {
  b.contacts?.circle(x,z,1.28,y-.1,y+1)
  const chair = x > 130 && x < 152 ? '#b88450' : steel
  b.cyl(x, y + 0.79, z, 0.78, 0.08, '#9c7e5a')
  b.cyl(x, y + 1.48, z, 0.05, 3, steel)
  b.shape(new T.ConeGeometry(1.93, 0.72, 8), x, y + 2.93, z, 1, 1, 1, color)
  for (let i = 0; i < 4; i++) {
    const { box } = facade(b, x, y, z, (i * PI) / 2 + 0.24)
    box(0, 0.47, 1.11, 0.5, 0.08, 0.5, chair)
    box(0, 0.75, 1.33, 0.49, 0.49, 0.066, chair)
    for (let s of [-1, 1]) box(0.2 * s, 0.23, 1.11, 0.04, 0.48, 0.4, chair)
  }
}
function braun(b, y) {
  const { box, pt } = facade(b, -185.22, y, 407, 2.131)
  // Five glazed arches and a shallow cornice in the Facilities entry photo.
  box(0, 4.05, 0, 17.65, 10.1, 0.5, ivory)
  box(0, 7.22, .3, 17.65, .17, .48, sand)
  box(0, 7.37, .26, 17.65, .11, .38, ivory)
  box(0, 7.96, .31, 13.1, .95, .17, '#e5dac6')
  for (let j = 0; j < 3; j++)
    box(0, 8.62 + j * .21, .28, 17.7, .14, .47 + j * .18, sand)
  for (let j = -2; j <= 2; j++) {
    const u = 3.25 * j
    box(u, 2.72, 0.26, 2.45, 5.7, 0.24, steel)
    const room = windowGlow(...pt(u, 4.26, .41), 2.4, 2.51)
    for (let i = 0; i < 14; i++) {
      const arc = (n, r, d) =>
        pt(u + C((n * PI) / 14) * r, 5.56 + S((n * PI) / 14) * r, d)
      const center = arc(0, 0, .41)
      b.quad(arc(i, 1.21, .41), arc(i + 1, 1.21, .41), center, center, glass, 1, room)
      b.quad(arc(i, 1.21, .41), arc(i + 1, 1.21, .41), arc(i + 1, 1.21, .55), arc(i, 1.21, .55), sand)
      b.quad(arc(i, 1.21, .55), arc(i + 1, 1.21, .55), arc(i + 1, 1.33, .55), arc(i, 1.33, .55), ivory)
    }
    b.quad(pt(u-1.2,2.71,.41),pt(u+1.2,2.71,.41),
      pt(u+1.2,5.56,.41),pt(u-1.2,5.56,.41),glass,1,room)
    for (const k of [-1, 0, 1]) {
      const top = 5.56 + Math.sqrt(1.21 ** 2 - (k * .606) ** 2)
      box(u + k * .606, (top + 2.7) / 2, .45, .048, top - 2.7, .05, steel)
    }
    for (let k = 0; k <= 5; k++) {
      const v = 3.16 + k * .59
      box(u, v, .45, 2 * Math.sqrt(1.21 ** 2 - Math.max(v - 5.56, 0) ** 2), .056, .046, steel)
    }
    for (const s of [-1, 1]) {
      box(u + s * 1.265, 2.78, .38, .11, 5.56, .34, ivory)
      box(u + s * .6, 1.37, .415, 1.11, 2.36, .05, '#273536')
      box(u + s * .6, 1.08, .46, 1.08, .055, .06, steel)
      box(u + s * .115, 1.17, .5, .035, .39, .051, '#998979')
    }
    box(u, 2.67, 0.46, 2.46, 0.24, 0.18, ivory)
    if (j < 2) {
      box(u + 1.62, 3.46, 0.44, 0.25, 0.7, 0.34, steel)
      box(u + 1.62, 3.5, 0.63, 0.16, 0.47, 0.07, '#ffe2a0')
    }
  }
}
export function landmark(b, o) {
  let y = o.base
  switch (o.code) {
    case '091':
      auditorium(b, y)
      return true
    case '032':
      tower(b, y)
      return true
    case '003':
      braun(b, y)
      break
    case '143': {
      const { box } = facade(b, 261.9, y, -337.2, 0)
      const w = 26
      for (let i = 0; i < w; i++) {
        let u = i - (w - 1) / 2
        const d = 1
        for (let j = 0; j < o.h / 4.5; j++) {
          box(
            u,
            2.05 + j * 4.5,
            d,
            1.01,
            4.6,
            0.22,
            j === 0 ? '#28424b' : '#517383',
          )
          box(
            u,
            4.24 + j * 4.5,
            d + 0.16,
            1.05,
            0.38,
            0.48,
            sand,
          )
        }
        box(
          u + 0.5,
          o.h / 2,
          d + 0.2,
          0.093,
          o.h,
          0.39,
          '#414447',
        )
      }
      box(0, 9, 2, 27, 6.52, 3.24, '#dbc8a5')
      break
    }
  }
  return false
}
export function details(scene, b, ground, data, deck) {
  function sign(
    x,
    z,
    h,
    w,
    text,
    t = 0,
    bg = steel,
    ink = ivory,
    height = 1.1,
  ) {
    const { pt, box } = facade(b, x, ground(x, z), z, t)
    if(bg) box(0, h, 0, w, height, 0.14, bg)
    let a = document.createElement('canvas')
    a.width = 1536
    a.height = Math.min(512, Math.round((1536 * height) / w))
    const ctx = a.getContext('2d')
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + Math.round(0.61 * a.height) + 'px sans-serif'
    ctx.fillText(text, 768, a.height * 0.54, 1440)
    const tex = new T.CanvasTexture(a)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    let mesh = new T.Mesh(
      new T.PlaneGeometry(w, height,bg?1:48),
      new T.MeshBasicMaterial({ map: tex, transparent: true }),
    )
    mesh.position.set(...pt(0, h, 0.081))
    mesh.rotation.y = t
    scene.add(mesh)
    return mesh
  }
  residences(b, ground, sign)
  sign(159,-149.1,3.95,4.25,'INDUSTRIAL AREA',0,null,'#684a35',.52)
  sign(159,-149.1,3.44,4.5,'MAX. SPEED 10 M.P.H.',0,null,'#684a35',.52)
  hillSigns(sign,ground)
  sign(-219.78,219,ground(-219.55,219)+1.02-ground(-219.78,219),4.46,
    'California Institute of Technology',-PI/2,'#eee6d6','#373333',.49)
  const cahillTitle='1216    CAHILL CENTER FOR ASTRONOMY AND ASTROPHYSICS'
  sign(-61.75,216.81,-1.12-ground(-61.75,216.81),13.5,cahillTitle,PI,null,'#49555b',.58).material.alphaTest=.32
  for(const [x,z,t] of [[-160,224.27,PI/2],[-212.8,224.27,-PI/2]])
    for(const [i,line] of ['Keith Spalding','Administration Building','Spitzer Science Center'].entries())
      sign(x,z,2.61-i*.235,2.92,line,t,null,'#38342e',.255).material.alphaTest=.35
  for(const [j,text] of ["POWELL-BOOTH","LABORATORY","for Computational Science"].entries())
    sign(103.38,-33.89,4.02-j*.24-ground(103.38,-33.89),1.85,text,0,null,"#ead9b4",j===2?.18:.26)
  for(const [v,text] of [[2.22,"ARTHUR AMOS NOYES"],[1.86,"L A B O R A T O R Y   O F"],[1.59,"C H E M I C A L   P H Y S I C S"]])
    sign(-127.82,-78.34,v,3.76,text,0,null,"#211e1a",.31)
  const churchY=ground(-175.58,8.07)-ground(-175.58,8)
  sign(-175.58,8,churchY+8.81,8,'N O R M A N   W.   C H U R C H',Math.PI,null,'#252525',.73)
  sign(-175.58,8,churchY+8.29,13,'L A B O R A T O R Y    F O R    C H E M I C A L    B I O L O G Y',Math.PI,null,'#252525',.56)
  const watsonName='The Thomas J. Watson, Sr., Laboratories of Applied Physics'
  sign(73.37,-143.42,5.03-ground(73.37,-143.42),8.35,watsonName,0,'#d8cdb8','#282828',.42)
  sign(68.32,-148.5,5.03-ground(68.32,-148.5),8.35,watsonName,-PI/2,'#d8cdb8','#282828',.42)
  sign(-235.19,-342,1.04,7.46,'CALIFORNIA INSTITUTE OF TECHNOLOGY',-PI/2,'#f4eee3','#272421',.56)
  const nameHeight=ground(-230,-296)-ground(-230,-295.72)
  for(const [h,text,size] of [[2.18,'TIANQIAO &',.64],[1.54,'CHRISSY CHEN',.64],[1.06,'NEUROSCIENCE RESEARCH BUILDING',.32]])
    sign(-230,-295.72,nameHeight+h,6,text,0,'#302d2c','#f7ecd8',size)
  sign(-43.63,36.23,ground(-47.06,36.23)+1.32-ground(-43.63,36.23),6.17,'PARSONS – GATES  HALL OF ADMINISTRATION',PI/2,'#c2b49c','#342f2a',.35)
  sign(-18.92,36.865,ground(-18.395,36.865)+3.88-ground(-18.92,36.865),2.48,'DABNEY HALL OF THE HUMANITIES',-PI/2,'#c2b49c','#584c40',.28)
  campusEntrances(b, ground, sign)
  athletics(b, ground, sign)
  diningCourt(b, ground)
  mallFurniture(b, ground)
  lilyPools(b)
  sign(155.75,-243.55,3.62,8.5,'WALTER AND LEONORE ANNENBERG CENTER',PI,'#b1aea1',steel,.39)
  sign(
    -184.77,
    406.72,
    7.96,
    12.7,
    'BRAUN  ATHLETIC  CENTER',
    2.131,
    '#e5dac6',
    steel,
  )
  sign(
    -201.4,
    -270.95,
    0.82,
    11.2,
    'TIANQIAO & CHRISSY CHEN',
    0,
    '#482f25',
    '#eeae7d',
    1,
  )
  sign(
    -190.4,
    -270.51,
    0.43,
    9.95,
    'NEUROSCIENCE RESEARCH BUILDING',
    0,
    '#e7e2d6',
    steel,
    0.56,
  )
  // Bend a single transparent lettering strip along the planter coping.
  const label=sign(-228.5,-113.5,0,9,'RESNICK SUSTAINABILITY CENTER',PI,null,'#faf8ee',.7)
  label.position.set(0,0,0)
  label.rotation.y=0
  const positions=label.geometry.attributes.position
  for(let i=0;i<positions.count;i++){
    const [x,z]=wilsonRim(positions.getX(i),9.61)
    positions.setXYZ(i,x,3.39+positions.getY(i),z)
  }
  sign(
    138.95,
    68.03,
    4.62,
    10.9,
    'H A M E E T M A N    C E N T E R',
    0,
    '#edece6',
    '#33322c',
    0.57,
  )
  sign(165.1,-7.34,3.33,1.68,'LEE F. BROWNE',PI,null,'#271f1d',.31)
  sign(165.1,-7.34,3.02,1.68,'DINING HALL',PI,null,'#271f1d',.31)
  sign(55.2,-282.14,3.19,2.84,'BECHTEL',0,null,'#d6ad83',.52)
  sign(-88.66,-344.32,2.75,1.36,"1170",Math.PI,null,"#393833",.45)
  sign(-75.215,-249.31,1.31,3.32,"THE KECK CENTER",Math.PI,null,"#544d42",.47)
  sign(-75.215,-249.31,.98,3.1,"IN HONOR OF W.M. KECK JR.",Math.PI,null,"#544d42",.27)
  const crellin = data.buildings.find(o => o.code === '030')
  if (crellin) {
    const h = crellin.base - ground(-112.76,19.15)
    sign(-112.76,19.15,h+4.74,6.3,'ARNOLD AND MABEL BECKMAN',PI,'#e4d8c5','#45362e',.38)
    sign(-112.76,19.15,h+4.31,7.8,'LABORATORY OF CHEMICAL SYNTHESIS',PI,'#e4d8c5','#45362e',.38)
  }
  const keckLevel=ground(56.38,-71.31)-ground(48.24,-108.63)
  for(const [i,line] of ['W. M. KECK','ENGINEERING','LABORATORIES','ANDREW AND PEGGY CHERNG','DEPARTMENT OF MEDICAL ENGINEERING'].entries())
    sign(48.24,-108.63,keckLevel+[2.47,2.14,1.81,1.39,1.16][i],3.13,line,PI,null,'#ded6c5',i<3?.3:.16)
  sign(60.4,-71.31,3.94,12.6,'W M   K E C K   E N G I N E E R I N G   L A B O R A T O R I E S',PI/2,null,ivory,.39)
  for(const [i,line] of ['HARRY G. STEELE','LABORATORY OF','ELECTRICAL SCIENCES'].entries())
    sign(92.82,-81.6,3.43-i*.55,3.61,line,-PI/2,'#f3eee5','#353331',.56)
  for(const [i,line] of ['EUDORA HULL SPALDING','LABORATORY OF ENGINEERING'].entries())
    sign(68.7,1.28,5.47-i*.52,5.91,line,PI,null,'#373333',.48)
  for(const [i,line] of ['THE RONALD AND MAXINE LINDE','CENTER FOR GLOBAL ENVIRONMENTAL SCIENCE'].entries())
    sign(-153,184.21,.87-i*.26,4.3,line,0,null,'#382c26',.27)
  for(const [z,title,sub] of [[37,'RICHARD N. MERKIN INSTITUTE','FOR TRANSLATIONAL RESEARCH'],[47,'GORDON A. ALLES LABORATORY','FOR MOLECULAR BIOLOGY']]){
    sign(-212.32,z,1.98,3.66,title,-PI/2,null,'#332e29',.26)
    sign(-212.32,z,1.73,2.9,sub,-PI/2,null,'#332e29',.21)
  }
  sign(
    246.04,
    -93.14,
    7.2,
    6.91,
    'CENTER FOR STUDENT SERVICES',
    -PI / 2,
    '#b99a7a',
    '#352b21',
    0.62,
  )
  sign(80,234.9,.88,1.72,'Young Health Center',1.91,'#523a32','#ffefdd',.32)
  sign(57.11,76.02,3.83,4,'GATES–THOMAS LABORATORY',0,null,'#494139',.32)
  sign(115.49,108.81,4.08,3.55,'FIRESTONE FLIGHT SCIENCES',Math.PI,null,'#353438',.32)
  sign(115.49,108.81,3.78,2.2,'LABORATORY',Math.PI,null,'#353438',.32)
  for (let [x, z] of [
    [150,-283],[156,-283],[165,-283],
    [150,-290],[156,-290],[165,-290],
    [136.7, 31],
    [142, 33.2],
    [138.2, 36.6],
    [143, 39.5],
    [142.2, 46.6],
    [147, 45.45],

  ])
    patio(
      b,
      x,
      ground(x, z),
      z,
      z > 0 ? '#ef3929' : umbrellaOrange,
    )
  for (const [x,z,umbrella] of broadTables) {
    metalTable(b,ground,x,z,true)
    if (!umbrella) continue
    const y = ground(x,z)
    b.cyl(x,y+1.33,z,.033,2.66,steel)
    b.shape(new T.ConeGeometry(1.65,.42,8),x,y+2.48,z,1,1,1,'#2471be')
  }
  aquatics(scene, b, ground, sign)
  for (let x of [8.5])
    for (let i = -101; i < -40; i += 4) {
      const y = data.buildings.find((o) => o.code === (x < 0 ? '076' : '077'))
      b.box(x, y.top - 1.5, i, 16, 0.15, 3.57, '#354657', 0, 0, 0.11)
      for (let j = -7; j < 8; j += 2)
        b.box(x + j, y.top - 1.41, i, 0.04, 0.02, 3.57, '#aaa9a8', 0, 0, 0.11)
    }
}
