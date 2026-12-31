// The 2024 walk shows a low concrete island between lanes, just west
// of the striped strip. Fit its top to B23 returns. The corner radii,
// grate length, rib spacing and footprints of the pads are estimates.
const left=-53, right=-51.47, center=403.37, radius=1.02
const crest=x=>-4.16+.029*(x+54)
export function islandLevel(x,z) {
  if (x<left-radius || x>right+radius || Math.abs(z-center)>radius) return
  const u=x-Math.max(left,Math.min(right,x))
  if (u*u+(z-center)**2<=radius*radius) return crest(x)
}

const white='#ebeadd', edge='#9c3937'
function island(b) {
  const point=(side,i)=>{
    const angle=i*Math.PI/10
    const x=(side<0?left:right)+side*radius*Math.cos(angle)
    return [x,crest(x),center+radius*Math.sin(angle)]
  }
  const wall=(a,c)=>b.quad(a,c,[c[0],c[1]-.16,c[2]],[a[0],a[1]-.16,a[2]],edge)
  for (let i=-5;i<5;i++) {
    const a=point(-1,i), c=point(1,i), d=point(1,i+1), e=point(-1,i+1)
    b.quad(a,e,d,c,'#d3cabb')
    wall(c,d)
    wall(e,a)
  }
  wall(point(-1,-5),point(1,-5))
  wall(point(1,5),point(-1,5))
}

export function parkingCrossing(b,ground) {
  island(b)
  const strip=(x,X,z,Z,color,lift=.014,bias=0)=>{
    const p=(a,c)=>[a,ground(a,c)+lift,c]
    b.quad(p(x,z),p(x,Z),p(X,Z+bias),p(X,z+bias),color)
  }
  // Break at survey knots to keep the thin paint above the pavement.
  const cuts=[397.25,399,400.2,401.55,402,403.5,405,406.2,407.2,408,408.56]
  for (let i=1;i<cuts.length;i++) {
    const z=cuts[i-1],Z=cuts[i]
    strip(-50.41,-50.27,Math.max(397.65,z),Z,white)
    strip(-48.842,-48.514,z,Z,'#303337')
  }
  for(let i=0;i<8;i++) {
    const z=398.57+i*1.29
    const bar=[-50.272,-50,-49.5,-48.99]
    for(let j=1;j<bar.length;j++) {
      const x=bar[j-1], X=bar[j]
      const y=z+.38*(x-bar[0])/1.282
      strip(x,X,y-.198,y-.08,white,.012,.38*(X-x)/1.282)
    }
  }
  for(const z of [397.33,409.19]) detectablePad(b,ground,z)
  for(const [z,Z] of [[393,395.4],[395.4,396.91],[409,411],[411,413]])
    strip(-48.92,-48.739,z,Z,edge)
  b.fine(()=>{
    for(let i=0;i<61;i++){
      const z=398.02+.174*i
      strip(-48.838,-48.516,z,z+.042,'#696962',.021)
    }
  })
}

function detectablePad(b,ground,z) {
  const x=-50.48, w=1.43, d=.618, n=z-d/2
  const corner=(x,z)=>[x,ground(x,z)+.018,z]
  const a=corner(x,n), c=corner(x+w,n+d), p=corner(x,n+d), q=corner(x+w,n)
  b.quad(a,p,c,q,'#e1af36')
  b.fine(()=>{
    // Interpolate the two triangles of the pad itself. Sampling raw
    // terrain here would bury some of the studs on the cross slope.
    function stud(u,v) {
      const f=u/w, g=v/d, t=Math.min(f,g)
      const y=(1-Math.max(f,g))*a[1]+(f-t)*q[1]+(g-t)*p[1]+t*c[1]
      return [x+u,y+.007,n+v]
    }
    for(let i=0;i<11;i++) for(let j=0;j<4;j++) {
      const u=.06+.127*i, v=.085+.136*j
      b.quad(stud(u,v),stud(u,v+.04),stud(u+.04,v+.04),stud(u+.04,v),'#b28626')
    }
  })
}
