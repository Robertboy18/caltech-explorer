import { facade } from './campus'
import { coolingTowers } from './cooling'
import { hatches, housings, wings } from './utilityPlan'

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
    if (!hiddenBase) {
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
