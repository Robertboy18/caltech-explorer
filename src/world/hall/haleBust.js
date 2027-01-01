import { IcosahedronGeometry } from 'three'
import { hale, haleSolid, level } from './galleryPlan'

// The north approach places the bronze in line with the central arch.
// Proportions are estimates from the opening. Keep a passage on each
// side and the crossing behind the pedestal open.
const { x, z, width, depth, stone } = hale
const oxide = '#59726b', green = '#608178', dark = '#2b4040', coat = '#42504c'
const relief = new IcosahedronGeometry(1)

// Turn a stack of elliptical sections. The offset of each centre
// permits a sloping shoulder, the neck and a forward chin in one shell.
function bronze(b) {
  const base = level + stone
  const p = (u, v, w) => [x + u, base + v, z + w]
  const n = 18
  let last
  function band(h, w, d, offset, color, ridge = 0) {
    const row = []
    for (let i=0; i<n; i++) {
      const a = 2*Math.PI*i/n
      row.push(p(w*Math.sin(a), h, offset - d*Math.cos(a) - (i === 0 ? ridge : 0)))
    }
    if (last) for (let i=0; i<n; i++) {
      const j = (i+1)%n
      // Lapels share the shoulder facets rather than crossing the chest.
      const lapel = h <= .151 && (i === 0 || j === 0)
      b.quad(last[i], row[i], row[j], last[j], lapel ? coat : color, .94)
    }
    last = row
  }
  band(0, .245, .145, .012)
  band(.078, .224, .138, .014, oxide)
  band(.115, .177, .11, .019, green)
  band(.151, .107, .082, .016, oxide)
  band(.18, .064, .07, .009, coat)
  band(.236, .061, .065, .005, coat)
  // Round the neck and head. The coat below keeps its cast facets.
  const head = b.count
  // One patina over the face, darker for the hair. Bands of colour here
  // read as rings around the head.
  band(.254, .056, .094, -.02, oxide, .008)
  band(.307, .081, .102, -.008, oxide, .009)
  band(.322, .087, .102, -.003, oxide, .033)
  band(.355, .089, .096, .001, oxide, .012)
  band(.379, .087, .102, .002, oxide)
  band(.415, .085, .093, .004, coat)
  band(.448, .066, .074, .008, coat)
  band(.464, .037, .044, .009, coat)
  for (let i=0; i<n; i++) {
    const j=(i+1)%n
    b.vertex(...last[i], coat)
    b.vertex(...p(0,hale.bronze,.009), coat)
    b.vertex(...last[j], coat)
  }
  if (head !== undefined) (b.curved ??= []).push([head, b.count])
  b.fine?.(() => {
    // Small relief disappears with the fine details.
    for (const side of [-1,1]) {
      const q = (u,v,w) => p(side*u,v,w)
      b.shape(relief,...q(.084,.325,-.003),.011,.026,.017,oxide,0,.11*side)
      b.box(...q(.038,.352,-.09),.042,.012,.018,dark,side*.45,.09*side)
      b.box(...q(.041,.363,-.091),.05,.012,.022,green,side*.45,-.08*side)
    }
  })
}

export function haleBust(b) {
  // The shaft continues behind the foot and cap. All three keep one
  // silhouette for distance rendering, flight and camera clearance.
  b.beam(x,level+stone/2,z,width-.034,stone,depth-.026,'#2c2d30')
  b.beam(x,level+.026,z,width,.064,depth,'#383633')
  b.beam(x,level+stone-.042,z,width,.076,depth,'#353435')
  if (b.steps) haleSolid(b.steps.solids.box)
  bronze(b)
}

export function haleLetters(sign,ground) {
  // The standard sign face is 81 mm in front of its anchor.
  const anchor = z - (depth-.026)/2 + .081 - .005
  const y = level + stone - ground(x,anchor)
  sign(x,anchor,y-.243,.53,'George Ellery Hale',Math.PI,null,'#d8b271',.081)
  sign(x,anchor,y-.313,.306,'1868 – 1938',Math.PI,null,'#d8b271',.072)
}
