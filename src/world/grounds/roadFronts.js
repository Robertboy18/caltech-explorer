import { engineeringStair, engineeringWalk } from '../engineering/engineeringStair'
import { IcosahedronGeometry } from 'three'
import { chenMarker, chenMarkerBarrier } from '../wilson/wilsonMarkers'

const hedgeCrown = new IcosahedronGeometry(1,0)
// Positions in campus metres. Wall heights, planting and bay spacing are
// estimates from road panoramas, independent of the surveyed building bounds.
const limestone='#e5dac5', concrete='#b9b5a9', metal='#34393b'
const walls=[
  // California at Synchrotron, with separate drive and pedestrian openings.
  [129,186,140,186,1.04],[140,186,140,180,1.04],
  [149,186,152,186,1.04],[149,186,149,180,1.04],
  // South Mudd terrace.
  [-211,186,-193,186,.68],[-189,186,-177,186,.68],
  // Wilson service court and Del Mar garden.
  [-237,-296,-215,-296,2.85],
  [-148,-349,-121,-349,.68],
  [-184.36,-349,-148,-349,2],[-184.36,-349,-184.44,-343.76,2],
  // The gate wall starts at the fence return south of the stairwell.
  [-58.6,287.28,-58.6,304,1.15],[-58.6,309,-58.6,353,1.15],
]
// Same paved limits on the terrain, map and planting mask.
export const roadWalks=[
  // Front paths across the west-side lawns. Tie the new porches into
  // the mapped pavement and leave the door swings free of shrubs.
  [-274.4,75.91,18.3,1.56],[-271.77,99.93,13.9,1.64],
  [-269.5,126.27,11.6,1.58],[-269.71,150.51,4.65,1.62],
  [-269,174.22,2.6,1.67],
  [208.7,-120.6,9.85,5.7],[204.1,-56.7,6.7,7.4],
  [235,-50,15.5,3.6],[235,-113,17.6,2.8],
  [98,-34.1,6.72,6.1],
  [-125.1,-89.7,6.85,15],[-116.4,-95.1,3,17.1],
  // Wilson to the Alles steps and the Kerckhoff side door.
  [-237.6,40.7,25,2.6],[-225.2,63.4,12,2.2],[-217.4,58.8,2.5,8.9],
  // South Mudd passage and the two former triangular beds.
  [-224.8,161.54,8.8,1.5],[29.9,153,4.3,5.5],
  // Paving under the Noyes canopy and out to the service drive.
  [-138,-113.2,22.4,5.5],[-134.2,-119,2.4,6],[-151,-118,2.6,5.3],
  [140.2,177,8.6,12],[152.2,178,4.5,11],[-193,181.5,4,8.55],
  [-240,-295.8,21,8.6],
  [-213,-278,34,8],[-231,180.28,12,3.8],
]
export function frontageBarrier(x,z,h,pad,ground){
  return chenMarkerBarrier(x,z,h,pad,ground) || otherFrontages(x,z,h,pad)
}

// Keep the old exclusion in the deterministic planting sequence. The
// planted strip is dressed separately after those slots have been sampled.
export function seedFrontage(x,z) {
  return (x+235)**2 + Math.max(0, Math.abs(z+342)-4)**2 < .74**2 ||
    otherFrontages(x,z,0,.55)
}

function otherFrontages(x,z,h,pad){
  // Keep the raised terrace accessible from the two lateral flights.
  if(h<2.7 && Math.abs(x+43.78)<pad+.1 && Math.abs(z-36.23)<7+pad)return true
  // Nothing here is taller than the Wilson service court wall.
  if(h>2.85)return false
  if(h<1.3 && Math.abs(x+196)<11+pad && Math.abs(z+272.25)<1.65+pad)return true
  if(h<2.41 && Math.abs(x+235)<1.9+pad && Math.abs(z+303)<1.8+pad)return true
  // Indexed, not destructured: this runs several times a frame.
  for(let i=0;i<walls.length;i++){
    const wall=walls[i],a=wall[0],c=wall[1]
    if(h>wall[4])continue
    const dx=wall[2]-a,dz=wall[3]-c
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)))
    if((x-a-t*dx)**2+(z-c-t*dz)**2<(pad+.19)**2)return true
  }
  return false
}

// Estimated from Wilson looking east. Broad Walk runs between the groups at z=-263.
export const wilsonPalms = [-233.5,-228,-222.5].flatMap((x,i) =>
  [-277,-272,-267,-259,-254.5,-250].map((z,j) =>
    [x,z,8.4 + ((i*7+j*3)%11)*.21]))
export const palmCourt = (x,z) => x>-236 && x<-220 && z>-279 && z<-248

export function roadsideTrees(trees){
  const add=(x,z,k,h)=>{
    if(!trees.some(([a,c,type])=>type===k && (a-x)**2+(c-z)**2<5))
      trees.push([x,z,k,h])
  }
  for(const [x,z,h] of [[-194,189.05,15],[292.9,-6.5,24.85],[304,2,16],[352,65,15],[351,73,16]])
    add(x,z,1,h)
  // Wilson parkway palms at their mapped trunks, with crown heights
  // from LA-B23. Only a low fan projects from the north bed in the film.
  for(const [x,z,h] of [[-255.54,83.56,22.9],[-255.46,101.43,23.6],
    [-255.31,129.16,23.5],[-255,148.02,23.7],[-238.86,147.52,21.8],[-244.5,83.14,1.64]])
    add(x,z,1,h)
  for(const [x,z,h] of wilsonPalms) add(x,z,1,h)
  for(const [x,z,h] of [
    [137,184,7],[150.6,183,8],[-185,189.05,9],
    [-242.1,-290,14],[-242.4,-307,13],[-121,-345,7],
    [-48,-310,13],[-48,-327,10],[-43,-296,12],
    [-175,-269,7],[-214,-268,9],[216,-199,11],
    [300,-1,7],[293.4,1,6],[353,81,11],[351,94,13],[350,103,9],
    [105,311,12],[96,303,11],[87,321,10],[95,326,9]
  ]) add(x,z,0,h)
  for(const z of [281,290,299,312,322,334,345]) add(-55,z,0,8+Math.sin(z))
}

export function roadFronts(b,g){
  chenMarker(b,g)
  for(const [a,c,u,v,h] of walls){
    if(c===-296){
      const top=g(-230,c)+h
      for(let i=0;i<6;i++) b.box((a+u)/2,top-.29-i*.58,c,u-a,.574,.46,limestone)
      continue
    }
    const length=Math.hypot(u-a,v-c),n=Math.ceil(length/2),angle=Math.atan2(c-v,u-a)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a+t*(u-a),z=c+t*(v-c),top=g(x,z)+h
      b.box(x,top-h/2-.3,z,length/n+.02,h+.6,.34,limestone,angle)
      b.box(x,top,z,length/n+.03,.08,.39,concrete,angle)
    }
  }
  function hedge(a,c,u,v,h,d=1){
    const n=Math.ceil(Math.hypot(u-a,v-c)/.55)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a+t*(u-a),z=c+t*(v-c),y=g(x,z)
      const r=Math.sin(i*47+a)
      const angle=Math.atan2(c-v,u-a)
      b.shape(hedgeCrown,x,y+h*.45,z,.58,h*(.61+.045*r),d*.56,
        r>0?'#3b522f':'#475e33',angle,.12*r)
      for(const s of [-1,1]){
        const reach=s*d*.27
        b.steps?.shrubs?.push([x+reach*Math.sin(angle),y,z+reach*Math.cos(angle),h*1.14+.065*r,.92])
      }
    }
  }
  for(const [x,z,span,h] of [[-270.1,76.69,6,.91],[-269.31,100.75,4.9,.65],
    [-268.24,127.06,5.94,.69],[-267.71,151.32,4.75,.93]]){
    for(const s of [-1,1])hedge(x,z+1.65*s,x,z+s*span,h,.84)
  }
  hedge(-50,-332,-50,-301,1.1)
  hedge(-50,-298,-50,-285,1.1)
  hedge(-209,186.8,-193,186.8,.52)
  hedge(-189,186.8,-178,186.8,.52)
  hedge(358.5,69,358.5,91,1.86,1.35)
  hedge(150,184,151.5,184,1.36,1.6)
  hedge(305,-4,319,-4,.76)
  hedge(207.39,-186.9,207.39,-177,.86)
  hedge(90,325,102,321,1.23)
  // Open sliding gate behind the California wall.
  for(const x of [140,149]) b.box(x,g(x,186)+.57,186,.61,1.37,.61,limestone)
  for(let i=0;i<21;i++) b.box(136+i*.2,g(140,185)+.64,185.45,.045,1.17,.06,metal)
  for(const v of [.15,1.09]) b.box(138,g(140,185)+v,185.45,4.1,.07,.07,metal)
  // Wilson utility enclosure.
  b.box(-235,g(-235,-303)+1.16,-303,3.8,2.5,3.6,'#989b92')
  const wy=g(-235,-303)
  b.box(-236.94,wy+1.05,-303,.1,2.1,1.23,metal)
  b.box(-237,wy+1.04,-303,.05,2.05,1.12,'#73797a')
  b.box(-237.07,wy+1,-302.56,.11,.06,.19,concrete)
  engineeringStair(b,g)
  engineeringWalk(b,g)
}

// The service drive faces east. The south end facing California has a
// single large screen. Bay pitches and grille repeats estimated from the
// 2019 east corner photograph and Facilities 049.
export function roadFacade(o, len, box, pos, ground, plane, b) {
  if (o.code !== '049') return false
  const [x, , z] = pos(len / 2, 0, 0)
  const trim = '#e8ddc2',
    recess = '#938677',
    plaster = '#d4c7ab'
  const floorAt = (u) => {
    const [px, , pz] = pos(u, 0, 0.26)
    return ground(px, pz) - o.base
  }
  function grille(u, v, w, h, m, n) {
    plane(u - w / 2 - 0.09, v - 0.08, w + 0.18, h + 0.19, 0.055, trim)
    plane(u - w / 2 - 0.028, v - 0.02, w + 0.056, h + 0.055, 0.08, '#76695a')
    plane(u - w / 2, v, w, h, 0.104, '#493f33')
    b.fine(() => {
      const du = w / m,
        dv = h / n,
        r = 0.044
      for (let i = 0; i < m; i++)
        for (let j = 0; j < n; j++) {
          const a = u - w / 2 + i * du,
            l = v + j * dv,
            d = a + du,
            t = l + dv
          b.quad(
            pos(a, l, 0.127),
            pos(a + r, l, 0.127),
            pos(d, t, 0.127),
            pos(d - r, t, 0.127),
            limestone,
          )
          b.quad(
            pos(d - r, l, 0.127),
            pos(d, l, 0.127),
            pos(a + r, t, 0.127),
            pos(a, t, 0.127),
            limestone,
          )
        }
    })
  }
  if (x > 139 && len > 45) {
    const pitch = (len - 6) / 8
    const sill = floorAt(3 + pitch / 2) + 4.96
    for (let i = 0; i <= 8; i++) {
      const u = 3 + i * pitch,
        base = floorAt(u) - 0.6
      box(u, (base + o.h) / 2, 0.76, o.h - base, 0.117, 0.31, '#e1d4b8')
      if (i === 8) continue
      const w = pitch - 0.76,
        c = u + pitch / 2
      const bottom = floorAt(c)
      const lip = o.h - 1.57
      plane(u + 0.38, sill, w, lip - sill, 0.024, plaster)
      plane(u + 0.38, lip - 0.74, w, 0.74, 0.044, recess)
      for (const [v, h] of [
        [sill - 0.07, 0.17],
        [lip - 0.84, 0.09],
        [lip - 0.12, 0.19],
      ])
        box(c, v, w, h, 0.131, 0.242, trim)
      for (let j = -1; j <= 1; j++) grille(c + j * 1.54, lip + 0.32, 0.95, 0.97, 2, 2)
      if (i !== 0) continue
      for (const offset of [-2.46, 2.28]) plane(c + offset, bottom, 0.18, 4.2, 0.087, '#695849')
      plane(c - 2.46, bottom + 4.2, 4.92, 0.18, 0.087, '#695849')
      for (const dir of [-1, 1])
        box(c + dir * 2.435, bottom + 2.19, 0.156, 4.38, 0.125, 0.245, trim)
      plane(c - 2.28, bottom, 4.56, 4.2, 0.119, '#968575')
      box(c, bottom + 4.44, w, 0.17, 0.24, 0.43, trim)
      b.fine(() => {
        for (let j = 1; j < 23; j++)
          plane(c - 2.28, bottom + j * 0.18, 4.56, 0.021, 0.142, '#685c51')
        plane(c - 0.35, bottom + 1.24, 0.7, 0.44, 0.166, '#983e30')
        box(c, bottom + 5.41, 0.055, 0.88, 0.15, 0.054, metal)
        box(c, bottom + 5.84, 0.07, 0.075, 0.49, 0.78, metal)
        box(c, bottom + 5.79, 0.43, 0.17, 0.83, 0.25, '#727775')
      })
    }
    for (const u of [1.53, len - 1.53]) grille(u, o.h - 2.11, 1, 1.53, 2, 3)
    return true
  }
  if (z > 175 && len > 2.9 && x > 123 && x < 139) {
    if (len > 8) {
      const w = len - 2.6
      grille(len / 2, o.h - 9.76, w, 8.35, 14, 16)
      for (const dir of [-1, 1])
        box(len / 2 + dir * (w / 2 + 0.118), o.h - 5.58, 0.19, 8.65, 0.098, 0.27, trim)
      for (const v of [o.h - 10.01, o.h - 1.14]) box(len / 2, v, w + 0.57, 0.16, 0.13, 0.25, trim)
    } else grille(len / 2, o.h - 2.11, 0.96, 1.53, 2, 3)
    const band = ground(131.43, 176.55) - o.base + 1.22
    box(len / 2, band, len, 0.21, 0.084, 0.18, trim)
    if (len > 8)
      for (const edge of [0.075, len - 0.075]) box(edge, band, 0.15, 0.21, 0.323, 0.32, trim)
    return true
  }
  return false
}
