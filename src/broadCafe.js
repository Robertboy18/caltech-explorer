// Estimated from the overhead sketch. Fit two arcs between the south and
// east edges of the plaza, with matching subdivisions for the roof.
const bays=18
function arc(west,north,sweep){
  const east=-130.32,south=-222.83
  const offset=.5/Math.tan(sweep/2)
  const cx=(west+east)/2+(south-north)*offset
  const cz=(south+north)/2+(east-west)*offset
  return Array.from({length:bays+1},(_,i)=>{
    const a=sweep*i/bays,c=Math.cos(a),s=Math.sin(a)
    return [cx+(west-cx)*c-(south-cz)*s,cz+(west-cx)*s+(south-cz)*c]
  })
}
const outer=arc(-149.4,-238,Math.PI/2)
const inner=arc(-141.9,-229.3,Math.PI*4/9)
export function broadSite(data){
  // The substation polygon is landscaped at street level in the Wilson view.
  data.buildings=data.buildings.filter(o=>o.code!=='275')
  // Both survey polygons belong to one café. Replace them before indexing.
  const cafe=data.buildings.find(o=>o.code==='096C')
  if(!cafe) return
  data.buildings=data.buildings.filter(o=>o.code!=='096C'||o===cafe)
  cafe.p=[...inner,...outer.slice().reverse()]
}

const [x,z]=outer[bays/2]
const angle=Math.atan2(outer[bays][1]-outer[0][1],outer[0][0]-outer[bays][0])
export function broadSign(sign){
  sign(x+.21*Math.sin(angle),z+.21*Math.cos(angle),4.46,4.78,'CAFÉ AT BROAD',angle,'#263842','#fff7e9',.65)
}

export function broadCafe(b,o){
  const y=o.base, stone='#d6cdbc', trim='#aeb3b3', steel='#343e43'
  const top=([x,z])=>[x,y+4.82,z]
  for(let i=0;i<bays;i++){
    b.quad(top(inner[i]),top(inner[i+1]),top(outer[i+1]),top(outer[i]),trim)
  }
  for(let i=0;i<o.p.length;i++){
    const [x,z]=o.p[i],[X,Z]=o.p[(i+1)%o.p.length]
    const length=Math.hypot(X-x,Z-z), n=Math.max(1,Math.round(length/1.38))
    const dx=(X-x)/length,dz=(Z-z)/length
    function panel(u,v,offset,w,h,d,c){
      b.box(x+u*dx-dz*offset,y+v,z+u*dz+dx*offset,w,h,d,c,Math.atan2(-dz,dx))
    }
    panel(length/2,1.8,-.06,length+.03,5,.12,steel)
    panel(length/2,4.46,.025,length+.035,.55,.2,stone)
    panel(length/2,4.77,.035,length+.04,.1,.23,trim)
    panel(length/2,.12,.04,length,.32,.18,stone)
    for(let j=0;j<n;j++){
      const u=(j+.5)*length/n
      panel(u,2.2,.045,length/n-.06,3.92,.08,j%3?'#416474':'#537686')
      panel(j*length/n,2.2,.09,.075,4,.1,steel)
      if(i===bays+3 || i===bays+4)
        panel(i===bays+3?length-.12:.12,1.15,.17,.045,.6,.09,'#c9b789')
    }
    for(const v of [1.02,3.02,4.13]) panel(length/2,v,.1,length,.07,.1,steel)
  }
  // Service counter follows the tangent of the outer wall.
  for(const [v,w,h,d,color] of [[.5,5.1,1,.86,steel],[1.05,5.35,.1,1.05,stone]])
    b.box(x+.82*Math.sin(angle),y+v,z+.82*Math.cos(angle),w,h,d,color,angle)
  // Raised brick tree well with staggered joints and a coping course.
  b.cyl(-154,y+.18,-229,2.5,.42,'#715040')
  for(let i=0;i<36;i++) for(let j=0;j<4;j++){
    const a=(i+j%2*.5)*Math.PI/18
    b.box(-154+2.48*Math.sin(a),y+.07+j*.135,-229+2.48*Math.cos(a),
      .425,.127,j===3?.41:.32,j===3?'#d1b79d':i%3?'#964f37':'#ac6347',a)
  }
}

export const broadTables = [
    [-161,-234],[-156,-234],[-151,-234],[-161,-229],[-161,-224.8],
    [-155,-224.8],[-151,-224.8],[-140,-241.9],[-134.5,-242.3],
]
export function broadBarrier(x,z,height,pad) {
  if(x < -164 || x > -131 || z < -246 || z > -222 || height > 3.3) return false
  if(height < .6 && Math.hypot(x+154,z+229) < 2.68+pad) return true
  const radius = height < 1 ? 1.4 : height < 2.57 ? .05 : 1.93*(3.3-height)/.73
  return broadTables.some(([a,b]) => (x-a)**2+(z-b)**2 < (radius+pad)**2)
}
