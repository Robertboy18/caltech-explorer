import * as T from 'three'
import { clipped } from '../../engine/distance'
import { strapLeaves } from '../grounds/strapLeaves'
import { flowerStalks, jitter, woodChips } from '../grounds/bedPieces'

// Wilson at Del Mar. The LA B23 returns put the top at about 238.2 m,
// just inside the step in Facilities bed 280. The join between panels and
// the proportions of the bronze letters are estimates from the 2023 walk.
const x = -230.45, z = -343.32, depth = .66, height = 1.94
const bronze = 'CALIFORNIA INSTITUTE OF TECHNOLOGY'
const stone = '#f0e7d8'

const cap = ground => ground(x,z) + height

// The northwest corner of planting bed 280. The signed lawn mask keeps
// the gravel off the return at the crossing. Clear shrubs at the join,
// including those whose crowns would project through the stone.
export const chenBorder = { west:-238.17, east:-230.15, north:-346.02, south:-338.72 }
export function inChenBed(u,v) {
  return u > chenBorder.west && u < chenBorder.east+.6 &&
    v > z-4-(u > x-1.12 ? .65 : 0) && v < chenBorder.south+.21
}

// Grey-green aloes and the browner dormant clumps between them.
const aloe = ['#95a88c','#a6b79d','#85997c','#b3bea6']
const dry = ['#9c9095','#ac9da5','#8a8284','#b2a69a']
// Wood chips under staggered clumps and red flowering stalks, Kryy4JoY2iQ
// at 0-6 s. Reuse the close batch, so distant views draw none of it.
export function chenGarden(b,ground) {
  b.fine(() => {
    woodChips(b, ground, [-237.95,-346.4,-231.05,-339.05], 800)
    for (let i=0; i<49; i++) {
      const column=i%7, row=Math.floor(i/7)
      const u=-237.1+.93*column+.3*(jitter(i,1)-.5)
      const v=-345.4+.95*row+.3*(column%2)+.3*(jitter(i,2)-.5)
      const y=ground(u,v)-.03, dormant=i%3===1
      strapLeaves(b,u,y,v,i,dormant?.76:.8+.2*jitter(i,3),.86,dormant?dry:aloe)
      if (!dormant) flowerStalks(b,u,y,v,i,.9,6)
    }
  })
}

export function chenPanel(solid,ground) {
  solid(x-depth/2,x+depth/2,z-4,z+4,cap(ground))
}

export function chenMarker(b, ground) {
  const top = cap(ground)
  b.beam(x, top-1.22, z, depth-.018, 2.436, .029, '#a49a89')
  for (const side of [-1, 1])
    b.box(x, top-1.22, z + 2.003*side, depth, 2.44, 3.994, stone)
}

export function chenMarkerBarrier(u,v,h,pad,ground) {
  if (u < x-depth/2-pad || u > x+depth/2+pad || Math.abs(v-z) > 4+pad) return false
  if (ground ? h + ground(u,v) > cap(ground) : h > height) return false
  const dx = Math.max(0,Math.abs(u-x)-depth/2)
  const dz = Math.max(0,Math.abs(v-z)-4)
  return dx*dx + dz*dz <= pad*pad
}

function inscription(c,w,h) {
  c.font = '600 ' + Math.round(.7*h) + 'px sans-serif'
  c.letterSpacing = .062*h+'px'
  c.shadowColor = '#31241c99'
  c.shadowBlur = .052*h
  c.shadowOffsetY = .059*h
  c.fillText(bronze,w*.5,h*.5,w*.96)
}

// Small, simplified torch on the older Wilson and California plaque.
// The narrow serif-free title starts after the seal rather than below it.
function plaque(c,w,h) {
  const r = h*.338, cx = h*.463, cy = h/2
  c.save()
  c.translate(cx,cy)
  c.scale(r,r)
  c.strokeStyle = c.fillStyle
  c.lineWidth = .034
  for (const radius of [.91,1]) {
    c.beginPath()
    c.arc(0,0,radius,0,2*Math.PI)
    c.stroke()
  }
  c.beginPath()
  c.moveTo(0,-.16)
  c.bezierCurveTo(-.37,-.31,-.09,-.59,-.05,-.73)
  c.bezierCurveTo(-.06,-.48,.12,-.46,.1,-.26)
  c.quadraticCurveTo(.18,-.36,.15,-.54)
  c.quadraticCurveTo(.31,-.25,0,-.16)
  c.fill()
  c.fillRect(-.23,-.116,.46,.075)
  c.fillRect(-.053,-.06,.106,.79)
  c.beginPath()
  c.moveTo(-.33,.72)
  c.lineTo(-.28,.28)
  c.lineTo(-.03,.13)
  c.lineTo(.18,.23)
  c.lineTo(.19,.43)
  c.lineTo(.29,.72)
  c.moveTo(-.15,.37)
  c.lineTo(.14,.37)
  c.stroke()
  c.restore()
  c.font = Math.round(h*.458) + 'px sans-serif'
  c.letterSpacing = .016*h+'px'
  c.fillText('California Institute of Technology',w*.545,h*.51,w*.864)
}

export function wilsonMarkers(sign, ground) {
  // sign() sets its lettering plane 81 mm forward of its origin.
  const u = x-depth/2+.081-.031
  const y = cap(ground)-.6-ground(u,z)
  const mark = sign(u,z,y,7.28,inscription,-Math.PI/2,null,'#4c3b30',.42,true)
  mark.name = 'Chen entrance inscription'
  // Keep the Spalding panel aligned with the west retaining wall. The
  // September 2024 walk shows a smaller, inset panel near the north end.
  const base = ground(-219.55,219)
  const plate = sign(-219.78,218.09,base+1.01-ground(-219.78,218.09),3.42,
    plaque,-Math.PI/2,'#f0ede5','#3e3d38',.45,true)
  plate.name = 'Spalding corner plaque'
}

// Grey and white chips on both faces of the Spalding corner wall, whose
// exposed aggregate shows at EKd2U2vM5dw 56 s. One small tile repeats, and
// mipmaps fade it to an even tone. Chip sizes are estimates.
export function cornerChips(ground) {
  const size = 256,
    tile = 1.28
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 620; i++) {
    c.fillStyle = ['#45433dcc', '#6d6a62b0', '#928d8199', '#fffdf6e6'][i % 4]
    c.beginPath()
    c.arc(rand() * size, rand() * size, 0.9 + 2.3 * rand() ** 2, 0, 2 * Math.PI)
    c.fill()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  // The wall in spalding.js, from just below grade to its top.
  const base = ground(-219.55, 219),
    height = 1.49,
    long = 6.6
  const faces = [-1, 1].map((side) => {
    const face = new T.PlaneGeometry(long, height)
      .rotateY((side * Math.PI) / 2)
      .translate(-219.55 + side * 0.163, base + 1.39 - height / 2, 219.3)
    const { uv } = face.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * long) / tile, (uv.getY(i) * height) / tile)
    return face.toNonIndexed()
  })
  const geometry = new T.BufferGeometry()
  for (const [name, { itemSize }] of Object.entries(faces[0].attributes))
    geometry.setAttribute(
      name,
      new T.Float32BufferAttribute(faces.flatMap((face) => [...face.attributes[name].array]), itemSize),
    )
  const material = new T.MeshLambertMaterial({
    map,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  return clipped(mesh, 60)
}
