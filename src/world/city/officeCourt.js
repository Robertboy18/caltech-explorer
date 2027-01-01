import { roomGrid } from '../../engine/lighting'

// South Lake at Cordova. USGS LA B23 dominant roofs and penthouses,
// checked against the City's 251 South Lake facade study and Pasarroyo's
// views from the east. Recesses and colours are estimates at distance.
// All of this lies beyond the playable boundary, including the plaza.
const stone = '#eeeae1', enamel = '#faf7f1', glass = '#415c6b', soffit = '#b3aca3'

// A row of inset lights behind uninterrupted white fins. The geometry is
// anchored to each floor rather than copied once per pane of office glass.
function facade(b, planes, bottom, top, floors, fins) {
  const spacing = (top - bottom) / floors
  for (const [face,[x,z,nx,nz,span]] of planes.entries()) {
    const point = (at,y,offset) => [x+nx*offset+nz*at,y,z+nz*offset-nx*at]
    const edge = span/2 - .45
    // An even number of bays, so that a room two bays wide ends at a fin.
    const pitch = fins ? 1.87 : 1.62
    const bays = 2*Math.max(1,Math.round(edge/pitch))
    for (let i = 0; i < floors; i++) {
      const a = bottom + i*spacing + spacing*.12, u = a + spacing*.66
      b.quad(point(-edge,a,.09),point(edge,a,.09),point(edge,u,.09),point(-edge,u,.09),glass,1,
        roomGrid(Math.min(32,bays/2),1,i+3*face))
    }
    const depth = fins ? .68 : .2
    const width = fins ? .36 : .28
    for (let i = 0; i <= bays; i++) {
      const a = -edge + (2*edge*i)/bays
      const x1 = a-width/2, x2 = a+width/2
      b.quad(point(x1,bottom,depth),point(x2,bottom,depth),point(x2,top,depth),point(x1,top,depth),enamel)
      for (const s of [x1,x2])
        b.quad(point(s,bottom,0),point(s,bottom,depth),point(s,top,depth),point(s,top,0),soffit)
    }
  }
}

function tower(b, x, z, w, d, base, roof, floors, capW, capD, crown) {
  const ledge = base + 6.5
  b.box(x,base+2.2,z,w-4,8.1,d-4,glass)
  b.box(x,ledge-.32,z,w+.72,.81,d+.72,stone)
  b.box(x,(ledge+roof)/2,z,w,roof-ledge,d,stone)
  for (const s of [-1,1]) {
    for (let a=2; a<w; a+=7.8)
      b.box(x-w/2+a,base+2.35,z+s*(d/2-.85),.82,7.7,.94,stone)
    for (let a=2.5; a<d-1; a+=6.5)
      b.box(x+s*(w/2-.85), base+2.35,z-d/2+a,.82,7.7,.87,stone)
  }
  facade(b,[
    [x+w/2,z,1,0,d],[x-w/2,z,-1,0,d],[x,z+d/2,0,1,w],[x,z-d/2,0,-1,w],
  ],ledge,roof-.9,floors-1,true)
  b.box(x,roof+.1,z,w-.65,.27,d-.65,soffit)
  b.box(x,(roof+crown)/2,z,capW,crown-roof,capD,enamel)
  b.box(x,crown+.03,z,capW-1.2,.14,capD-1.2,'#aaa89f')
  for (let i=1; i<=3; i++) b.box(x+capW*.25,crown+.38,z+2.7*(i-2),4,.73,1.85,'#d5d4cd')
}

// Looking west, three successive steps take the right-hand corner back
// toward Hudson. Keep a single continuous front with a dark lobby below.
function westTower(b, base) {
  const roof=base+50.9
  const west=-775.3, start=-444.4, end=-496.2
  const planes = [[west,(start+end)/2,-1,0,start-end],[-758.45,start,0,1,33.7]]
  const steps = [[-741.6,-482.6],[-746.1,-487.1],[-750.8,-491.7],[-755.4,end]]
  let south = start
  for (const [i,[east,north]] of steps.entries()) {
    const x=(west+east)/2, z=(north+south)/2, w=east-west, d=south-north
    const recess = south === start ? .3 : 0, last = north === end ? .3 : 0
    b.box(x,base+2.4,z+(last-recess)/2,w-.6,7.7,d-last-recess,glass)
    b.box(x,base+28.25,z,w,45.3,d,stone)
    const next = steps[i+1]?.[0] ?? west
    planes.push([east,z,1,0,d],[(east+next)/2,north,0,-1,east-next])
    south = north
  }
  facade(b,planes,base+5.8,roof-.82,14,false)
  b.box(-758,roof+1.9,-469,24,3.8,23,enamel)
  b.box(-758,roof+3.8,-469,19,.26,21,soffit)
}

// The slatted shelters that were under construction in the 2020 walkthrough
// have upswept edges in the completed plaza. Model only the visible canopy.
function court(b) {
  const y = 12.24
  b.box(-700.8,y-1.74,-465.6,81,3.48,40,'#bba894')
  for(const z of [-481.8,-449.6]) {
    b.box(-701,y+.33,z,72,.65,3.2,'#987867')
    b.box(-701,y+.95,z,72.2,.82,3.3,'#607356')
  }
  for(const [x,z] of [[-727,-469],[-716.5,-461],[-706,-469],[-695.5,-461],[-685,-469],[-674.5,-461]]) {
    b.box(x,y+2.8,z,.48,5.6,.48,'#877752')
    const canopy = (lift) => {
      for (let i=-2; i<=1; i++) {
        const point = (k,v) => [x+2.25*k,y+5.55+lift+.32*k*k,z+v]
        b.quad(point(i,-4.15),point(i,4.15),point(i+1,4.15),point(i+1,-4.15),'#ddd39b')
      }
    }
    const start = b.count
    canopy(0)
    b.uplight(start,() => .41)
    // An unlit top hides the glow from above. The gap is under a pixel from
    // campus and wide enough to keep the two apart in the depth buffer.
    canopy(.3)
  }
}

export function officeCourt(b, ground, table) {
  // 201, 251 and 225 S Lake. Keep the principal parapets below their
  // independent penthouse returns. All three sites have a common podium.
  tower(b,-700.8,-500.6,65.6,24.2,10.75,48.44,9,56,15,53.35)
  tower(b,-699.6,-425.4,67.6,30.8,10.12,50.6,10,48,17,55.12)
  westTower(b,10.76)
  court(b)
  // The lower line on the opposite side leaves the plaza visible.
  for (const [north,south,back,h] of [
    [-524,-509,-591,13.6],[-508,-491,-596,5.7],[-491,-474,-606,6.1],
    [-473,-457,-606,6.4],[-456,-439,-597,6.9],[-439,-422,-597,5.1],
    [-421,-405,-597,5.5],
  ]) {
    const x=(-632+back)/2, z=(north+south)/2, w=back+632, d=south-north-.22
    const y=ground(x,z)
    b.box(x,y+h/2-.55,z,w,h+1.1,d,north < -480 ? '#d7cdc3' : '#c7b29c')
    b.box(x,y+h+.12,z,w+.5,.28,d+.16,'#b9b6ad')
    b.box(-632.15,y+2.1,z,.34,3.55,d-.94,glass)
    b.box(-632.7,y+3.96,z,1.83,.47,d-.15,'#574f47')
  }
  const m = b.mesh(table)
  m.name = 'Pasarroyo at Cordova'
  m.castShadow = m.receiveShadow = false
  m.geometry.computeBoundingBox()
  m.geometry.computeBoundingSphere()
  return m
}
