import { libraryColumns, libraryPots, sideGlass } from './averyThreshold'

// LA B23 elevations are relative to the campus datum. The low roofs
// return around three sides of the terrace. Over the open gate, the
// north walk has a ridge instead of continuing up to a second storey.
const clay='#974d39', lip='#723c31', plaster='#f4ede0'
const head=6.925

export function courtCovers(b,ground) {
  // Spill on the upper deck, baked into the existing night light map.
  // Keep the three throws below the soffit and clear of the open stairs.
  if(b.fixtures) for(const side of [-1,0,1]){
    const x=171.34, z=-289.46+side*sideGlass.offset
    b.fixtures.push([x,ground(x,z)+1.74,z,1.86,side ? .19 : .28])
  }
  const solids = b.steps?.solids
  // In local coordinates the low edge faces +z. Render each course once
  // but sample the sloping contact about every 40 cm across its depth.
  function cover(x,z,span,depth,tilt,yaw,beam=true) {
    const pitch=Math.atan2(tilt,depth), length=Math.hypot(tilt,depth)
    const start=7.18, center=start+tilt/2, dx=Math.sin(yaw), dz=Math.cos(yaw)
    b.box(x,center,z,span,.12,length,clay,yaw,0,pitch)
    b.box(x,center-.124,z,span,.158,length-.05,plaster,yaw,0,pitch)
    const out=depth/2
    b.box(x+dx*out,start-.02,z+dz*out,span,.115,.103,lip,yaw)
    if(beam) b.box(x+dx*(out-.24),start-.216,z+dz*(out-.24),span,.185,.273,plaster,yaw)
    const slices=Math.ceil(depth/.42)
    for(let i=0; i<slices; i++){
      const f=(i+.5)/slices, at=(.5-f)*depth, h=start+f*tilt
      solids?.box(x+dx*at,z+dz*at,span,depth/slices,yaw,h-(i || !beam ? .27 : .37),h+.125)
    }
  }
  cover(147.09,-285.83,16.36,1.82,.47,Math.PI/2)
  cover(154.03,-297.85,10.7,4.54,1.08,0)
  cover(166.64,-296.715,14.52,2.27,.54,0)
  cover(166.64,-298.985,14.52,2.27,.54,Math.PI,false)
  cover(170.56,-289.26,12.64,3.32,.81,-Math.PI/2)
  // At the elbows the transverse eave is lower than the head of
  // the east walk. Return the plaster up to its slope.
  function closeEnd(x,z,rise,run,alongX) {
    if(!solids) return
    const count=Math.ceil(Math.abs(run)/.42), span=run/count
    for(let i=0;i<count;i++){
      const at=span*(i+.5), width=Math.abs(span)
      solids.box(x+(alongX?at:0),z+(alongX?0:at),alongX?width:.08,
        alongX ? .08 : width,0,7.045,7.045+rise*(i+1)/count)
    }
  }
  for(const z of [-295.58,-282.94]){
    const toe=[168.9,7.045,z], heel=[172.21,7.045,z], peak=[172.21,7.94,z]
    if(z< -290) b.quad(toe,heel,peak,toe,plaster)
    else b.quad(toe,peak,heel,toe,plaster)
    closeEnd(168.9,z,.895,3.31,true)
  }
  // Close the two ends of the ridge over the iron gate.
  for(const [x,s] of [[159.38,1],[173.9,-1]]) {
    const tip=[x,7.72,-297.85]
    b.quad([x,7.10,-297.85-2.27*s],[x,7.10,-297.85+2.27*s],tip,tip,plaster)
    for(const d of [-2.27,2.27]) closeEnd(x,-297.85+d,.675,-d,false)
  }
  b.box(166.64,7.746,-297.85,14.61,.126,.19,'#a45742')

  // The 2024 walk shows each pair on ONE masonry pedestal. Finish the
  // shafts at a common cap. Keep the slim west aisle clear of the bases.
  function pair(x,z,alongZ) {
    const w=alongZ ? .38 : .77, d=alongZ ? .77 : .38
    const grade=ground(x,z)
    const seat=Math.max(4.15,grade)+.44
    const foot=grade-.20
    const base='#eadfca', stone='#c0a786'
    b.box(x,(foot+seat)/2,z,w,seat-foot,d,base)
    b.box(x,seat+.032,z,w+.044,.068,d+.044,stone)
    // Carry the round shafts through both collars. At a distance the
    // narrow trim disappears but their load must still be supported.
    const bottom=seat-.012, top=head-.082
    for(const offset of [-.184,.184]) {
      const X=x+(alongZ?0:offset), Z=z+(alongZ?offset:0)
      b.cyl?.(X,(bottom+top)/2,Z,.133,top-bottom,'#d1b897')
      b.box(X,seat+.094,Z,.29,.06,.29,'#b29577')
      b.box(X,head-.134,Z,.302,.072,.302,'#dec9ac')
    }
    b.box(x,head-.045,z,w+.064,.106,d+.061,base)
    solids?.box(x,z,w,d,0,foot,head)
  }
  for(const z of [-278.06,-281.42,-285.87,-289.95,-293.6]) pair(147.62,z,true)
  for(const x of [148.98,151.7,157.2,162.8,168.3]) pair(x,-295.91,false)
  for(const z of libraryColumns) pair(169.24,z,true)

  // Keep pots at the foot of the flight, a clear lane behind the
  // occupied chairs. Existing hedge instances supply the foliage.
  for(const z of libraryPots) {
    const x=167.83, y=ground(x,z)
    function rim(i,r,h){
      const t=i*Math.PI/6
      return [x+Math.cos(t)*r,y+h,z+Math.sin(t)*r]
    }
    for(let j=0;j<12;j++)
      b.quad(rim(j,.163,-.02),rim(j,.257,.453),rim(j+1,.257,.453),rim(j+1,.163,-.02),'#ae5e40')
    b.cyl?.(x,y+.444,z,.282,.079,'#c47451')
    b.cyl?.(x,y+.488,z,.227,.013,'#46392b')
    b.steps?.shrubs?.push([x,y+.48,z,.45,.47])
    solids?.box(x,z,.48,.48,0,y-.03,y+.87)
  }
}
