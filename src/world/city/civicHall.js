import { Color } from 'three'

// The view from campus is over the low east arcade. Use the City's 206 ft
// elevation, 54 ft dome diameter and stacked drum heights. The roof breaks
// and four flanking lanterns follow LA B23. Arch widths and tones are
// estimates for this distant silhouette, not a visitor-scale floor plan.
const lime = new Color('#fff2d6'), stone = new Color('#e1cfad')
const shadow = new Color('#403631'), copper = new Color('#53645b')
const tile = new Color('#af5341'), red = new Color('#bc684b')
const foot = .3048

export function civicHall(ground) {
  const west = -1712.9, axis = -1104.3
  const datum = ground(west,axis)
  const faces = []
  const face = (tint,a,b,c,d,columns=0,levels=0) => faces.push({tint,points:[a,b,c,d],columns,levels})
  const point = (x,y,z) => [west+x,datum+y,axis+z]

  function rectangle(x,z,w,d,y) {
    return [[x-w/2,z-d/2],[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2]]
      .map(([u,v])=>point(u,y,v))
  }

  function round(x,z,y,r,n=12) {
    return Array.from({length:n},(_,i)=>{
      const a = (i-.5)*2*Math.PI/n
      return point(x+Math.cos(a)*r,y,z-Math.sin(a)*r)
    })
  }

  // Cut the arch into the wall plane. Decals at this range would share
  // depth values with the plaster and flicker on small camera movements.
  function arch(a,b,c,d,broad,frame) {
    const mix = (u,v) => a.map((x,i)=>x+(b[i]-x)*u+(d[i]-x)*v)
    const width = broad ? .286 : .193
    const l = .5-width, r = .5+width
    face(frame,a,mix(l,0),mix(l,1),d)
    face(frame,mix(r,0),b,c,mix(r,1))
    face(frame === copper ? copper : stone,mix(l,0),mix(r,0),mix(r,.12),mix(l,.12))
    const crown = .25
    for (let j=0;j<4;j++) {
      const p = l+j*width/2, q = p+width/2
      const top = t => .61+crown*Math.sqrt(Math.max(0,1-((t-.5)/width)**2))
      const e = mix(p,top(p)), f = mix(q,top(q))
      face(shadow,mix(p,.12),mix(q,.12),f,e)
      face(frame,e,f,mix(q,1),mix(p,1))
    }
  }

  function sides(bottom,top,tint,levels=0,arches=false) {
    for (let i=0;i<bottom.length;i++) {
      const j = (i+1)%bottom.length
      const a=bottom[i], b=bottom[j], c=top[j], d=top[i]
      if (arches) arch(a,b,c,d,i%2===0,tint)
      else face(tint,a,b,c,d,levels ? Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[2]-b[2])/4)) : 0,levels)
    }
  }

  function wing(x,z,w,d,eave,ridge,end) {
    const edge = rectangle(x,z,w,d,eave)
    sides(rectangle(x,z,w,d,-3),edge,lime,end?1:3)
    const top = rectangle(x,z,Math.max(1,w-11),Math.max(1,d-11),ridge)
    sides(edge,top,end?stone:red)
    face(end?stone:red,...top)
  }
  wing(30.6,-45.3,72.4,15.8,15.4,18.1)
  wing(30.6,45.3,72.4,15.8,15.4,18.1)
  for (const sign of [-1,1]) wing(.5,sign*24.55,13,28.9,15.1,18.15)
  wing(54.3,0,6.25,76,7.38,8.1,true)

  function drum(x,z,n,bands) {
    for (let i=1;i<bands.length;i++) {
      const [a,r] = bands[i-1], [b,s,tint,arches] = bands[i]
      sides(round(x,z,a,r,n),round(x,z,b,s,n),tint,0,arches)
    }
  }
  for (const x of [13.9,47.8]) for (const z of [-34,34]) {
    drum(x,z,8,[[-2,4.4],[19.8,4.4,lime],[21,3.7,stone],[25.5,3.1,shadow],
      [26,3.7,copper],[29.3,1.4,copper],[31.55,.32,stone]])
  }

  const tip = 206*foot, crown = tip-41*foot, eave = crown-26*foot
  const upper = eave-30*foot, lower = upper-41*foot
  const first = faces.length
  drum(0,0,8,[[-3,12.35],[lower-.88,12.35,lime,true],[lower,13.1,stone],
    [lower+.32,12.1,lime],[upper-.75,12.1,lime,true],[upper,12.55,lime],
    [upper+.44,10.42,stone],[eave-.55,10.42,lime,true],[eave,10.85,lime],
    [eave+.22,8.05,stone]])
  drum(0,0,16,[[eave,27*foot],[44.78,7.96,tile],[47.45,6.76,tile],
    [49.21,4.92,tile],[crown,3.34,tile]])
  drum(0,0,8,[[crown-.28,3.59],[crown+.76,3.65,copper],[55.55,3.2,copper,true],
    [56.14,3.87,copper],[58.26,2.55,copper],[59.45,1.01,copper],[tip,.29,copper]])
  // In the city's 2024 annual report the plaster catches the uplights
  // on the piers, the small lantern glows and the tiles stay dark.
  for (let i=first; i<faces.length; i++) {
    const f = faces[i]
    if (f.tint === lime) f.wash = .28
    if (f.tint === stone) f.wash = .095
    if (f.tint === shadow) f.wash = f.points[0][1]-datum>crown ? .35 : .022
    if (f.tint === tile) f.wash = .025
  }
  return faces
}
