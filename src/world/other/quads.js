import { libraryLettering } from '../fairchild/fairchildExterior'
export { fairchild } from '../fairchild/fairchildExterior'
import { garageFront } from '../athletics/p3'
import { marker } from '../athletics/parkingDrive'
import { poolParasols } from '../grounds/poolParasols'
import { mallArcade } from '../hall/mall'
import { haleLetters } from '../hall/haleBust'
import { hallSteps } from '../hall/hallSteps'
import { facade } from '../kit/campus'
import { kelloggFace } from '../throop/throopClock'
const stone = '#cfbb9c',
  ink = '#3a3936'
const { PI } = Math

export function kellogg(b, o, ground) {
  const {base:y,h}=o, white='#eee4d7', trim='#d5c5b1', bronze='#334949'
  // Build the front 40 cm around the stair window. Its deep reveal is
  // visible from above and below the stair, with no trim out over the rail.
  const threshold = ground(6.04,127.47)
  b.box(14.74,y+h/2-1.6,135.68,22.42,h+3.2,15.14,white)
  const wall = (left,right,bottom,top) =>
    b.box((left+right)/2,(bottom+top)/2,127.91,right-left,top-bottom,.4,white)
  const bottom=y-3.2, top=y+h
  wall(3.53,7.425,bottom,top)
  wall(8.575,25.95,bottom,top)
  wall(7.425,8.575,bottom,threshold+.8)
  wall(7.425,8.575,threshold+1.95,top)
  for(const [v,w,H,c] of [[h-.46,.48,.19,'#b9b3a7'],[h-.28,.65,.18,trim],[h-.08,.26,.16,white]])
    b.box(14.74,y+v,135.48,22.42+w,H,15.54+w,c)
  // Solid walls above the brick walk and on the rear elevation.
  for(const d of [-1,1]){
    const face=facade(b,14.74,y,135.48+d*7.77,d>0?0:PI)
    const columns = d < 0 ? [-10.31,-5.15,0,5.15,10.31] : [-10.31,-3,3,10.31]
    for(const u of columns){
      face.box(u,h/2-.7,.12,1.1,h+1.4,.27,white)
      if(d<0) {
        face.box(u,h-.28,.2,1.25,.71,.34,white)
        face.box(u,h-.67,.22,1.19,.16,.39,trim)
        for(let j=0;j<3;j++)
          face.box(u,h-.9-j*.167,.28,.76-j*.2,.17,.16,trim)
      }
    }
    if(d<0) {
      for(const u of [-9.49,-5.97])face.box(u,9.37,.032,.075,6.04,.079,trim)
      for(const v of [6.35,12.39])face.box(-7.73,v,.038,3.61,.066,.079,trim)
      face.box(-7.73,5.1,.07,.64,.13,.15,trim)
      kelloggFace(b)
      // Facilities places a door at the other end of this wall, where
      // the brick walk sits nearly two metres above the east terrace.
      // The width, finish and glazing on this face are estimates.
      const a=8.7, sill=threshold-y
      face.box(a,sill+1.11,.07,1.23,2.28,.18,trim)
      // Red wood leaf: stiles and rails around two amber lights over a
      // recessed square panel.
      for(const s of [-1,1])face.box(a+s*.445,sill+1.1,.185,.14,2.18,.08,'#854324')
      for(const [v,H] of [[.105,.19],[1.025,.15],[1.585,.05],[2.13,.12]])
        face.box(a,sill+v,.185,.75,H,.08,'#854324')
      for(const v of [1.33,1.84])face.box(a,sill+v,.175,.75,.46,.02,'#c08a3e')
      face.box(a,sill+.575,.165,.75,.75,.03,'#6f371f')
      face.box(a-.446,sill+1.025,.248,.052,.325,.108,'#9c815b')
      face.box(a,sill-.03,.176,1.24,.095,.36,stone)
      // The ground falls here. Set the sash from the door sill.
      for (const s of [-1,1]) face.box(6.74+s*.528,sill+1.375,-.304,.094,1.15,.09,bronze)
      for (const v of [.85,1.90]) face.box(6.74,sill+v,-.304,.966,.1,.09,bronze)
      face.box(6.74,sill+1.375,-.34,.96,.95,.02,'#202a2d')
      face.box(6.74,sill+1.375,-.31,.048,.95,.05,bronze)
    }
    for(const v of [4.12,h-.65])face.box(0,v,.14,22.6,.1,.36,trim)
  }
  const {box,pt}=facade(b,25.95,y,135.48,PI/2)
  for(const d of [-1,1]){
    box(d*6.46,h/2-.5,.16,2.47,h+1.12,.36,white)
    box(d*6.46,h-.47,.31,2.64,.25,.46,trim)
    box(d*4.89,9.52,.04,.072,5.36,.1,trim)
  }
  for(const v of [4.12,6.82,12.21])box(0,v,.06,10.53,.097,.14,trim)
  for(const u of [-3,0,3]){
    box(u,5.86,.054,.24,.76,.12,'#998c78')
    box(u,6.15,.12,.23,.09,.08,'#655847')
  }
  // The east path ends left of the bronze tablet.
  const u=-3.12, sill=ground(26.49,138.6)-y
  const oak='#60442e'
  box(u,sill-.019,.434,1.895,.124,.36,stone)
  box(u,1.32,.17,2.24,3.25,.36,trim)
  box(u,1.23,.35,1.91,3.01,.12,white)
  for(const d of [-1,1]){
    const c=u+d*.41
    // The paired east leaves have dark wood below divided lights.
    box(c,(sill+2.56)/2,.435,.813,2.53-sill,.082,oak)
    box(c,sill+.25,.477,.626,.288,.025,'#483125')
    box(c,1.41,.478,.661,2.02,.036,'#242d32')
    box(c,1.41,.501,.031,2.05,.044,oak)
    for(const v of [.91,1.41,1.91])box(c,v,.505,.677,.032,.041,oak)
    box(u+d*.066,1,.541,.036,.33,.137,'#aa895d')
    box(u+d*1.45,2.48,.25,.17,.47,.28,ink)
    box(u+d*1.45,2.51,.4,.112,.3,.04,'#ffedc7')
    box(d*1.1,4.12,.18,.37,.95,.36,trim)
    box(d*1.1,4.64,.24,.59,.13,.5,white)
  }
  box(0,3.71,.21,1.03,1.37,.23,bronze)
  box(0,3.71,.33,.89,1.23,.06,'#46635e')
  for(let j=0;j<24;j++){
    const arc=(k,r,v,a)=>pt(r*Math.cos(k*PI/24),v+a*Math.sin(k*PI/24),.34)
    for(const [r,v,a,t,c] of [[.48,4.39,.44,.44,bronze],[1.44,4.67,.58,.14,trim],[1.49,4.84,.54,.06,white]])
      b.quad(arc(j+1,r-t,v,a-t),arc(j,r-t,v,a-t),arc(j,r,v,a),arc(j+1,r,v,a),c,.83)
  }
}

export function campusEntrances(b, ground, sign) {
  for(const [j,text] of ['KELLOGG','RADIATION','LABORATORY'].entries())
    sign(26.26,135.48,3.44-j*.17-ground(26.26,135.48),.84,text,PI/2,null,'#c2b48e',.16)
  mallArcade(b)
  haleLetters(sign,ground)
  poolParasols(b, ground)
  libraryLettering(sign,ground)
  // California Avenue garage is below North Field. Only its headwall,
  // mouth and descending retaining walls stand above the turf.
  garageFront(b, ground)
  sign(...marker,.82,.48,parkingPlate,PI,'#f4f4f0','#292a2b',1.64)
}

// North-facing white marker beside the tennis walk. Draw in millimetres
// so the disk stays round on the tall, narrow sign texture.
function parkingPlate(ctx,w,h) {
  ctx.scale(w/480,h/1640)
  ctx.fillStyle='#be654b'
  ctx.beginPath()
  ctx.arc(151,299,243,0,2*PI)
  ctx.fill()
  ctx.fillStyle='#faf9f5'
  ctx.font='bold 421px sans-serif'
  ctx.fillText('P',152,304,303)
  ctx.fillStyle='#202125'
  ctx.font='italic 80px sans-serif'
  ctx.fillText('Parking',283,499,308)
  ctx.fillText('Garage',283,590,308)
  ctx.font='italic 88px sans-serif'
  ctx.fillText('3',209,687,95)
  ctx.strokeStyle=ctx.fillStyle
  ctx.lineWidth=31
  ctx.beginPath()
  ctx.moveTo(300,827)
  ctx.lineTo(452,827)
  ctx.moveTo(381,751)
  ctx.lineTo(455,827)
  ctx.lineTo(381,903)
  ctx.stroke()
  ctx.font='bold 57px sans-serif'
  ctx.fillText('PAY STATION',240,1012,388)
}
