// Garden of the Associates, north of the little stair. In the two
// Caltech Filming views the tables have rectangular tops, straight
// slatted backs and closed green shades. The layout is movable.
export const tables = [
  [6.17, 7.03, -.06], [6.66, 14.26, .058],
  [17.77, 6.94, .13], [17.89, 14.28, -.087],
]
const wood=['#935136','#85462c','#a46241','#82482f']
const cloth=['#18504a','#28635b','#154139','#1e5145']
export const gardenPots = [7.9,12.605], potZ=45.68

// Fit each foot below the visible grade while keeping the seats and
// worktops level. Angles and offsets are in the same frame as the seats.
function frame(b,g,x,z,a) {
  const y=g(x,z), c=Math.cos(a),s=Math.sin(a)
  function box(u,h,v,w,H,d,color) {
    b.box(x+c*u+s*v,y+h,z-s*u+c*v,w,H,d,color,a)
  }
  function leg(u,v,w,top) {
    const floor=g(x+c*u+s*v,z-s*u+c*v)-y-.022
    box(u,(top+floor)/2,v,w,top-floor,w,wood[3])
  }
  return {box,leg,y}
}

function chair(b,g,x,z,a) {
  const {box,leg,y}=frame(b,g,x,z,a)
  for(const u of [-.2,.2]) {
    leg(u,-.18,.044,.426)
    leg(u,.195,.044,.93)
  }
  box(0,.439,0,.462,.042,.438,wood[1])
  box(0,.933,.195,.46,.056,.049,wood[0])
  for(let i=0;i<4;i++)
    box((i-1.5)*.08,.677,.195,.048,.468,.029,wood[i])
  b.bench(x,z,y+.46,.467,.449,a+Math.PI,true,.502)
}

function folded(b,x,y,z,yaw) {
  b.box(x,y+1.49,z,.04,1.57,.04,'#5d3926',yaw)
  const at=(i,r,h)=>[
    x+r*Math.sin(yaw+i*Math.PI/5),y+h,z+r*Math.cos(yaw+i*Math.PI/5)]
  for(let i=0;i<10;i++) {
    const foot=i=>at(i,i%2?.164:.218,i%2?1.11:1.035)
    const neck=i=>at(i,.104,1.993)
    b.quad(foot(i),foot(i+1),neck(i+1),neck(i),cloth[i%4],.76)
    for(const p of [neck(i),neck(i+1),at(0,0,2.29)]) b.vertex(...p,cloth[i%4])
  }
  b.contacts.circle(x,z,.197,y+.75,y+2.29)
}

// The Library's photograph shows a pair of leafy plants between
// the arched bays. Heights and individual leaves are illustrative.
function tub(b,g,x) {
  const z=potZ,y=g(x,z)
  // A continuous tapered wall, rolled lip and soil cap. No hidden
  // disks under the soil or internal walls between stacked cylinders.
  const at=(i,h,r)=>[x+r*Math.sin(i*Math.PI/6),y+h,z+r*Math.cos(i*Math.PI/6)]
  for (let i=0;i<12;i++) {
    const strip=(a,r,c,R,finish)=>b.quad(at(i,a,r),at(i+1,a,r),at(i+1,c,R),at(i,c,R),finish,.74)
    strip(-.087,.365,.391,.419,'#776353')
    strip(.391,.419,.468,.446,'#a18b73')
    strip(.468,.446,.468,.395,'#b39a7c')
    for (const v of [[x,y+.445,z],at(i,.468,.395),at(i+1,.468,.395)]) b.vertex(...v,'#49382c')
  }
  b.contacts.circle(x,z,.446,y-.15,y+.52)
  b.contacts.circle(x,z,.251,y+.52,y+2.53)
  b.fine(()=>leaves(b,x,y,z))
}

function leaves(b,x,y,z) {
  for(let i=0;i<5;i++) {
    const u=x+.188*Math.sin(i*2.4), v=z+.16*Math.cos(i*2.4)
    const h=1.34+.227*i
    b.box(u,y+.23+h/2,v,.069,h-.43,.063,i%2?'#635636':'#695534',i)
    for(let j=0;j<11;j++) {
      const a=j*2.4+i*.66, dx=Math.sin(a),dz=Math.cos(a)
      const r=.332+.237*Math.cos(j*1.3)**2, high=y+h+.41+.215*Math.sin(j*3.7+i)
      const xx=u+dx*r*.66,zz=v+dz*r*.66
      const k=[xx+.09*dz,high,zz-.09*dx], l=[xx-.09*dz,high,zz+.09*dx]
      const tip=[u+r*dx,high-.41+.38*Math.sin(j*1.74+i),v+r*dz]
      b.quad([u,y+h,v],k,tip,l,['#46582e','#647432','#38532b','#74864b'][j%4],.59)
    }
  }
}

export function gardenTables(b,g) {
  for (const [x,z,a] of tables) {
    const {box,leg,y}=frame(b,g,x,z,a)
    for(const u of [-.592,.592]) for(const v of [-.36,.36]) leg(u,v,.061,.717)
    for(const v of [-.36,.36]) box(0,.675,v,1.22,.096,.056,wood[1])
    for(const u of [-.592,.592]) box(u,.665,0,.057,.084,.718,wood[1])
    for(let j=-3;j<=3;j++) box(0,.736,j*.125,1.42,.058,.119,wood[(j+3)%4])
    b.contacts.box(x,z,1.42,.879,a,y-.14,y+.765)
    b.fine(()=>folded(b,x,y,z,a))
    for(let i=0;i<4;i++) {
      const angle=a+Math.PI*i/2, reach=i%2?1.039:.826
      chair(b,g,x+reach*Math.sin(angle),z+reach*Math.cos(angle),angle)
    }
  }
  for(const x of gardenPots) tub(b,g,x)
}
