import { athenaeumGate } from './athenaeumGate'
import { teakFrame, teakTop } from './commons'
import { gardenRoofs, gardenRows, gardenStart } from './athenaeumPlan'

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
    if(h>3.95 && gardenRoofs.some(cx=>Math.abs(x-cx)<2.385+pad)) return true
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
  athenaeumGate(b,g)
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

// Athenaeum outdoor dining. Paving limits follow Facilities. Hedge heights,
// table spacing and the position of the open west gate are estimates.
const hedges=[[307.7,46,307.7,49.1],[307.7,62.8,307.7,65],[282,46,307.7,46],[282,46,282,62],[282,64.4,282,69.8],
  [282,69.8,296,69.8],[296,69.8,296,65],[296,65,307.7,65]]
const tables=[]
for(const x of [285,289.5,294,298.5,303])
  for(const z of [49.5,54.2,59]) tables.push([x,z])
function terrace(b,g){
  for(const [x,z] of tables){
    const y=g(x,z)
    b.cyl(x,y+.75,z,.83,.075,teakTop)
    b.cyl(x,y+.35,z,.08,.79,teakFrame)
    b.cyl(x,y+.035,z,.39,.09,teakFrame)
    for(let j=0;j<5;j++){
      const a=j*Math.PI*.4,dx=Math.sin(a),dz=Math.cos(a)
      const seat=(u,v,r,w,h,d,c)=>b.box(x+r*dx+u*dz,y+v,z+r*dz-u*dx,w,h,d,c,a)
      seat(0,.45,1.18,.52,.08,.49,teakTop)
      seat(0,.72,1.4,.52,.48,.065,teakTop)
      for(const s of [-1,1]) for(const r of [.99,1.37]) seat(s*.21,.2,r,.045,.5,.045,teakFrame)
    }
  }
  for(const [x,z,X,Z] of hedges){
    const n=Math.ceil(Math.hypot(X-x,Z-z)*2)
    for(let i=0;i<n;i++){
      const t=(i+.5)/n,a=x+t*(X-x),c=z+t*(Z-z),y=g(a,c)
      b.box(a,y+.1,c,.93,.42,.93,white)
      b.box(a,y+1.05,c,.82,1.74,.82,'#36512b')
      for(let j=0;j<4;j++){
        const r=Math.sin(i*71+j*31)
        b.box(a+.08*r,y+.51+j*.41+.09*r,c-.08*r,.84,.55,.85,
          r>0?'#496736':'#3e5b2d',r*.43,.14*r)
      }
    }
  }
  const y=g(282,63.2)
  for(const z of [62.44,63.96]) b.box(282,y+.83,z,.12,1.79,.12,iron)
  for(const v of [.15,1.32,1.49]) b.box(282.74,y+v,63.96,1.5,.055,.07,iron)
  for(let i=1;i<=12;i++) b.box(282+i*.123,y+.8,63.96,.038,1.57,.038,iron)
}
