// East light well. The depth and fence bay spacing are photographic estimates.
// The brick base and exposed pillars are about two and three feet respectively.
const level=-.65, center=39.27, brick='#984f37', cap='#d3b59a', iron='#202327'
const rails=[[57.5,28,57.5,50.5],[57.5,50.5,68.5,50.5],[57.5,28,68.5,28]]
export function libraryGrade(x,z,h){
  const d=Math.abs(z-center)
  if(x<48 || x>77 || d>21) return h
  const blend=Math.min(1,(x-48)/4,(77-x)/4,(21-d)/5)
  const t=Math.min(1,Math.max(0,(x-58)/13,(d-5)/6))
  return h+blend*(level-4.1*(1-t*t*(3-2*t))-h)
}
export function libraryRail(x,z,h,pad){
  if(x<56 || x>70 || z<27 || z>52 || h>5.65) return false
  return rails.some(([a,c,u,v])=>x>a-.23-pad && x<u+.23+pad && z>c-.23-pad && z<v+.23+pad)
}
export function libraryWalk(b){
  // Continuous gallery above the basement glazing, carried by end piers.
  b.tread(55.4,level-.16,center,4.6,.32,27.8,'#d7ccba')
  b.box(53,level-2.28,center,.4,4.5,27,'#cbb598')
  b.box(53.24,level-2.28,center,.14,3.18,17.6,iron)
  for(let i=-5;i<=5;i++){
    b.box(53.34,level-2.28,center+i*1.58,.06,2.95,1.49,'#416475')
    if(i%3===0) b.box(57.23,level-2.31,center+i*1.58,.42,4.1,.5,brick)
  }
  for(const v of [1.47,3.12]) b.box(53.39,level-v,center,.08,.065,17.44,iron)
  for(const [x,z,X,Z] of rails){
    const length=Math.hypot(X-x,Z-z),n=Math.round(length/2.8)
    const angle=x===X?-Math.PI/2:0
    function box(t,v,w,h,d,color){
      b.box(x+t*(X-x),level+v,z+t*(Z-z),w,h,d,color,angle)
    }
    box(.5,.29,length,.6,.36,brick)
    for(let j=1;j<=5;j++) box(.5,j*.1,length,.012,.37,'#c49075')
    box(.5,.59,length,.05,.41,cap)
    for(const v of [.7,1.41]) box(.5,v,length,.05,.055,iron)
    for(let i=0;i<n;i++){
      for(let j=1;j<18;j++) box((i+j/18)/n,1.05,.034,.72,.034,iron)
      box(i/n,1.04,.43,.91,.43,brick)
      box(i/n,1.49,.51,.07,.51,cap)
    }
    if(x!==X){
      box(1,1.04,.43,.91,.43,brick)
      box(1,1.49,.51,.07,.51,cap)
    }
  }
}
