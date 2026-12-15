// Estimated from the north lawn photo. Reuse the café's east, north and
// south limits. Extend west to accommodate the recessed glazed frontage.
export function broadFootprint(o){
  const storage=o.p.length===17 || o.storage
  o.storage=!!storage
  o.p=storage
    ? [[-140,-245],[-140,-239.6],[-130.23,-239.6],[-130.23,-245]]
    : [[-148.5,-235.26],[-148.5,-222.83],[-130.32,-222.83],[-130.32,-235.26],
       [-134,-235.26],[-134,-228.5],[-144.5,-228.5],[-144.5,-235.26]]
  if(storage) o.h=3.45
}

export function broadCafe(b,o){
  const y=o.base, stone='#d6cdbc', trim='#aeb3b3', steel='#343e43'
  const box=(x,v,z,w,h,d,c)=>b.box(x,y+v,z,w,h,d,c)
  if(o.storage){
    box(-135.115,1.27,-242.3,9.77,4.2,5.4,stone)
    box(-135.115,3.4,-242.3,10,.24,5.63,trim)
    box(-140.04,1.22,-242.3,.12,2.54,1.48,'#8e8981')
    box(-140.14,1.1,-241.8,.12,.08,.25,steel)
    return
  }
  for(const [x,z,w,d] of [[-139.41,-225.665,18.18,5.67],[-146.5,-231.88,4,6.76],[-132.16,-231.88,3.68,6.76]]){
    box(x,1.85,z,w,4.92,d,steel)
    box(x,4.46,z,w+.16,.55,d+.12,stone)
    box(x,4.77,z,w+.21,.1,d+.16,trim)
  }
  for(let i=0;i<o.p.length;i++){
    const [x,z]=o.p[i],[X,Z]=o.p[(i+1)%o.p.length]
    const length=Math.hypot(X-x,Z-z), n=Math.round(length/1.38)
    const dx=(X-x)/length,dz=(Z-z)/length
    function panel(u,v,offset,w,h,d,c){
      b.box(x+u*dx-dz*offset,y+v,z+u*dz+dx*offset,w,h,d,c,Math.atan2(-dz,dx))
    }
    panel(length/2,.12,.04,length,.32,.18,stone)
    for(let j=0;j<n;j++){
      const u=(j+.5)*length/n
      panel(u,2.2,.045,length/n-.06,3.92,.08,j%3?'#416474':'#537686')
      panel(j*length/n,2.2,.09,.075,4,.1,steel)
      if(i===5 && Math.abs(u-length/2)<1.5)
        panel(u+Math.sign(length/2-u)*.48,1.15,.17,.045,.6,.09,'#c9b789')
    }
    for(const v of [1.02,3.02,4.13]) panel(length/2,v,.1,length,.07,.1,steel)
  }
  // Tiled piers frame the outdoor counter.
  for(const x of [-144.5,-134]){
    box(x,2,-235,.64,4.5,.68,stone)
    for(let i=1;i<6;i++) box(x,i*.72,-235,.65,.023,.69,'#958e84')
  }
  box(-139.25,.5,-229.5,5.1,1,.86,steel)
  box(-139.25,1.05,-229.5,5.35,.1,1.05,stone)
  // Raised brick tree well with staggered joints and a coping course.
  b.cyl(-154,y+.18,-229,2.5,.42,'#715040')
  for(let i=0;i<36;i++) for(let j=0;j<4;j++){
    const a=(i+j%2*.5)*Math.PI/18
    b.box(-154+2.48*Math.sin(a),y+.07+j*.135,-229+2.48*Math.cos(a),
      .425,.127,j===3?.41:.32,j===3?'#d1b79d':i%3?'#964f37':'#ac6347',a)
  }
}
