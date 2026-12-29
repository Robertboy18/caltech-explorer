import { gardenTree } from './athenaeumPlants'
import { gateVerge } from './gateVerge'
import { athenaeumGate } from './athenaeumGate'
import { lowBorders, bedPlants } from './pavilionBeds'
import { tables, hedges, folded, shadeBases } from './diningPatio'
import { furled } from './furled'
import { gardenTable } from './gardenTable'
import { gardenUrns } from './gardenUrns'
import { gardenCeiling, gardenRows, gardenStart } from './athenaeumPlan'

// Footprint and driveway endpoints from campus.json. Section heights and
// the return curves are estimates from the supplied street photographs.
const white='#f4ead8', iron='#222526'
const walls=[]
function run(points,h,ivy=false){
  for(let i=1;i<points.length;i++) walls.push([...points[i-1],...points[i],h,ivy])
}
run([[217,-2],[234,-2]],2,true)
run([[240,-2],[253,-2]],2,true)
// The walls stop short of the gate. The diagonal approach is open mulch.
run([[275,19],[275,25]],2.25)
run([[280,22],[280,27]],2.25)
run([[203.45,177],[205.8,177]],3)
run([[210.2,177],[224,177]],3)
run([[228.5,177],[231.2,177]],3)
run([[203.45,177],[203.45,184],[162,184],[159,183.6],[157.5,182],[157,179]],1.45,true)
run([[157,179],[157,173]],1.05,true)
run([[157,173],[157,168]],.55,true)
run([[157,168],[157,164]],.17,true)
// California and Hill. Returns flank the existing stairs and parking drives.
run([[231.2,177],[231.2,187.75],[280.78,187.75],[280.78,183.2]],1.36,true)
run([[283.78,183.2],[283.78,187.75],[317.84,187.75]],1.36,true)
run([[324.4,187.75],[359.65,187.75],[359.65,142]],1.48,true)
run([[359.65,142],[354,142]],1.2)
run([[359,131.65],[359,118.62]],1.26)
run([[359,116.53],[359,68.4]],1.26)
run([[359,66.3],[359,56.6]],1.18)
run([[359,53],[359,45.25]],1.1)
run([[359,42.8],[359,37],[356.65,37]],1.05)
const posts=[205.8,210.2,224,228.5]
export function eastGrade(x,z,h){
  // Carry the estimated street grade across both verges to the retaining
  // walls. Blend back into the raised lots on the campus side.
  if(x>354 && x<376 && z>28 && z<202){
    const w=Math.min(1,(x-354)/5,(376-x)/9,(z-28)/9,(202-z)/9)
    h+=w*(-5.1+.006*Math.max(0,184-z)-h)
  }
  if(x>224 && x<369 && z>184 && z<203){
    const w=Math.min(1,(x-224)/7,(369-x)/8,(z-184)/3.75,(203-z)/9)
    h+=w*(-4.08-.012*Math.min(85,Math.max(0,x-274))-h)
  }
  if(x>279 && x<311 && z>43 && z<73){
    const w=Math.min(1,(x-279)/3,(311-x)/3,(z-43)/3,(73-z)/3)
    return h+w*(-.83-h)
  }
  if(x>202 && x<233 && z>163 && z<187.75){
    const w=Math.min(1,(x-202)/2,(233-x)/2,(z-163)/3,(187.75-z)/4)
    return h+w*(-5.9+Math.max(0,z-176)*.12-h)
  }
  // Leave the soil just below the separate garden ramp. The lawn and
  // the five steps still meet at the original surveyed elevation.
  if (x>=298 && x<=313 && z>=85 && z<=87) return -1.44
  if(x>296&&x<334&&z>85&&z<106){
    const w=Math.min(1,(x-296)/4,(334-x)/3,(z-85)/2,(106-z)/2)
    return h+w*(-1.42-h)
  }
  return h
}
export function eastBarrier(x,z,h,pad){
  if(x<155||x>361||z< -4||z>189) return false
  if(x>280 && x<309 && z>44 && z<71 && h<2.1){
    for(const [a,c,u,v] of hedges)
      if(x>a-.46-pad && x<u+.46+pad && z>c-.46-pad && z<v+.46+pad) return true
    if(x>282-pad && x<283.5+pad && Math.abs(z-63.96)<.06+pad) return true
    if(h<1 && tables.some(([a,c])=>(x-a)**2+(z-c)**2<(1.36+pad)**2)) return true
  }
  if(x>300 && x<333 && z>87.69 && z<103.3 && h<5.45){
    if(x>327.5 && Math.abs(z-95.5)>1.35-pad) return true
    if(h>3.95 && gardenCeiling(x,z,pad)) return true
    // Keep the established square footprint of the foot and capital.
    // Rounding those corners makes the second row vanish in room cells.
    const reach = (h<.38 || h>2.76 ? .26 : .19) + pad
    for(const row of gardenRows){
      const dx = x-row.x
      if(Math.abs(dx)>=reach) continue
      const dz = z-gardenStart-row.pitch*Math.round((z-gardenStart)/row.pitch)
      if(Math.abs(dz)<reach) return true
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
// Use the sidewalk grade for the cap so planting bed bumps cannot lift it.
function rim(g,x,z) {
  if(x>=359 || z<140) return g(361,189)+(189-z)*.006
  const start = x < 320 ? 231.2 : 324.4
  const end = x < 320 ? 317.84 : 361
  return g(start,189)+(g(end,189)-g(start,189))*(x-start)/(end-start)
}

export function hillSigns(sign,g){
  for(const [x,z,t] of [[355.6,187.97,0],[359.87,183.7,Math.PI/2]])
    sign(x,z,rim(g,x,z)+1.05-g(x,z),5.36,'California Institute of Technology',t,'#e7d6b8','#493f32',.43)
}

export function eastCourts(b,g){
  terrace(b,g)
  gardenTree(b,g)
  athenaeumGate(b,g)
  gateVerge(b,g)
  for(const [a,c,u,v,H,ivy] of walls){
    const length=Math.hypot(a-u,c-v),n=Math.ceil(length/1.5),angle=Math.atan2(c-v,u-a)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,x=a+t*(u-a),z=c+t*(v-c)
      const boundary = (a>=354 && c>30) || (a>=231 && c>=177 && v>=177)
      const y=(boundary ? rim(g,x,z) : g(x,z))+H
      b.box(x,y-H/2-.42,z,length/n+.105,H+.84,.38,white,angle)
      b.box(x,y,z,length/n+.115,.09,.46,'#e1d7c2',angle)
      if(!ivy) continue
      const vine=z<30
      if(boundary) {
        const X=x-.68*Math.sin(angle), Z=z-.68*Math.cos(angle)
        b.box(X,y+.1,Z,length/n+.07,1.52,.87,'#40572e',angle)
        for(let j=-2;j<=2;j++){
          const r=Math.sin(i*37+j*12)
          b.box(X+j*.3*Math.cos(angle),y+.77+r*.08,Z-j*.3*Math.sin(angle),
            .53,.43,.92,r>0?'#687f40':'#526f37',angle,r*.21)
        }
        continue
      }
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

function terrace(b,g){
  lowBorders(b)
  bedPlants(b)
  gardenUrns(b)
  for(const [i,[x,z]] of tables.entries())gardenTable(b,x,z,g(x,z),i,x<298)
  for(const [i,[x,z]] of folded.entries())furled(b,x,z,g(x,z),i*2.51)
  shadeBases(g,b.contacts.circle)
  for(const [x,z,X,Z] of hedges){
    const n=Math.ceil(Math.hypot(X-x,Z-z)*2)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,a=x+t*(X-x),c=z+t*(Z-z),y=g(a,c)
      b.box(a,y+.1,c,.93,.42,.93,white)
      b.box(a,y+1.037,c,.76,1.67,.76,'#36512b')
      b.steps.shrubs?.push([a,y+.13,c,1.89+.09*Math.sin(i*9.7),1.08])
    }
  }
  const y=g(282,63.2)
  for(const z of [62.44,63.96]) b.box(282,y+.83,z,.12,1.79,.12,iron)
  for(const v of [.15,1.32,1.49]) b.box(282.74,y+v,63.96,1.5,.055,.07,iron)
  for(let i=1;i<=12;i++) b.box(282+i*.123,y+.8,63.96,.038,1.57,.038,iron)
}
