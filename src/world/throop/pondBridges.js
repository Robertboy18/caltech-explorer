// Endpoints follow the path polygons at Throop. Bank heights are sampled
// from the terrain grid. Width and crown are estimates for these short spans.
export const spans = [
  [-2.5,82,1.46,-1.06,87.82,1.43],
  [12.5,89,-.29,16.63,94.67,-.61],
].map(([x,z,y,X,Z,Y])=>{
  const length=Math.hypot(X-x,Z-z), dx=(X-x)/length,dz=(Z-z)/length
  return {x,z,dx,dz,length,height:t=>y+(Y-y)*t+1.52*t*(1-t)}
})
const half=1.11
export function pondDeck(x,z,margin=0){
  if(x < -6 || x>20 || z<79 || z>98)return
  for(const s of spans){
    const a=x-s.x,b=z-s.z,d=a*s.dx+b*s.dz
    if(d>=-margin && d<=s.length+margin && Math.abs(a*s.dz-b*s.dx)<=half+margin)
      return s.height(d/s.length)
  }
}
export function pondBridges(b){
  for(const s of spans){
    for(let i=0;i<18;i++){
      const point=(j,w,h=0)=>{
        const t=j/18,d=t*s.length
        return [s.x+s.dx*d+s.dz*w,s.height(t)+h,s.z+s.dz*d-s.dx*w]
      }
      const strip=(w,h,W,H,color)=>b.quad(point(i,w,h),point(i+1,w,h),point(i+1,W,H),point(i,W,H),color)
      strip(-half,0,half,0,i%3===0?'#c9b8a4':'#d9cbb5')
      strip(half,-.19,-half,-.19,'#917e69')
      for(const side of [-1,1]){
        const edge=side*half,inner=side*(half-.12)
        strip(edge,-.19,edge,.075,'#ab9882')
        strip(inner,.075,edge,.075,'#ecddc6')
        strip(inner,0,inner,.075,'#867761')
      }
      if(i%3===0)b.quad(point(i,-.99,.002),point(i+.05,-.99,.002),point(i+.05,.99,.002),point(i,.99,.002),'#827566')
    }
  }
}
