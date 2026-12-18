// North court, looking south. Match the west terrace at x=158.65.
// Recess depth, glazing bays and transom height are photo estimates.
export function browneNorth(b,o,ground) {
  const stucco='#ebd7ba', bronze='#282929', glass='#38454a'
  const y=ground(162.2,-4), h=o.base+o.h-y
  const box=(x,v,z,w,H,d,c,pitch=0)=>b.box(x,y+v,z,w,H,d,c,0,0,pitch)
  function block(l,r,front,back){
    box((l+r)/2,(h-1)/2,(front+back)/2,r-l,h+1,back-front,stucco)
    box((l+r)/2,h,front,r-l,.1,.12,'#bf957e')
  }
  // One flat concrete cap covers the entire corner up to the tile edges.
  box(162.325,h+.06,-3.28,7.35,.14,8.06,stucco)
  // The north and west portals share one covered vestibule.
  block(158.65,160.5,-7.31,-6.85)
  block(158.65,160.5,-3.45,.75)
  box(159.575,(h+4.4)/2,-5.15,1.85,h-4.4,3.4,stucco)
  box(158.74,3.83,-5.15,.2,1.2,3.4,bronze)
  box(158.62,3.83,-5.15,.05,1.03,3.23,'#79898c')
  block(163.9,166,-7.31,-3.2)
  block(185.99,194.26,-7.97,-4.4)
  box(190.125,h+.06,-6.185,8.27,.14,3.57,stucco)
  box(162.2,(h+4.4)/2,-5.25,3.4,h-4.4,4.12,stucco)
  box(162.2,2.2,-3.23,3.42,4.5,.15,'#887963')
  box(162.2,.014,-5.22,2.38,.035,1.61,'#504942')
  box(163.8,1.55,-5.26,.2,3.1,3.14,bronze)
  box(162.2,3.83,-7.22,3.4,1.2,.2,bronze)
  box(162.2,3.83,-7.34,3.23,1.03,.05,'#79898c')
  for(const s of [-1,1]){
    box(158.65,1.62,-5.15+s*1.65,.15,3.24,.11,bronze)
    box(158.53,2,-5.15+s*1.92,.2,.65,.18,bronze)
    box(158.41,2,-5.15+s*1.92,.1,.41,.14,'#ffe0a1')
    box(163.68,1.49,-5.26+s*.73,.06,2.84,1.37,glass)
    box(163.63,1.03,-5.26+s*.73,.06,.07,1.37,bronze)
    box(163.58,1.13,-5.26+s*.13,.08,.43,.036,'#abaeac')
    box(162.2+s*1.65,1.62,-7.31,.11,3.24,.15,bronze)
    const x=162.2+s*1.92
    box(x,2,-7.43,.13,.53,.17,bronze)
    box(x,2,-7.53,.092,.31,.08,'#ffeac1')
    box(x,2.24,-7.5,.23,.04,.24,bronze)
  }
  box(176,2,-6.54,20,6,.32,stucco)
  box(176,2.07,-6.79,18.55,4.14,.16,glass)
  for(let i=0;i<=12;i++) box(166.76+i*1.54,2.07,-6.92,.085,4.14,.12,bronze)
  for(const v of [.12,3.39,4.1]) box(176,v,-6.92,18.58,.11,.13,bronze)
  box(176,4.42,-6.97,20,.56,.72,stucco)
  box(176,4.74,-7.37,20,.13,.16,bronze)
  box(176,5.96,-5.84,20.06,.16,4.02,'#944330',-.64)
  for(let i=0;i<100;i++) box(166.1+i*.2,6.05,-5.9,.105,.07,4.03,'#b05b40',-.64)
}
