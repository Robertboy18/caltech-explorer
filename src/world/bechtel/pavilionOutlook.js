// Only silhouettes, major openings and the sheltered entrance are needed
// beyond the glazed wall. Reuse the building axes and room material batches.
import { ExtrudeGeometry, Shape, ShapeGeometry } from 'three'
import { fromCampus, pavilion, gate, gateWalls, gateBeds, gateLamps, gatePaving, hallRoof } from './pavilionPlan'
import { mooreDeck, mooreEave } from '../moore/mooreRoof'
import { mooreArcade, mooreTrees } from '../moore/mooreWalk'

const yaw = -Math.PI / 2 - pavilion.angle
const paint = '#dfd2bb', pier = '#e7d8bf', shade = '#6b6260', dark = '#333639'

// The inner edge meets the slanted glass. The fascia runs straight along
// Moore Walk and around the west corner, as on the exterior shell.
export function porchSoffit(k) {
  const [west, east, , north, corner] = hallRoof.map(([x,z]) => fromCampus(x,z))
  const path = new Shape()
  path.moveTo(-k.w, -k.d)
  path.lineTo(-k.w, east[1])
  path.lineTo(...east)
  path.lineTo(...west)
  path.lineTo(...corner)
  path.lineTo(...north)
  path.lineTo(north[0], -k.d)
  path.closePath()
  const underside = new ShapeGeometry(path).rotateX(Math.PI / 2)
  k.profile('South eave', 'wood', underside)(0, 3.87, 0, '#b67c4d')
}

function archProfile() {
  const half = mooreArcade.pitch / 2
  const shape = new Shape()
  shape.moveTo(-half,4.56)
  shape.lineTo(-half,2.22)
  for (let i = 0; i <= 12; i++) {
    const t = i * Math.PI / 12
    shape.lineTo(-1.62 * Math.cos(t),2.22 + 1.62 * Math.sin(t))
  }
  shape.lineTo(half,2.22)
  shape.lineTo(half,4.56)
  shape.closePath()
  return new ExtrudeGeometry(shape,{depth:.7,bevelEnabled:false}).translate(0,0,-.35)
}

function laboratory(k, site) {
  // Two projecting wings frame a recessed court at the centre of Moore.
  for (const [x,z,w,count] of [[32.32,-243.59,19.94,5], [79.39,-243.65,19.94,5],
    [55.88,-227.34,26.67,8]]) {
    const f = site(x,z)
    const rear = count === 8
    const h = mooreDeck - mooreArcade.base
    const top = rear ? h + mooreEave : h
    f(0,top/2,.42,w,top,.89,paint)
    f(0,h-.32,-.06,w,.37,.2,'#b2a691')
    f(0,top,-.05,w,.18,.3,rear ? '#984e38' : pier)
    if (rear) {
      f(0,h+.16,-.16,w,.24,.51,pier)
      for (const u of [-9.36,-3.12,3.12,9.36]) f(u,h+1.3,-.065,4.44,1.82,.11,shade)
    } else {
      // Only the side facing into the court is visible from the walk.
      const face = (x>55?-1:1)*(w/2-.37)
      f(face,h/2,13,.68,h,25.6,paint)
      for (let i=1;i<5;i++) for (const y of [5.56,10.32])
        f(face+(x > 55 ? -.4 : .4),y,i*3.44,.18,1.75,1.48,shade)
    }
    for (let i=0;i<count;i++) {
      const u=((i+.5)/count-.5)*w
      for (const h of rear ? [5.9,10.28] : [1.81,5.56,10.32]) {
        const narrow=h>9 && i>1 && i<6
        const lit=(i+Math.floor(h)+Math.round(x))%7===2
        f(u, rear && !narrow && h>9 ? 10.59 : h, -.09, rear ? (narrow ? .9 : .84) : 1.75,
          rear ? (narrow ? 2.1 : .84) : 1.8,.12,
          lit?'#fec589':'#45525a',lit?'light':'matte')
      }
    }
  }
  const {left,axis,pitch,bays,deck,rim} = mooreArcade
  const arch = k.profile('Moore arch','matte',archProfile())
  for (let i=0;i<bays;i++) {
    const [x,z]=fromCampus(left + (i+.5)*pitch,axis-2)
    arch(x,0,z,pier,yaw)
  }
  const row=site(left,axis-2)
  for (let i=0;i<=bays;i++) {
    row(i*pitch,1.02,0,.76,2.4,.7,paint)
    row(i*pitch,2.15,-.03,.95,.15,.92,pier)
  }
  row(pitch*bays/2,deck-.11,2,pitch*bays+.76,.22,4.67,pier)
  row(pitch*bays/2,(deck+rim)/2,0,pitch*bays+.76,rim-deck,.69,pier)
  // The western half of the glass Annenberg elevation is east of the arcade.
  const face=site(121.56,-244.76)
  face(0,5.54,.25,31.43,11.6,.5,'#627a88')
  for(let i=-6;i<=6;i++) face(i*2.53,5.6,-.08,.13,11.53,.19,'#374650')
  for(const y of [3.75,7.56,11.31]) face(0,y,-.08,31.43,.112,.18,'#3a4651')
}

export function southView(k) {
  function site(x,z) {
    return k.fixture(...fromCampus(x,z),yaw).box
  }
  laboratory(k,site)
  // The near entrance is seen from behind through the westernmost pair
  // of glazed doors. Use a single panel group for the dark sidelights.
  const door=site(gate.x,gate.z)
  door(0,1.325,0,4.74,2.71,.12,'#495358')
  door(0,3.26,0,4.74,1.18,.22,'#9a633f')
  for(const u of [-2.3,-1.125,0,1.125,2.3])
    door(u,1.3,-.07,.064,2.65,.066,dark)
  for (const v of [.34,2.18,2.61]) door(0,v,-.069,4.73,.052,.06,dark)
  for (const s of [-1,1]) {
    const u = 2.73 * s
    door(u,1.85,-1.39,.82,4.02,3.09,'#a56a40')
    for (let i=0;i<10;i++) door(u,1.91,-2.8+i*.29,.83,3.89,.018,'#7f4c32')
    door(s*.153,1.08,-.14,.04,.39,.051,'#9a9c99')
  }
  // The planted apron slopes down toward the brick strip. It is flat
  // in the room's landscape pass to keep its shadow texture aligned.
  for (const [x,z,w,d] of gateWalls) site(x,z)(0,.19,0,w,.49,d,pier)
  for (const [x,z,w,d] of gateBeds) site(x,z)(0,.13,0,w,.29,d,'#806847')
  for (const [x,z] of gateLamps) site(x,z)(0,.35,0,.17,.76,.17,dark)
}

export function southWalk(c) {
  c.fillStyle='#a8b181'
  c.fillRect(10,-277,145,37)
  c.fillStyle='#b28570'
  c.fillRect(16,-266.48,138,9.21)
  c.fillStyle='#dccbb3'
  c.fillRect(54.2,-257.27,4.14,30.12)
  c.fillRect(18,-248.57,76.7,4.66)
  c.fillRect(93,-257.27,5.53,16)
  c.fillRect(57.5,-279.96,44.5,4.66)
  c.fillStyle='#e4d6c3'
  c.fillRect(57.7,-286.52,40,6.56)
  gatePaving(c)
  c.fillStyle='#58432949'
  for (let x=58;x<97.5;x+=1.68) c.fillRect(x,-286.5,.11,11.15)
  for (let z=-285.4;z<-275.4;z+=1.68) c.fillRect(57.7,z,39.98,.11)
  c.fillStyle='#45301d45'
  c.fillRect(57.5,-284.45,38.4,6.94)
  for (const [x,z,w,d] of gateWalls) c.fillRect(x-w/2-.17,z-d/2-.23,w+.56,d+.46)
  c.fillRect(18,-248.84,76.7,4.76)
  c.fillStyle='#86734d'
  for(const [x,z] of mooreTrees) c.fillRect(x-.52,z-.52,1.04,1.04)
}
