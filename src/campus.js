import { hall } from './hallPlan'
import { hallEnd, hallPlanters, techHub } from './hallFront'
import { gardenRail } from './cahillGarden'
import { gymFacade, gymPlaza } from './braunPlaza'
import { baxterSign } from './baxter'
import { ramoSigns, pondSculpture } from './ramoFront'
import { terraceOutdoor } from './terrace'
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
export function hallScreen(b, { pt, box }) {
  const white = '#f1f0e9',
    glass = '#182c50',
    depth = 7.45
  box(0, 22, depth + 0.05, 22, 34.6, 0.12, '#d7d5ca')
  for (const u of [-10.84, -3.62, 3.62, 10.84]) box(u, 22, depth + 0.27, 0.39, 34.61, 0.49, white)
  for (let group = -1; group <= 1; group++) {
    for (let j = -2; j <= 2; j++) {
      const u = group * 7.24 + j * 1.37
      if (j < 2) box(u + 0.685, 22, depth + 0.23, 0.24, 34.58, 0.36, white)
      for (let k = 0; k < 8; k++) {
        const v = 4.97 + ((hall.sill - 4.97) * k) / 8
        box(u, v + 0.9, depth + 0.14, 1.1, 1.8, 0.09, glass)
        box(u, v + 2.69, depth + 0.15, 0.72, 1.5, 0.09, '#c2c1b9')
        box(u, v + 2.69, depth + 0.2, 0.59, 1.4, 0.04, '#d0cfc9')
        box(u, v + 2.67, depth + 0.24, 1.13, 0.05, 0.15, '#b3b2aa')
      }
      const spring = hall.sill + 2.16,
        r = 0.55
      box(u, (spring + hall.sill) / 2, depth + 0.14, 2 * r, spring - hall.sill, 0.09, glass)
      // Share the light of the rectangular sash across its curved crown.
      const room = windowGlow(
        ...pt(u, (spring + hall.sill) / 2, depth + 0.14),
        2 * r,
        spring - hall.sill,
      )
      const point = (angle, R, d) =>
        pt(u + R * Math.cos(angle), spring + R * Math.sin(angle), depth + d)
      for (let k = 0; k < 12; k++) {
        const a = (k * PI) / 12,
          c = ((k + 1) * PI) / 12
        const center = pt(u, spring, depth + 0.185)
        b.quad(center, point(a, r, 0.185), point(c, r, 0.185), center, glass, 1, room)
        b.quad(
          point(a, r, 0.38),
          point(a, 0.684, 0.38),
          point(c, 0.684, 0.38),
          point(c, r, 0.38),
          white,
        )
        b.quad(point(a, r, 0.185), point(a, r, 0.38), point(c, r, 0.38), point(c, r, 0.185), white)
      }
    }
  }
  box(0, hall.roof - 0.24, depth + 0.23, 22, 0.38, 0.45, white)
}

function tower(b, y, pool = y) {
  const x = -77.5,
    z = 92
  b.box(x, y + 21.9, z, 22, 34.72, 14.9, '#242f47')
  b.box(x, y + 1.8, z, 20, 5.1, 13.2, '#243440')
  b.box(-62, pool + 1.9, z, 10, 5, 5, glass)
  b.cyl(-53, pool + 2, z, 6.7, 5, '#243440')
  for (let i = 0; i < 24; i++) {
    const { box } = facade(b, -53, pool, z, (i * tau) / 24)
    box(0, 2, 6.72, 0.14, 5, 0.16, ivory)
    box(0, 3.75, 6.79, 1.82, 0.1, 0.09, sand)
  }
  for (let h of [0.13, 4.52]) b.cyl(-53, pool + h, z, 7.35, 0.35, ivory)
  const silver = '#e9e7de'
  for (let i = 0; i < 4; i++) {
    const face = facade(b, x, y, z, (i * PI) / 2)
    const { box } = face
    const end = i % 2 === 1,
      width = end ? 14.9 : 22,
      depth = end ? 11 : 7.45
    box(0, 4.57, depth - 0.21, width, 0.31, 0.85, silver)
    if (end) hallEnd(b, face, i === 3)
    else {
      hallScreen(b, face)
      techHub(b, face, i === 0)
    }
    for (const s of [-1, 1]) {
      box(s * (width / 2 - 0.1), 22, depth + 0.09, 0.22, 34.63, 0.21, silver)
      for (const u of [width / 2 - 0.25, width / 6])
        box(s * u, 1.98, depth - 0.2, 0.45, 5.03, 0.56, silver)
    }
    box(0, hall.roof, depth, width, 0.16, 0.32, silver)
  }
  hallPlanters(b, y)
  b.box(x, y + hall.roof - 0.07, z, 22, 0.14, 14.9, '#878988')
  b.box(x, y + 40.89, z, 22.05, 3.29, 8.04, '#8d8c88')
  b.box(x, y + 42.57, z, 22.16, 0.14, 8.21, '#cecdc6')
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      b.box(x + 6 * s, y + 42.75, z + 2.57 * j - 2.57, 3.51, 0.31, 2.41, '#d7d6cd')
      for (const n of [-1, 1])
        b.cyl(x + 6 * s + 0.81 * n, y + 42.94, z + 2.57 * j - 2.57, 0.61, 0.11, '#4e5350')
    }
  }
  for (let i = 0; i < 24; i++) {
    const f = facade(b, -53, pool, z, (i * tau) / 24)
    f.box(0, 4.05, 6.92, 1.86, 0.12, 0.22, ivory)
    f.box(0, 0.32, 6.99, 1.86, 0.41, 0.35, '#aba193')
    f.box(0, 2, 6.94, 0.124, 4.18, 0.18, ivory)
    for (let j = 0; j < 3; j++)
      f.box(0, 4.05 + 0.101 * j, 6.92 + 0.05 * j, 0.17 * (1 + j), 0.12, 0.23, ivory)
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
    b.fine(()=>{
      for(let k=0;k<corners.length;k++){
        const next=(k+1)%corners.length
        if(corners[k][1]===corners[next][1])continue
        b.quad(seam[k],seam[next],face[next],face[k],ivory,.62)
      }
    })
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

// Two open, scalloped skylights per column bay in Caltech's venue photos.
// Construct the entire soffit once so the sky is visible through the rim
// and the apertures work from above and in the directional shadow map.
export function auditoriumEave() {
  const rim = new T.Shape()
  rim.absarc(0, 0, 24.18, 0, tau, false)
  const inside = new T.Path()
  inside.absarc(0, 0, 21.95, 0, tau, true)
  rim.holes.push(inside)
  for (let i=0;i<48;i++) {
    const a = (i+.5)*tau/48
    const hole = new T.Path()
    for (let j=0;j<=14;j++) {
      const t = j*PI/14, u = 1.31*C(t), r = 23.94 - 1.41*S(t)
      const x = r*C(a)-u*S(a), y = r*S(a)+u*C(a)
      if (j) hole.lineTo(x,y)
      else hole.moveTo(x,y)
    }
    hole.closePath()
    rim.holes.push(hole)
  }
  return new T.ExtrudeGeometry(rim, {
    depth: .29, bevelEnabled: false, curveSegments: 96,
  }).rotateX(-PI/2)
}

function flaredCapital() {
  // A flared capital spreads along the eave without closing the openings.
  const profile = []
  for (let j = 0; j <= 12; j++) {
    const a = j*PI/24
    profile.push(new T.Vector2(.27+2.55*(1-C(a)),9.94+2.26*S(a)))
  }
  const capital = new T.LatheGeometry(profile, 24)
  // Compress just the radial flare. The stem still meets a round shaft.
  const positions = capital.attributes.position
  for (let k = 0; k < positions.count; k++) {
    const r = Math.hypot(positions.getX(k), positions.getZ(k))
    positions.setZ(k, positions.getZ(k)*(.27 + (r-.27)*.27)/r)
  }
  capital.computeVertexNormals()
  return capital
}

function auditorium(b, y) {
  const x = -22,
    z = -165.6
  b.cyl(x, y - 0.19, z, 24, 0.6, '#ddcdbc')
  // Back the grooves when distant geometry drops the narrow bevels. It
  // shows through them, so divide it finely enough to carry the floodlight.
  const start = b.count
  b.shape(new T.CylinderGeometry(17.92,17.92,12.2,144,14),x,y+6.1,z,1,1,1,ivory)
  const capital = flaredCapital()
  auditoriumWall(b,x,y,z)
  b.uplight?.(start, (u, v, r) => {
    const a = Math.atan2(u-x,r-z)
    return .028 + .48 / (1 + .22*(v-y-4.12)**2 + 8*Math.sin(12*a)**2)
  })
  for (let i = 0; i < 24; i++) {
    let t = (i * tau) / 24
    let { box, pt } = facade(b, x, y, z, t)
    if (i % 4 === 0) {
      for (let bay = 0; bay < 4; bay++) {
        const u = (bay - 1.5) * .86
        box(u, 1.32, 18, .86, 2.66, .3, '#282d30')
        box(u, 6.47, 18, .86, 7.64, .3, '#282d30')
        box(u, .18, 18.185, .805, .32, .075, '#796a50')
        const pull = u + (bay%2 ? -.31 : .31)
        box(pull, 1.21, 18.26, .038, .68, .061, '#bd9d67')
        for (const h of [.93,1.49]) box(pull,h,18.21,.038,.041,.14,'#91734c')
      }
      for (let k = -2; k <= 2; k++)
        box(k * 0.86, 5.23, 18.19, 0.065, 10.46, 0.1, '#695844')
      box(0, 2.65, 18.22, 4, 0.17, 0.15, sand)
    } else pendant(b,pt)
    const f = facade(b, x, y, z, t + PI / 24)
    b.cyl(...f.pt(0, 4.98, 21.55), 0.27, 10.04, ivory)
    b.shape(capital, ...f.pt(0,0,21.55), 1,1,1, ivory, t+PI/24)
  }
  capital.dispose()
  const eave = auditoriumEave()
  b.shape(eave, x, y+12.18, z, 1, 1, 1, ivory)
  eave.dispose()
  b.shape(new T.CylinderGeometry(22.29,22.29,.36,96),x,y+12.30,z,1,1,1,ivory)
  b.shape(new T.ConeGeometry(22.3, 6.5, 96), x, y + 15.72, z, 1, 1, 1, '#fffcef')
  b.fine(() => {
    for (let i = 0; i < 96; i++) {
      const f = facade(b, x, y, z, (tau * i) / 96)
      b.box(
        ...f.pt(0, 15.736, 11.15),
        0.044,
        0.061,
        23.21,
        '#dedaca',
        (tau * i) / 96,
        0,
        Math.atan2(6.5,22.3),
      )
    }
  })
  b.cyl(x, y + 19.25, z, 0.115, 2, steel)
  b.cyl(x, y + 19.1, z, 0.36, 0.3, '#a6845d')
}
function patio(b, x, y, z, color) {
  b.contacts?.circle(x,z,1.28,y-.1,y+1)
  const chair = steel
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
export function landmark(b, o) {
  let y = o.base
  switch (o.code) {
    case '091':
      auditorium(b, y)
      return true
    case '032':
      tower(b, y, o.poolBase)
      return true
    case '003':
      gymFacade(b, y - .057)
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
  // Warm metal lettering between the two inner lights on the curved pier.
  const terrace = ground(...hall.terrace)
  const nameplate = sign(-92.24,92,terrace+3.33-ground(-92.24,92),4.55,
    'C A L T E C H    H A L L',-PI/2,null,'#f4d0a0',.54)
  nameplate.material.alphaTest = .28
  nameplate.userData.prepareShader = true
  residences(b, ground, sign)
  sign(55.88, -209.32, 4.56, 4.29, 'MOORE LABORATORY', 0, null, '#695840', 0.43)
  sign(159,-149.1,3.95,4.25,'INDUSTRIAL AREA',0,null,'#684a35',.52)
  sign(159,-149.1,3.44,4.5,'MAX. SPEED 10 M.P.H.',0,null,'#684a35',.52)
  hillSigns(sign,ground)
  sign(-219.78,219,ground(-219.55,219)+1.02-ground(-219.78,219),4.46,
    'California Institute of Technology',-PI/2,'#eee6d6','#373333',.49)
  gardenRail(scene,b,ground)
  const cahillTitle='1216    CAHILL CENTER FOR ASTRONOMY AND ASTROPHYSICS'
  sign(-64.98,216.81,-1.115-ground(-64.98,216.81),14.98,cahillTitle,PI,null,'#343d42',.54).material.alphaTest=.32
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
  baxterSign(scene, b, ground)
  ramoSigns(scene)
  pondSculpture(b, ground)
  lilyPools(b)
  sign(155.75,-243.55,3.62,8.5,'WALTER AND LEONORE ANNENBERG CENTER',PI,'#b1aea1',steel,.39)
  gymPlaza(scene,b,ground,data.buildings.find(o => o.code === '003').base - .057)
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
    67.872,
    4.586,
    11.7,
    'H A M E E T M A N    C E N T E R',
    0,
    null,
    '#363638',
    0.51,
  ).material.alphaTest=.25
  for (const [x,z] of [[165.1,-7.34], [190.42,-8.007]]) {
    sign(x,z,3.33,1.68,'LEE F. BROWNE',PI,null,'#271f1d',.31)
    sign(x,z,3.02,1.68,'DINING HALL',PI,null,'#271f1d',.31)
  }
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
  ]) patio(b,x,ground(x,z),z,'#276458')
  terraceOutdoor(b,ground)
  for (const [x,z,umbrella] of broadTables) {
    metalTable(b,ground,x,z,true)
    if (!umbrella) continue
    const y = ground(x,z)
    b.cyl(x,y+1.33,z,.033,2.66,steel)
    b.shape(new T.ConeGeometry(1.65,.42,8),x,y+2.48,z,1,1,1,umbrellaOrange)
  }
  aquatics(scene, b, ground, sign)
}
