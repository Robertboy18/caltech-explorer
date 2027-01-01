import { jorgensenSign } from '../jorgensen/jorgensenRamp'
import { laneSign } from '../moore/mooreLane'
import { dimAtNight } from '../../engine/lighting'
import { drum } from '../beckman/auditoriumPlan'
import { auditoriumApron as drumApron } from '../beckman/auditoriumApron'
import { auditoriumCrown } from '../beckman/auditoriumCrown'
import { westWindow } from '../beckman/auditoriumTicket'
import { entranceLetters } from '../grounds/entranceLetters'
import { wilsonGarden } from '../wilson/northWilson'
import { hall, hallColumns, link, screenDepth } from '../hall/hallPlan'
import { hallEnd, hallNameplate, hallPlanters, techHub } from '../hall/hallFront'
import { hallScreen } from '../hall/hallScreen'
import { hallLighting } from '../hall/hallLighting'
import { hallRotunda } from '../hall/hallRotunda'
import { gardenRail } from '../cahill/cahillGarden'
import { gymFacade, gymPlaza } from '../braun/braunPlaza'
import { braunLabels } from '../braun/braunLabels'
import { signPier } from '../browne/brownePlan'
import { biologyApproach, mallSigns } from '../beckman/mallAccess'
import { ramoSigns, pondSculpture } from '../baxter/ramoFront'
import { patioFurniture, terraceOutdoor, averyTables } from '../hameetman/terrace'
import { powellMarker } from '../wilson/wilsonLabs'
import { schlingerMarker } from '../chemistry/schlingerWalk'
import { lindeMarker } from '../linde/lindeSigns'
import { flightScreen } from '../galcit/flightScreen'
import { flightBridge } from '../galcit/flightLabPlan'
import { firestoneFront } from '../galcit/oliveLabs'
import { hillSigns } from '../athenaeum/eastCourts'
import { wilsonRim } from '../resnick/resnickPlan'
import { broadPatio } from '../grounds/metalTable'
import { northSign } from '../annenberg/annenberg'
import { athletics } from '../athletics/athletics'
import { eastRacks } from '../hameetman/hameetmanWalk'
import { firestoneValve } from '../grounds/firestoneValve'
import { diningCourt, mallFurniture, schlingerPhone, lilyPools } from '../grounds/plazas'
import { aquatics } from '../athletics/aquatics'
import { campusEntrances } from '../other/quads'
import { residences } from '../houses/residences'
import * as T from 'three'
import { cornerChips, wilsonMarkers, chenGarden } from '../wilson/wilsonMarkers'
const { sin: S, cos: C, PI } = Math,
  tau = 2 * PI
const ivory = '#fff7e9',
  steel = '#263842',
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
export { hallScreen }

// Canvas size for a sign w metres wide. It keeps the shape of a 1536 by at
// most 512 canvas, but paints a narrow plate with fewer texels, 384 a metre.
// The smallest plates, read from closest, keep a floor of 512, and wide signs
// still get the full 1536.
export function signSize(w, height) {
  const full = Math.min(512, Math.round((1536 * height) / w))
  const width = Math.min(1536, Math.max(512, Math.ceil(w * 384)))
  return { width, height: Math.round((full * width) / 1536) }
}

function tower(b, y, pool = y, outside = b) {
  const x = -77.5,
    z = 92,
    deep = 2 * screenDepth,
    silver = '#e9e7de'
  // The core and roof slab stand back from the end glass, or they flicker
  // through it from a few hundred metres.
  b.box(x, y + 21.9, z, 21.8, 34.72, deep - 0.2, '#242f47')
  // The upper floors overhang a recessed ground floor on the long faces.
  outside.box(x, y + hall.soffit + 0.1, z, 22, 0.2, deep, '#cfcdc5')
  hallLighting(outside, y)
  b.box(x, y + 1.8, z, 20, 5.1, 13.2, '#243440')
  // The mapped outline gives a 3 m link between the pier and the rotunda.
  // No photo shows it above the rotunda's glazing, so it stays a low dark
  // recess from the pool bed, under a flat white roof.
  const length = link.east - link.west,
    middle = (link.east + link.west) / 2,
    foot = pool - 0.6,
    ceiling = y + link.top - 0.15,
    head = ceiling + 0.05 // Into the roof slab, so no two faces share a plane.
  b.box(middle, (foot + head) / 2, z, length, head - foot, 3, '#292a2d')
  b.box(middle, ceiling + 0.075, z, length, 0.15, link.width, '#efeee8')
  hallRotunda(b, pool, facade)
  for (let i = 0; i < 4; i++) {
    const face = facade(b, x, y, z, (i * PI) / 2)
    const walk = facade(outside, x, y, z, (i * PI) / 2)
    if (i % 2) hallEnd(b, face, i === 3, walk)
    else {
      hallScreen(b, face, outside, walk)
      techHub(outside, face, i === 0, walk)
    }
  }
  // Arcade piers and corner columns, as solid as they look. The lawn falls
  // about 60 cm below the terrace here, so they start 1 m down.
  for (const [w, n, e, s] of hallColumns) {
    const top = e - w > 0.8 ? 3 : 2.5
    outside.box((w + e) / 2, y + (top - 1) / 2, (n + s) / 2, e - w, top + 1, s - n, silver)
  }
  hallPlanters(outside, y)
  b.box(x, y + hall.roof - 0.07, z, 21.8, 0.14, deep, '#878988')
  b.box(x, y + 40.89, z, 21.8, 3.29, 8.04, '#8d8c88')
  b.box(x, y + 42.57, z, 21.8, 0.14, 8.21, '#cecdc6')
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      b.box(x + 6 * s, y + 42.75, z + 2.57 * j - 2.57, 3.51, 0.31, 2.41, '#d7d6cd')
      for (const n of [-1, 1])
        b.cyl(x + 6 * s + 0.81 * n, y + 42.94, z + 2.57 * j - 2.57, 0.61, 0.11, '#4e5350')
    }
  }
}

// The July 2024 view shows ivory panels with narrow recessed joints.
// Stagger alternate rows by half a panel and share the bottom of each
// V groove with its neighbour. Clip the end rows at the deck and soffit.
function auditoriumWall(b,x,y,z){
  const half=tau/144, rows=12, rise=drum.soffit/rows
  for(let j=0;j<=rows;j++)for(let i=j%2;i<144;i+=2){
    const {pt}=facade(b,x,y,z,i*half)
    const corners=[[-1,0],[0,-1],[1,0],[0,1]].filter(([,v])=>j+v>=0 && j+v<=rows)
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
const globe=new T.SphereGeometry(1,8,6)
function pendant(b,pt){
  const bronze='#423e35', r=19.72, h=4.04
  b.cyl(...pt(0,(drum.soffit+h)/2,r),.016,drum.soffit-h,bronze)
  b.cyl(...pt(0,drum.soffit-.044,r),.105,.09,bronze)
  b.cyl(...pt(0,h,r),.063,.84,bronze)
  const start=b.count
  for(const s of [-1,1])
    for(const [u,v,d] of [[s*.26,0,0],[0,s*.26,0],[0,0,s*.26]])
      b.shape(globe,...pt(u,h+v,r+d),.183,.183,.183,'#937e62')
  // One diffuse pool per cluster, leaving the perforated metal visible.
  b.fixtures?.push(pt(0,h,r))
  b.uplight?.(start,()=>.44)
}

// Two open, scalloped skylights per column bay in Caltech's venue photos.
// Construct the entire soffit once so the sky is visible through the rim
// and the apertures work from above and in the directional shadow map.
export function auditoriumEave() {
  const rim = new T.Shape()
  rim.absarc(0, 0, drum.edge, 0, tau, false)
  const inside = new T.Path()
  inside.absarc(0, 0, drum.inside, 0, tau, true)
  rim.holes.push(inside)
  for (let i=0;i<2*drum.shafts;i++) {
    const a = i*PI/drum.shafts
    const hole = new T.Path()
    for (let j=0;j<=12;j++) {
      const t = j*PI/12, u = drum.across*C(t), r = drum.window - drum.depth*S(t)
      const x = r*C(a)-u*S(a), y = r*S(a)+u*C(a)
      if (j) hole.lineTo(x,y)
      else hole.moveTo(x,y)
    }
    hole.closePath()
    rim.holes.push(hole)
  }
  return new T.ExtrudeGeometry(rim, {
    depth: drum.rim-drum.soffit, bevelEnabled: false, curveSegments: 96,
  }).rotateX(-PI/2)
}

function flaredCapital() {
  // A flared capital spreads along the eave without closing the openings.
  const profile = []
  for (let j = 0; j <= 8; j++) {
    const a = j*PI/16
    profile.push(new T.Vector2(.205+1.88*(1-C(a)),drum.shoulder+(drum.soffit-drum.shoulder)*S(a)))
  }
  const capital = new T.LatheGeometry(profile, 16)
  // The crown flares across the tangent while the stem transitions
  // from the square edge of the tapered shaft into the curved capital.
  const positions = capital.attributes.position
  for (let k = 0; k < positions.count; k++) {
    const u=positions.getX(k),v=positions.getZ(k),r=Math.hypot(u,v)
    const s = positions.getY(k)<drum.shoulder+.01 ? r/Math.max(Math.abs(u),Math.abs(v)) : 1
    positions.setX(k,u*s)
    positions.setZ(k,v*s*(.205+(r-.205)*.59)/r)
  }
  capital.computeVertexNormals()
  return capital
}

function auditoriumDoors(b,box,pt) {
  const frame = '#584d43'
  function panes(u,w,lo,hi,r) {
    const l=u-w/2, h=u+w/2
    box(u,(lo+hi)/2,r-.154,w,hi-lo,.276,frame)
    b.quad(pt(l,lo,r),pt(h,lo,r),pt(h,hi,r),pt(l,hi,r),'#282d30',1,.153)
  }
  for (let i=0; i<4; i++) {
    const u=(i-1.5)*.86
    panes(u,.86,0,2.39,18.151)
    box(u,.144,18.175,.805,.288,.058,'#796a50')
    const pull = u+(i%2 ? -.31 : .31)
    box(pull,1.12,18.238,.038,.68,.055,'#bd9d67')
    for (const h of [.84,1.4]) box(pull,h,18.19,.038,.041,.117,'#91734c')
    box(u-.43,1.195,18.155,.055,2.39,.084,frame)
  }
  box(1.72,1.195,18.155,.055,2.39,.084,frame)
  // Two large upper panes, a horizontal transom and the dark head
  // behind the curved capitals. Only this side faces the Mall.
  for (const u of [-.86,.86]) {
    panes(u,1.72,2.39,5.93,18.12)
    box(u,6.32,17.984,1.72,.78,.27,'#4c4440')
    box(u,8.16,17.984,1.72,2.90,.27,'#372f2f')
  }
  for (const k of [-1,0,1]) box(k*1.72,5.987,18.135,.056,7.205,.066,frame)
  for (const h of [2.41,5.93,6.71,9.578]) box(0,h,18.185,3.54,.096,.087,frame)
}

function servicePair(box) {
  for (const s of [-1,1]) {
    box(s*.46,1.095,17.99,.917,2.19,.122,'#eee8de')
    box(s*.924,1.113,18.057,.028,2.225,.029,'#b1aa9f')
    box(s*.082,1.062,18.081,.029,.178,.065,steel)
  }
  box(0,1.1,18.055,.018,2.2,.02,'#b1aa9f')
  box(0,2.199,18.027,1.88,.04,.144,'#d3cabe')
}

function auditorium(b, base) {
  const { x,z,ring,shafts,soffit,cone,peak,fall,shoulder }=drum
  const y=base+.11
  drumApron(b,x,y,z)
  // The pale border of the paving sits just above the surveyed grade.
  // Keep the supporting disk below the inlays, including at low detail.
  b.cyl(x,y-.34,z,23.99,.59,'#6b6a68')
  const start=b.count
  b.shape(new T.CylinderGeometry(17.92,17.92,soffit,144,12),x,y+soffit/2,z,1,1,1,ivory)
  auditoriumWall(b,x,y,z)
  b.uplight?.(start,(u,v,r)=>{
    const a=Math.atan2(u-x,r-z)
    return .088 + .63/(1+.175*(v-y-3.85)**2 + 5*C(8*a)**2)
  })
  const capital=flaredCapital()
  const pier = new T.CylinderGeometry(.205*Math.SQRT2,drum.width*Math.SQRT2,shoulder+.06,4)
  pier.rotateY(PI/4)
  for (let i=0; i<shafts; i++) {
    const t=i*tau/shafts
    const {box,pt}=facade(b,x,y,z,t)
    if (i===0) auditoriumDoors(b,box,pt)
    if (i===24) westWindow(box)
    if (i===21 || i===27) servicePair(box)
    if (i%2) pendant(b,pt)
    const a=t+PI/shafts
    const f=facade(b,x,y,z,a)
    const head=b.count
    b.shape(pier,...f.pt(0,(shoulder-.06)/2,ring),1,1,1,ivory,a)
    b.shape(capital,...f.pt(0,0,ring),1,1,1,ivory,a)
    b.uplight?.(head,(x,h)=>.095+.061*(h-y)/soffit)
  }
  pier.dispose()
  capital.dispose()
  const underside=b.count
  const eave=auditoriumEave()
  b.shape(eave,x,y+soffit,z,1,1,1,ivory)
  eave.dispose()
  const rise=cone*fall
  const bottom=peak-rise
  b.shape(new T.CylinderGeometry(cone,cone,bottom-soffit,128),x,y+(bottom+soffit)/2,z,1,1,1,ivory)
  b.uplight?.(underside,(x,h)=>h<=y+soffit+.02 ? .126 : .014)
  b.shape(new T.ConeGeometry(cone,rise,128,1,true),x,y+peak-rise/2,z,1,1,1,'#fffcef')
  // Raised bars here used to throw long, unstable shadows across the
  // roof and turn the apex black. Thin flush joins taper at the finial.
  b.fine(()=>{
    const run=[[1.16,.002],[5.8,.007],[14,.011],[cone-.045,.013]]
    for (let i=0; i<64; i++) {
      const {pt}=facade(b,x,y,z,tau*i/64)
      const point=([r,w],s)=>pt(s*w,peak-fall*r+.009,r)
      for (let j=1; j<run.length; j++) {
        const a=run[j-1], c=run[j]
        b.quad(point(a,-1),point(c,-1),point(c,1),point(a,1),'#dedaca')
      }
    }
  })
  auditoriumCrown(b,x,y+peak,z)
}
export function landmark(b, o, approaches) {
  let y = o.base
  switch (o.code) {
    case '091':
      auditorium(b, y)
      return true
    case '032':
      tower(b, y, o.poolBase, approaches)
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
    lit = false,
    segments = 1,
  ) {
    const { pt, box } = facade(b, x, ground(x, z), z, t)
    if(bg) box(0, h, 0, w, height, 0.14, bg)
    let a = document.createElement('canvas')
    Object.assign(a, signSize(w, height))
    const ctx = a.getContext('2d')
    ctx.fillStyle = ink
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    if (typeof text === 'function') text(ctx,a.width,a.height)
    else {
      ctx.font = 'bold ' + Math.round(0.61 * a.height) + 'px sans-serif'
      ctx.fillText(text, a.width / 2, a.height * 0.54, a.width * 0.9375)
    }
    const tex = new T.CanvasTexture(a)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const Material = lit ? T.MeshLambertMaterial : T.MeshBasicMaterial
    // A fully transparent margin writing depth casts a rectangular
    // occlusion halo on the wall behind the letters.
    const material = new Material({ map: tex, transparent: true, depthWrite: false })
    let mesh = new T.Mesh(
      // Only lettering bent along an arch or a planter needs subdivisions.
      new T.PlaneGeometry(w, height, segments),
      lit ? material : dimAtNight(material),
    )
    mesh.position.set(...pt(0, h, 0.081))
    mesh.receiveShadow = lit
    mesh.rotation.y = t
    scene.add(mesh)
    return mesh
  }
  hallNameplate(scene, ground(...hall.terrace))
  residences(b, ground, sign)
  jorgensenSign(b, ground, sign, b.contacts)
  // Speed plate beside the red curb, seen approaching the west arch.
  sign(...laneSign,1.96,.48,(ctx,w,h)=>{
    ctx.strokeStyle=ctx.fillStyle
    ctx.lineWidth=4
    ctx.strokeRect(9,3,w-18,h-6)
    ctx.scale(w / 1000, h / 1000)
    for (const [word,v,size] of [['SPEED',.16,.15],['LIMIT',.33,.15],['5',.6,.4],['MPH',.865,.15]]) {
      ctx.font='bold '+Math.round(size*1000)+'px sans-serif'
      ctx.fillText(word,500,v*1000,810)
    }
  },-.39,'#efeee7','#393b3e',.65)
  sign(39.27,-213.32,7.7-ground(39.27,-213.32),3.33,'MOORE LABORATORY',0,null,'#514738',.38)
  sign(55.88,-227.53,16.82-ground(55.88,-227.53),9.6,'MOORE LABORATORY',Math.PI,null,'#7e7665',.49)
  sign(159,-149.1,3.95,4.25,'INDUSTRIAL AREA',0,null,'#684a35',.52)
  sign(159,-149.1,3.44,4.5,'MAX. SPEED 10 M.P.H.',0,null,'#684a35',.52)
  hillSigns(sign,ground)
  sign(36.464,69.70,3.125-ground(36.464,69.70),1.98,'GATES–THOMAS',-PI/2,null,'#453c34',.242)
  powellMarker(b,ground,sign)
  schlingerMarker(b,ground,sign)
  // Wilson, above the door in the setback south of the screened bays.
  sign(-210.614,-19.875,3.5,5.05,'BRAUN LABORATORIES',-PI/2,null,'#342f29',.37)
  wilsonMarkers(sign,ground)
  scene.add(cornerChips(ground))
  chenGarden(b,ground)
  gardenRail(scene,b,ground)
  const cahillTitle='1216    CAHILL CENTER FOR ASTRONOMY AND ASTROPHYSICS'
  sign(-64.98,216.81,-1.115-ground(-64.98,216.81),14.98,cahillTitle,PI,null,'#343d42',.54).material.alphaTest=1/255
  for(const [x,z,t] of [[-160.31,225.43,PI/2],[-212.74,224.27,-PI/2]])
    for(const [i,line] of ['Keith Spalding','Administration Building','Spitzer Science Center'].entries())
      sign(x,z,2.61-i*.235,2.92,line,t,null,'#38342e',.255).material.alphaTest=1/255
  for(const [j,text] of ["POWELL-BOOTH","LABORATORY","for Computational Science"].entries())
    sign(103.38,-33.89,4.02-j*.24-ground(103.38,-33.89),1.85,text,0,null,"#ead9b4",j===2?.18:.26)
  for(const [v,text] of [[2.22,"ARTHUR AMOS NOYES"],[1.86,"L A B O R A T O R Y   O F"],[1.59,"C H E M I C A L   P H Y S I C S"]])
    sign(-127.82,-78.34,v,3.76,text,0,null,"#211e1a",.31)
  const churchY=ground(-175.58,8.07)-ground(-175.58,8)
  sign(-175.58,8,churchY+8.81,8,'N O R M A N   W.   C H U R C H',Math.PI,null,'#252525',.73)
  sign(-175.58,8,churchY+8.29,13,'L A B O R A T O R Y    F O R    C H E M I C A L    B I O L O G Y',Math.PI,null,'#252525',.56)
  const watsonName='The Thomas J. Watson, Sr., Laboratories of Applied Physics'
  sign(69.29,-138.92,4.64-ground(69.29,-138.92),6.9,watsonName,0,null,'#282828',.38)
  sign(65.27,-148.5,4.64-ground(65.27,-148.5),7.15,watsonName,-PI/2,null,'#282828',.38)
  const nameHeight=ground(-230,-296)-ground(-230,-295.72)
  for(const [h,text,size] of [[2.18,'TIANQIAO &',.64],[1.54,'CHRISSY CHEN',.64],[1.06,'NEUROSCIENCE RESEARCH BUILDING',.32]])
    sign(-230,-295.72,nameHeight+h,6,text,0,'#302d2c','#f7ecd8',size)
  sign(-43.63,36.23,ground(-47.06,36.23)+1.32-ground(-43.63,36.23),6.17,'PARSONS – GATES  HALL OF ADMINISTRATION',PI/2,'#c2b49c','#342f2a',.35)
  wilsonGarden(b, ground, sign)
  campusEntrances(b, ground, sign)
  athletics(b, ground, sign)
  diningCourt(b, ground)
  mallFurniture(b, ground)
  schlingerPhone(b, ground)
  eastRacks(b, ground)
  firestoneValve(b, ground)
  biologyApproach(b)
  mallSigns(scene, b, ground)
  ramoSigns(scene)
  pondSculpture(b, ground)
  lilyPools(b)
  const { x: ax, y: ay, z: az, width, height } = northSign
  sign(ax,az,ground(133,-217)+ay-ground(ax,az),width,
    'WALTER AND LEONORE ANNENBERG CENTER FOR INFORMATION SCIENCE AND TECHNOLOGY',
    PI,null,'#24252a',height)
  const gym=data.buildings.find(o => o.code === '003')
  gymPlaza(scene,b,ground,gym.base - .057)
  braunLabels(scene,b,ground,gym)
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
  const label=sign(-228.5,-113.5,0,9,'RESNICK SUSTAINABILITY CENTER',PI,null,'#faf8ee',.7,false,48)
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
  ).material.alphaTest=1/255
  // Sign planes stand 81 mm forward of the origin. Bed both lines
  // 17 mm off their wall so they stay attached at a grazing angle.
  for (const [x,z,w,h] of [[(signPier.left+signPier.right)/2,-7.31,2.06,.38], [190.125,-7.97,1.68,.31]]) {
    sign(x,z+.064,3.24,w,'LEE F. BROWNE',PI,null,'#271f1d',h)
    sign(x,z+.064,3.24-h*.86,w,'DINING HALL',PI,null,'#271f1d',h)
  }
  sign(-88.66,-344.32,2.75,1.36,"1170",Math.PI,null,"#393833",.45)
  sign(-75.215,-249.31,1.31,3.32,"THE KECK CENTER",Math.PI,null,"#544d42",.47)
  sign(-75.215,-249.31,.98,3.1,"IN HONOR OF W.M. KECK JR.",Math.PI,null,"#544d42",.27)
  const crellin = data.buildings.find(o => o.code === '030')
  if (crellin) {
    const h = crellin.base - ground(-112.76,19.15)
    sign(-112.76,19.15,h+4.74,6.3,'ARNOLD AND MABEL BECKMAN',PI,'#e4d8c5','#45362e',.38)
    sign(-112.76,19.15,h+4.31,7.8,'LABORATORY OF CHEMICAL SYNTHESIS',PI,'#e4d8c5','#45362e',.38)
  }
  entranceLetters(scene, data.buildings, ground)
  const keckLevel=ground(56.38,-71.31)-ground(48.24,-108.63)
  for(const [i,line] of ['W. M. KECK','ENGINEERING','LABORATORIES','ANDREW & PEGGY CHERNG','DEPARTMENT OF MEDICAL ENGINEERING'].entries())
    sign(48.24,-108.63,keckLevel+[2.47,2.14,1.81,1.39,1.16][i],3.13,line,PI,null,'#ded6c5',i<3?.3:.16)
  sign(60.4,-71.31,3.158,12.6,'W M   K E C K   E N G I N E E R I N G   L A B O R A T O R I E S',PI/2,null,ivory,.49)
  for(const [i,line] of ['EUDORA HULL SPALDING','LABORATORY OF ENGINEERING'].entries())
    sign(68.7,1.28,5.47-i*.52,5.91,line,PI,null,'#373333',.48)
  lindeMarker(b,ground,sign)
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
  for (const [text,h,w,height] of [
    ['GATES · THOMAS',3.952,1.64,.261],
    ['LABORATORY OF ENGINEERING',3.737,1.594,.158],
  ]) sign(57.11,75.35,h+ground(57.11,75.85)-ground(57.11,75.35),w,(ctx,W,H)=>{
    // The cast letters project from the plaster. Bake the narrow edge
    // and relief into the existing sheet instead of extruding each glyph.
    const brass = ctx.createLinearGradient(0,H*.25,0,H*.81)
    brass.addColorStop(0,'#efd18a')
    brass.addColorStop(.41,'#876a30')
    brass.addColorStop(.6,'#4a2d15')
    brass.addColorStop(1,'#927137')
    ctx.fillStyle = brass
    ctx.font = 'bold '+Math.round(.61*H)+'px sans-serif'
    ctx.strokeStyle = '#311f14'
    ctx.lineWidth = H*.037
    ctx.shadowOffsetY = H*.045
    ctx.shadowOffsetX = H*.027
    ctx.shadowBlur = H*.019
    ctx.shadowColor = 'rgba(53,34,17,.7)'
    ctx.strokeText(text,W/2,H*.54,W*.9375)
    ctx.fillText(text,W/2,H*.54,W*.9375)
  },0,null,'#54402c',height)
  flightScreen(scene,flightBridge)
  firestoneFront(b,ground,sign)
  // Avery keeps its six courtyard positions and green cloth on the Red Door frames.
  patioFurniture(b, ground, averyTables)
  terraceOutdoor(b,ground)
  broadPatio(b, ground)
  aquatics(scene, b, ground, sign)
}
