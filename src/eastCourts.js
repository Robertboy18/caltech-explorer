// Footprint and driveway endpoints from campus.json. Section heights and
// the return curves are estimates from the supplied street photographs.
const white='#f4ead8', iron='#222526'
const walls=[]
function run(points,h,ivy=false){
  for(let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,ivy])
}
run([[217,-2],[234,-2]],2,true)
run([[240,-2],[253,-2],[254,3]],2,true)
run([[266,3],[270,3],[270,9],[268,13]],1.85,true)
run([[271,4],[279,4],[281,4.5],[281,5],[276,10],[275,14],[275,25]],2.25)
run([[292,5],[290,6],[287,9],[282,13],[280,16],[280,27]],2.25)
run([[203.45,177],[205.8,177]],3)
run([[210.2,177],[224,177]],3)
run([[228.5,177],[231.2,177]],3)
run([[203.45,177],[203.45,184],[162,184],[159,183.6],[157.5,182],[157,179]],1.45,true)
run([[157,179],[157,173]],1.05,true)
run([[157,173],[157,168]],.55,true)
run([[157,168],[157,164]],.17,true)
const posts=[205.8,210.2,224,228.5]
export function eastGrade(x,z,h){
  if(x>202 && x<233 && z>163 && z<190){
    const w=Math.min(1,(x-202)/2,(233-x)/2,(z-163)/3,(190-z)/4)
    return h+w*(-5.9+Math.max(0,z-176)*.12-h)
  }
  if(x>296&&x<334&&z>85&&z<106){
    const w=Math.min(1,(x-296)/4,(334-x)/3,(z-85)/2,(106-z)/2)
    return h+w*(-1.42-h)
  }
  return h
}
export function eastBarrier(x,z,h,pad){
  if(x<155||x>333||z< -4||z>186) return false
  if(x>300 && x<333 && z>87.69 && z<103.3){
    if(x>327.5 && Math.abs(z-95.5)>1.35-pad) return true
    if(Math.abs(x-325.35)<.26+pad && Math.abs(z-87.7-3.12*Math.round((z-87.7)/3.12))<.26+pad) return true
    if(x>303-pad && x<307+pad){
      if(h>3.95&&h<5.35) return true
      if(Math.min(Math.abs(x-303.35),Math.abs(x-306.65))<.26+pad &&
        Math.abs(z-87.7-2.6*Math.round((z-87.7)/2.6))<.26+pad) return true
    }
  }
  if(x>202 && x<232 && z>174.8-pad && z<177+pad && h<3 &&
    posts.some(a=>Math.abs(x-a)<pad+.21)) return true
  for(const [a,c,u,v,H,ivy] of walls){
    if(h>H+(ivy ? .67 : 0)) continue
    const dx=u-a,dz=v-c,t=Math.max(0,Math.min(1,((x-a)*dx+(z-c)*dz)/(dx*dx+dz*dz)))
    if((x-a-t*dx)**2+(z-c-t*dz)**2<(pad+.21)**2) return true
  }
  return false
}
export function eastCourts(b,g){
  for(const [a,c,u,v,H,ivy] of walls){
    const length=Math.hypot(a-u,c-v),n=Math.ceil(length/1.5),angle=Math.atan2(c-v,u-a)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a+t*(u-a),z=c+t*(v-c),y=g(x,z)+H
      b.box(x,y-H/2-.42,z,length/n+.105,H+.84,.38,white,angle)
      b.box(x,y,z,length/n+.115,.09,.46,'#e1d7c2',angle)
      if(!ivy) continue
      const vine=z<30
      b.box(x,y+(vine?-.39:.31),z,length/n+.04,vine?1.06:.62,.68,'#364a30',angle)
      for(let j=0;j<10;j++){
        const r=Math.sin(i*73+j*18),s=(j/10-.45)*length/n
        b.box(x+s*Math.cos(angle),y+(vine?-.4:.35)+r*.18,z-s*Math.sin(angle),
          .46,vine?1.14:.51,.78,r>0?'#526936':'#435a34',angle,r*.36,r*.21)
      }
    }
  }
  // Red curb below the service court ivy.
  for(const [x,w] of [[225.5,17],[246.5,13]]){
    b.box(x,g(x,-2)+.09,-2.22,w,.23,.15,'#98493c')
  }
  for(const x of posts){
    const y=g(x,177)
    b.box(x,y+1.35,177,.55,3.75,.55,white)
    b.box(x,y+3.23,177,.69,.14,.69,white)
    b.cyl(x,y+3.54,177,.16,.53,'#c3ae89')
    for(let i=0;i<17;i++) b.box(x,y+1.42,176.7-i*.11,.04,2.76,.04,iron)
    for(const h of [.21,2.42,2.69]) b.box(x,y+h,175.82,.08,.08,1.89,iron)
  }
}
