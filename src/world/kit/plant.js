import { facade } from './campus'
import { coolingTowers } from '../other/cooling'
import { hatches, housings, wings } from '../wilson/utilityPlan'

// A rounded fieldstone: a bevelled octagon standing proud of its mortar.
function fieldstone({ b, pt }, u, v, w, h, color) {
  const ring = (scale, r) =>
    [[1, .45], [.55, 1], [-.55, 1], [-1, .45], [-1, -.45], [-.55, -1], [.55, -1], [1, -.45]]
      .map(([i, j]) => pt(u + i * w * scale / 2, v + j * h * scale / 2, r))
  const rim = ring(1, .075), cap = ring(.8, .103+.008*Math.cos(u*7+v*19))
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    b.quad(rim[i], rim[j], cap[j], cap[i], color)
  }
  for (const i of [1, 2, 3])
    b.quad(cap[0], cap[i * 2 - 1], cap[i * 2], cap[i * 2 + 1], color)
}

// Wilson side of the taller wing at grade, after a 2018 Wilson photo. Heights
// are world Y. Grade falls from about -5.07 to -5.21, so feet run to -5.36.
function wilsonEntry(b, { pt, box }, { z, len, base }) {
  const foot = -5.36, sillY = -4.02, head = -2.82, doorHead = -2.81
  const stone = [462.52, 466.1], door = [469.34, 472.08], split = 470.15, leaf = .94
  const end = z + len / 2
  const metal = '#2a2f31', glass = '#2e4044', plinth = '#9c8a74'
  // z0..z1 along the wall, y0..y1 in height, r0..r1 out from the wall face.
  const slab = (z0, z1, y0, y1, r0, r1, color) =>
    box((z0 + z1) / 2 - z, (y0 + y1) / 2 - base, (r0 + r1) / 2, z1 - z0, y1 - y0, r1 - r0, color)
  const post = (at, y0, y1) => slab(at - .0325, at + .0325, y0, y1, .08, .18, metal)

  slab(z - len / 2, end, head, -2.38, 0, .09, metal) // Fascia up to the folded skin.

  slab(...stone, foot, head, 0, .075, '#8f8272')
  const rows = 10, course = (head - foot) / rows, width = stone[1] - stone[0]
  for (let row = 0; row < rows; row++) {
    // Vary the bond without consuming the campus vegetation seed.
    const sizes=Array.from({length: row%2?10:11},(_,i)=>1+.29*Math.sin(5.43*row+i*2.76))
    const total = sizes.reduce((sum, size) => sum + size, 0)
    sizes.reduce((left, size, i) => {
      const w = width * size / total
      fieldstone({ b, pt }, left + w / 2 - z, foot + (row + .5) * course - base,
        w - .012, course - .012, ['#c2a57f', '#b39673', '#cdb38e','#a39486','#baaa98'][(row*2+i*3) % 5])
      return left + w
    }, stone[0])
  }

  for (const [from, to] of [[stone[1], door[0]], [door[1], end]]) {
    slab(from, to, foot, sillY, 0, .08, plinth)
    slab(from, to, sillY, head, .08, .12, glass)
    for (const y of [sillY + .03, head - .03])
      slab(from, to, y - .03, y + .03, .08, .15, metal)
  }
  // North of the door the last pane is narrow; south of it spacing wanders.
  for (const at of [stone[1] + .035, 467.3, 468.5]) post(at, sillY, head)
  const run = end - door[1], n = Math.round(run / 1.37)
  const gaps = Array.from({ length: n }, (_, i) => [1.04, .93, 1.1, .91, 1.02][i % 5])
  const total = gaps.reduce((sum, gap) => sum + gap, 0)
  gaps.reduce((at, gap, i) => {
    const next = at + run * gap / total
    post(i === n - 1 ? end - .035 : next, sillY, head)
    return next
  }, door[1])

  // Recessed-looking door set: fixed north pane, then a pair of leaves.
  slab(...door, foot, doorHead, .08, .11, glass)
  slab(...door, foot, -5.02, .11, .134, metal)
  slab(...door, doorHead - .07, doorHead, .08, .15, metal)
  for (const at of [door[0] + .035, split - .035, door[1] - .025]) post(at, foot, doorHead)
  for (const [i, left] of [split, split + leaf].entries()) {
    const right = left + leaf
    for (const at of [left + .035, right - .035])
      slab(at - .03, at + .03, foot, doorHead - .07, .11, .15, metal)
    slab(left, right, -5.02, -4.86, .11, .16, '#8b8d8a') // Kick rail.
    const grip = i === 0 ? right - .14 : left + .14
    slab(grip - .018, grip + .018, -4.35, -3.85, .15, .18, '#b9bbb7')
    for(const at of [-4.30,-3.90])slab(grip-.015,grip+.015,at-.017,at+.017,.109,.155,metal)
  }
}

// Facilities photo 022 shows folded metal siding, a recessed window band
// and stone piers at grade. The roof steps down near z=494 in the survey.
export function morrisroe(b, { bounds: [l,t,r,d], base, h }) {
  const seam = 494, low = 3.65, w = r-l, mid = (l+r)/2
  const skin = '#64564d', sill = '#423b37', cream = '#e2d2bb'
  function wing(front, back, top) {
    const depth = back-front, z = (front+back)/2
    b.box(mid,base+(top-2)/2,z,w,top+2,depth,cream)
    b.box(mid,base+top+.04,z,w-.32,.1,depth-.32,'#b4b0a6')
    for (const s of [-1,1]) {
      face(s<0 ? l : r,z,s*Math.PI/2,depth,top)
      if (front===seam && s<0) continue
      face(mid,s<0 ? front : back,s<0 ? Math.PI : 0,w,top,back===seam && s>0)
    }
  }
  function face(x,z,yaw,len,top,hiddenBase=false) {
    const { box,pt } = facade(b,x,base,z,yaw)
    const tall = top===h
    const bays=Math.round(len/2.22), pitch=len/bays
    if (tall && yaw === -Math.PI/2) wilsonEntry(b, { pt, box }, { z, len, base })
    else if (!hiddenBase) {
      box(0,1.04,.03,len-.32,2.1,.08,sill)
      for(let i=0;i<bays;i++){
        const u=(i+.5)*pitch-len/2
        if(i%5===1) {
          box(u,.9,.1,pitch+.1,2.6,.31,'#a38b71')
          for(let j=1;j<7;j++)box(u,j*.3,.263,pitch,.025,.024,'#7e6c59')
        } else box(u,1.08,.1,pitch-.07,1.91,.065,'#2e4044')
      }
    }
    if(tall) {
      box(0,6.62,.04,len,1.49,.11,sill)
      for(let i=0;i<bays;i++)
        box((i+.5)*pitch-len/2,6.62,.14,pitch-.068,1.37,.09,'#688399')
    }
    const bands = tall ? [[hiddenBase?low:2.03,5.02,.84],[7.34,h,.39]] : [[2.03,low,.34]]
    for (const [bottom,cap,reach] of bands) {
      const width = len+2*reach, height = cap-bottom
      box(0,bottom+height/2,reach/2,width,height,reach,skin)
      const count = Math.ceil(width/.32)
      for(let i=0;i<count;i++)
        box((i+.5)*width/count-width/2,bottom+height/2,reach+.04,.051,height,.103,sill)
      if(cap===top)box(0,cap,reach/2,width+.08,.105,reach+.08,sill)
    }
    if(tall) {
      const a = len/2
      b.quad(pt(-a-.84,5.02,.84), pt(a+.84,5.02,.84),
        pt(a+.2,5.91,.2), pt(-a-.2,5.91,.2), skin)
      for(let i=-a;i<a;i+=.32)
        b.box(...pt(i,5.46,.52),.057,1.12,.091,sill,yaw,0,-.625)
    }
  }
  wing(t,seam,h)
  wing(seam,d,low)
}

// Central Plant. The old Facilities photograph (005) is the north block
// viewed from the field. Its pipes stop before the open yard.
const siding = '#927e69',
  coping = '#ddcfb7',
  sheet = '#c4c1b8'

function block(b, [l, t, r, d, y], color, cap = sheet, base = -5) {
  const x = (l + r) / 2,
    z = (t + d) / 2,
    w = r - l,
    h = d - t
  b.box(x, (y - 0.19 + base) / 2, z, w, y - 0.19 - base, h, color)
  for (const s of [-1, 1]) {
    b.box(x + (s * (w - 0.18)) / 2, y - 0.095, z, 0.18, 0.19, h, cap)
    b.box(x, y - 0.095, z + (s * (h - 0.18)) / 2, w - 0.36, 0.19, 0.18, cap)
  }
  b.box(x, y - 0.134, z, w - 0.36, 0.112, h - 0.36, '#bdbdb5')
}

function folded(b, x, z, yaw, w, base, top) {
  const { pt, box } = facade(b, x, 0, z, yaw)
  const n = Math.round(w / 0.34)
  // The folded sheet shares its bottom edge with the perimeter curb.
  for (let i = 0; i < n; i++) {
    const a = (i * w) / n - w / 2,
      c = a + (0.6 * w) / n,
      d = a + w / n
    b.quad(pt(a, base, 0), pt(c, base, 0.038), pt(c, top, 0.038), pt(a, top, 0), siding, 0.79)
    b.quad(pt(c, base, 0.038), pt(d, base, 0), pt(d, top, 0), pt(c, top, 0.038), '#847462', 0.79)
  }
  box(0, (base - 5) / 2, 0.005, w, base + 5, 0.061, '#958778')
  return { box, pt }
}

function fieldWall(b) {
  const [, , x, d, y] = wings.high,
    t = wings.head[1],
    len = d - t
  const { box } = folded(b, x, (t + d) / 2, Math.PI / 2, len, -1.89, y - 1.25)
  for (const u of [-19.49, -15.45, -4.31, -1.67, 5.19, 7.81, 16.4, 18.98]) {
    box(u, 0.8, 0.059, 1.64, 2.57, 0.088, '#453e39')
    for (let i = -3; i <= 3; i++) box(u + i * 0.22, 0.8, 0.132, 0.063, 2.56, 0.09, '#776858')
  }
  for (const v of [-0.95, -0.42, 0.08]) box(0, v, 0.242, len, 0.133, 0.143, '#b6b4ad')
  for (let i = -7; i <= 7; i++) box(i * 3.1, -0.36, 0.19, 0.082, 2.09, 0.38, '#887e73')
  for (const s of [-1, 1]) box(3.2 + s * 2.68, 1.77, 0.36, 0.24, 5.23, 0.31, '#e8d8be')
  box(3.2, 4.38, 0.36, 5.59, 0.24, 0.31, '#e8d8be')
}

function highRoof(b) {
  const peak = -216.85
  for (const [l, t, r, d, y] of [wings.high, wings.head]) {
    const x = (l + r) / 2,
      z = (t + d) / 2,
      w = r - l,
      h = d - t
    b.box(x, 0, z, w, 10.8, h, siding)
    b.box(x, 5.59, z, w, 0.38, h, '#af9a85')
    // Very shallow east and west roof planes in the survey.
    const edge = (u) => 6.43 - Math.abs(u - peak) * 0.051
    for (const [a, c] of [
      [l, Math.max(l, peak)],
      [Math.max(l, peak), r],
    ]) {
      if (c <= a) continue
      b.quad([a, edge(a), d], [c, edge(c), d], [c, edge(c), t], [a, edge(a), t], sheet)
    }
    const trim = (u, v, width, depth) => {
      b.box(u, 6.03, v, width, 1.39, depth, coping)
      b.box(u, y - 0.035, v, width + 0.02, 0.07, depth + 0.02, '#eee5ce')
    }
    for (const s of [-1, 1]) trim(x + s * (w / 2 - 0.102), z, 0.243, h)
    if (t === wings.head[1]) trim(x, t + 0.101, w, 0.24)
    else {
      trim(x, d - 0.102, w, 0.24)
      trim((l + wings.head[0]) / 2, t + 0.102, wings.head[0] - l, 0.24)
    }
  }
  fieldWall(b)
  folded(b, wings.head[2] - 5.355, wings.head[1], Math.PI, 10.71, -1.09, 5.52)
  folded(b, wings.high[0], 282.115, -Math.PI / 2, 39.59, -1.21, 5.52)
  for (const [l, t, r, d, y] of hatches) {
    const x = (l + r) / 2,
      z = (t + d) / 2,
      w = r - l,
      h = d - t
    const eave = y - 0.57
    b.box(x, (eave + 5.83) / 2, z, w, eave - 5.83, h, '#51483f')
    for (const s of [-1, 1]) {
      b.box(
        x + (s * w) / 4,
        y - 0.284,
        z,
        Math.hypot(w / 2, 0.5),
        0.083,
        h + 0.18,
        '#905c4d',
        0,
        -s * Math.atan2(0.5, w / 2),
      )
      for (const [u, v] of [
        [l, eave],
        [r, eave],
        [x, eave + 0.51],
      ])
        b.vertex(u, v, z + (s * h) / 2, '#72473a')
    }
  }
}

export function centralPlant(b) {
  highRoof(b)
  for (const section of [
    wings.north,
    wings.link,
    wings.side,
    wings.annex,
    wings.return,
    wings.east,
    wings.low,
  ])
    block(b, section, '#b5a48f', coping)
  block(b, wings.middle, siding)
  for (const [l, t, r, d, y] of housings) {
    block(b, [l, t, r, d, y], '#b7b2a3', '#d7d4ca', 3.76)
    const n = Math.round(d - t)
    for (let i = 0; i < n; i++)
      b.box(
        l - 0.026,
        (y + 3.82) / 2,
        t + ((i + 0.5) * (d - t)) / n,
        0.074,
        y - 4.1,
        0.112,
        '#8f8b82',
      )
  }
  // Low screened setbacks, visible from Wilson.
  for (const [l, t, r, d, y] of [wings.screen, wings.yard, wings.south]) {
    const w = r - l,
      h = d - t,
      x = (l + r) / 2,
      z = (t + d) / 2
    b.box(x, -3.03, z, w, 2.21, h, '#7e7e76')
    b.box(x, -1.99, z, w, 0.23, h, '#95928a')
    for (const s of [-1, 1]) {
      b.box(x + (s * (w - 0.15)) / 2, (y - 5) / 2, z, 0.15, y + 5, h, '#867762')
      b.box(x, (y - 5) / 2, z + (s * (h - 0.15)) / 2, w - 0.28, y + 5, 0.15, '#94836f')
    }
    for (let i = 0; i < h - 1; i += 2.83)
      b.box(l, (y - 4) / 2, t + 0.17 + i, 0.21, y + 4, 0.128, '#b6a48c')
  }
  coolingTowers(b)
}

// One broad crown in the fork of the Wilson path. Height from B23,
// position estimated from the 2018 west view and the campus planting bed.
export function morrisroeTree(trees,shade) {
  const x=-236.43, z=471.88
  trees.push([x,z,3,10.52,0,0,false,1.18])
  shade(x,z,4.1,'#352b2270','#382e230c')
}

export function morrisroeBed(b,ground) {
  // Short fieldstone edging along the two actual Y-shaped bed lines.
  // The triangular island itself stays open to existing diagonal routes.
  for(const path of [
    [[-236.94,464.64],[-233.27,467.77],[-230.14,467.77]],
    [[-236.76,477.91],[-233.25,473.88],[-230.13,473.89]]
  ])for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[u,v]=path[i]
    const length=Math.hypot(u-x,v-z), turn=Math.atan2(z-v,u-x)
    const count=Math.ceil(length/.42),width=length/count
    for(let j=0;j<count;j++){
      const t=(j+.5)/count, a=x+(u-x)*t, c=z+(v-z)*t
      const y=ground(a,c), h=.355+.024*Math.sin(13*a+c)
      b.box(a,y+h/2-.073,c,width-.004,h+.146,.205,j%2?'#c5ad8d':'#b09d81',turn)
      b.contacts?.box(a,c,width,.205,turn,y-.146,y+h)
    }
  }
}
