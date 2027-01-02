// 383 S Hill. Plan offsets follow the mapped footprint, architectural
// dimensions are estimated from the November 2026 street view.
const ivory='#fff3d9', siding='#e4dcc6', slate='#626975', iron='#282729'
const glass='#344454', sage='#597164', brick='#a26049'
const sides=[-1,1]

export function admissions(b,ground){
  const x=338.53,z=-178.37,y=ground(x+2,z)
  // Local coordinates are outward from the front door, up, and south.
  const pt=(d,v,u)=>[x+d,y+v,z+u]
  const box=(d,v,u,D,H,W,c,...angles)=>b.box(...pt(d,v,u),D,H,W,c,...angles)
  function gable(front,back,mid,width,eave,rise){
    const half=(front-back)/2+.33, ridge=(front+back)/2
    box(ridge,eave/2-1,mid,front-back,eave+2,width,siding)
    for(const s of sides){
      const end=mid+s*width/2
      b.quad(pt(front,eave,end),pt(ridge,eave+rise,end),pt(back,eave,end),pt(back,eave,end),siding)
      box(ridge+s*half/2,eave+rise/2,mid,Math.hypot(half,rise)+.12,.15,width+.65,slate,0,-s*Math.atan2(rise,half))
      box(ridge+s*(half-.11),eave-.05,mid,.23,.18,width+.67,ivory)
    }
    for(let i=0;i<eave/.2;i++)box(front,i*.2,mid,.034,.018,width,'#cabfa7')
  }
  function fan(d,v,u,r){
    const p=(i,R,D)=>pt(d+D,v+Math.sin(i*Math.PI/24)*R,u+Math.cos(i*Math.PI/24)*R)
    for(let i=0;i<24;i++){
      b.quad(p(i,0,0),p(i,r,0),p(i+1,r,0),p(i+1,0,0),glass)
      b.quad(p(i,r,.01),p(i,r+.07,.01),p(i+1,r+.07,.01),p(i+1,r,.01),ivory)
    }
    for(let i=4;i<24;i+=4)b.quad(p(i,0,.025),p(i-.24,r,.025),p(i+.24,r,.025),p(i,0,.025),ivory)
  }
  function sash(d,v,u,w,h,shutters){
    box(d+.055,v,u,.12,h+.17,w+.16,ivory)
    box(d+.122,v,u,.035,h,w,glass)
    box(d+.15,v,u,.04,.055,w,ivory)
    for(let j=-1;j<=1;j++)box(d+.15,v,u+j*w/4,.035,h,j===0?.044:.022,ivory)
    box(d+.1,v-h/2-.085,u,.26,.073,w+.29,ivory)
    if(shutters)for(const s of sides){
      const a=u+s*(w/2+.36)
      box(d+.09,v,a,.13,h+.15,.49,sage)
      for(let i=-7;i<=7;i++)box(d+.165,v+i*h/16,a,.033,.027,.4,'#768971')
    }
  }

  const rear=-11.84
  gable(0,rear,0,17.56,6,3.62)
  gable(rear,-19.31,-5.31,6.91,3.3,2.18)
  gable(rear,-16.33,5.23,7.06,3.3,2.18)

  // The mapped entrance is along the south wing of the west court.
  // Retain the estimated green panel treatment from the back elevation.
  const center=-14.35, inner=5.23-7.06/2
  const grade=ground(x+center,z+inner-.2)-y
  const door=(offset,v,u,w,h,d,c)=>box(center+u,grade+v,inner-offset,w,h,d,c)
  door(.07,1.16,0,1.37,2.34,.16,ivory)
  door(.1,2.36,0,1.51,.1,.25,ivory)
  door(.16,1.11,0,1.12,2.22,.06,sage)
  door(.2,1.61,0,.86,.91,.04,glass)
  door(.23,1.61,0,.86,.035,.03,ivory)
  for(const s of sides){
    door(.23,1.61,s*.145,.03,.91,.03,ivory)
    door(.2,.55,s*.228,.4,.77,.04,'#40584c')
    door(.225,.55,s*.228,.33,.69,.025,sage)
  }
  door(.25,1,.43,.09,.14,.13,'#c5a163')
  // Carry the threshold below the cross slope at the west jamb.
  door(.16,-.005,0,1.38,.11,.34,'#bcb5a8')

  function rearWindow(d,v,u){
    box(d-.06,v,u,.12,1.8,1.28,ivory)
    box(d-.14,v,u,.06,1.62,1.12,glass)
    box(d-.19,v,u,.05,1.62,.05,ivory)
    box(d-.19,v,u,.05,.05,1.12,ivory)
    for(const j of sides)box(d-.09,v,u+j*.89,.12,1.78,.49,sage)
  }
  for(const [d,u] of [[-19.31,-5.31],[-16.33,5.23]])
    for(const offset of [-1.64,1.64])rearWindow(d,1.76,u+offset)
  for(const s of sides){
    gable(-1.19,-6.6,s*10.92,4.3,3.32,2.21)
    sash(-1.19,1.85,s*10.92,1.42,1.7,true)
    for(const a of [4.03,6.82]){
      sash(0,1.48,s*a,1.08,1.84,false)
      fan(.145,2.46,s*a,.55)
      sash(0,4.67,s*a,1.12,1.62,true)
      // The lower rear additions stop below these west-facing windows.
      rearWindow(-11.84,4.67,s*a)
    }
    for(const d of [-2.25,-5.43,-9.01]){
      box(d,4.65,s*8.8,1.31,1.82,.13,ivory)
      box(d,4.65,s*8.88,1.17,1.67,.06,glass)
      box(d,4.65,s*8.93,.04,1.67,.04,ivory)
      box(d,4.65,s*8.93,1.17,.05,.04,ivory)
    }
  }
  for(let j=-15;j<=15;j++)box(.18,5.83,j*.58,.32,.13,.11,ivory)
  box(-4.7,9.16,-7.62,.76,1.96,.69,brick)
  box(-4.7,10.18,-7.62,.91,.12,.84,ivory)

  // Three gabled dormers with fanlights and louvred lower panels.
  for(const u of [-5.25,0,5.25]){
    box(-2.67,7.49,u,3.55,1.66,1.33,siding)
    box(-.89,6.69,u,.24,.09,1.5,ivory)
    box(-.86,7.12,u,.1,.68,.59,iron)
    for(let j=-2;j<=2;j++)box(-.79,7.12+j*.118,u,.09,.032,.59,ivory)
    sash(-.95,7.73,u,.54,.41,false)
    fan(-.8,7.96,u,.27)
    for(const s of sides){
      box(-.875,7.51,u+s*.53,.16,1.57,.14,ivory)
      box(-2.58,8.63,u+s*.4,3.65,.13,1.1,slate,0,0,s*.72)
      box(-.74,8.58,u+s*.4,.12,.11,1.08,ivory,0,0,s*.72)
    }
    b.quad(pt(-.89,8.29,u-.73),pt(-.89,8.95,u),pt(-.89,8.29,u+.73),pt(-.89,8.29,u+.73),siding)
  }

  sash(0,4.42,0,1.32,2.05,true)
  box(.1,1.59,0,.23,2.4,1.48,ivory)
  for(const s of sides){
    sash(0,1.66,s*.93,.29,1.82,false)
    for(const v of [1.02,1.8,2.48])box(.23,v,s*.31,.055,.5,.47,siding)
  }
  box(.3,1.41,-.52,.11,.18,.07,'#9d743c')
  for(let j=0;j<3;j++)b.tread(...pt(1.45-j*.18,.14*(j+1)-.31,0),2.94-j*.36,.62,2.5,brick)
  for(const s of sides){
    b.tread(...pt(.76,.1,s*1.76),1.52,.62,1.02,brick)
    for(let i=0;i<=8;i++){
      const d=.15+i*.32
      box(d,.86-Math.max(0,d-2)*.38,s*1.14,.035,.9,.035,iron)
    }
    box(1.08,1.31,s*1.14,1.9,.05,.05,iron)
    box(2.45,1.145,s*1.14,.95,.05,.05,iron,0,-.37)
  }
  // Semicircular portico and continuous curved iron balcony.
  for(const u of [-1.97,-.92,.92,1.97]){
    const d=Math.sqrt(2.19**2-u*u)
    b.cyl(...pt(d,1.66,u),.126,2.57,ivory)
    for(const v of [.49,2.87])b.cyl(...pt(d,v,u),.179,.17,ivory)
  }
  for(let i=0;i<=36;i++){
    const a=(i/36-.5)*Math.PI
    const edge=(r,v)=>pt(r*Math.cos(a),v,r*Math.sin(a))
    b.cyl(...edge(2.34,3.79),.017,.86,iron)
    if(i===36)break
    const next=(r,v)=>pt(r*Math.cos(a+Math.PI/36),v,r*Math.sin(a+Math.PI/36))
    for(const [r,lo,hi,c] of [[2.38,2.89,3.28,siding],[2.46,3.28,3.39,ivory],[2.34,4.2,4.25,iron]]){
      b.quad(edge(r,lo),edge(r,hi),next(r,hi),next(r,lo),c)
      if(c===iron)continue
      for(const v of [lo,hi])b.quad(pt(0,v,0),edge(r,v),next(r,v),pt(0,v,0),c)
    }
  }
}
