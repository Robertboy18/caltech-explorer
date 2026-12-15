// Mapped North House wall ends. Rises, gate heights and canopy depth are
// estimated from the annotated views. North is decreasing z.
const stone='#d9cbb7', iron='#202123'
const rails=[
  [235,49,-.36,235,47,.24],[239,49,-.36,239,47,.24],
  [239,47,.24,246,47,-.36],[239,45.4,.24,248,45.4,-.36],
  [246,47,-.36,246,49,-.36],[248,45.4,-.36,248,49,-.36],
  [171.15,59,-.45,171.15,60.5,-.45],[171.15,60.5,-.45,171.15,62.5,-1.2],
  [175.05,59,-.45,175.05,60.5,-.45],[175.05,60.5,-.45,175.05,62.5,-1.2],
]
const fences=[[160.73,25,160.73,38.7],[251.18,70.72,260.29,70.72],[260.29,70.72,260.29,60.55]]
export function courtObstruction(x,z,height,pad){
  if(x<159||x>261||z<24||z>72) return false
  if(height<3.55 && fences.some(([a,c,u,v])=>
    x>=Math.min(a,u)-pad && x<=Math.max(a,u)+pad &&
    z>=Math.min(c,v)-pad && z<=Math.max(c,v)+pad)) return true
  return height<1.07 && rails.some(([a,c,,u,v])=>
    x>=a-pad && x<=u+pad && z>=Math.min(c,v)-pad && z<=Math.max(c,v)+pad)
}
export function houseGrade(x,z,h){
  if(x<231||x>251||z<39||z>54) return h
  const weight=Math.min(1,(x-231)/4,(251-x)/3,(z-39)/5,(54-z)/4)
  const grade=.24-.6*Math.max(0,Math.min(1,Math.max((x-239)/7,(z-47)/2)))
  return h+(grade-h)*weight
}
export function houseSteps(b) {
  // Page, second and third bays west of the corner.
  b.tread(173.1,-.95,59.68,4.1,1,1.64,stone)
  for(let i=0;i<5;i++)
    b.tread(173.1,-.45-.15*i-.5,60.7+i*.4,4.1,1,.402,stone)
  for(let i=0;i<4;i++)
    b.tread(237,.24-.15*i-.16,47.25+i*.5,4,.32,.502,stone)
  // The continuous sloping walk is part of the terrain.
  for(const [x,z,h,X,Z,H] of rails){
    const d=Math.hypot(X-x,Z-z), n=Math.ceil(d/1.25)
    for(let i=0;i<=n;i++)
      b.cyl(x+(X-x)*i/n,h+(H-h)*i/n+.46,z+(Z-z)*i/n,.036,1.02,iron)
    for(const r of [.48,.98])
      b.box((x+X)/2,(h+H)/2+r,(z+Z)/2,Math.hypot(d,H-h)+.06,.056,.065,
        iron,Math.atan2(z-Z,X-x),Math.atan2(H-h,d))
  }
}
export function houseCourts(b,ground){
  const y=ground(160.73,32)
  b.box(160.73,y+1.34,30.64,.36,3.4,11.32,'#dac39f')
  b.box(160.73,y+3.06,30.64,.49,.16,11.32,stone)
  // Stagger leafy trails across the west face, leaving some plaster visible.
  for(let i=0;i<48;i++){
    const z=25.19+i*.232
    const depth=6+Math.round(4*Math.sin(i*.46)+2*Math.cos(i*1.3))
    for(let j=0;j<=depth;j++){
      const t=Math.sin(17*i+39*j)
      b.box(160.47+.045*t,y+3.12-j*.256,z+.09*Math.sin(j+i),.21,.35,.31,
        t>.4?'#658046':t<-.3?'#345333':'#496839',t,.46*t,t*.7)
    }
  }
  function grille(x,z,X,Z,base,H,gate){
    const len=Math.hypot(X-x,Z-z), n=Math.ceil(len/.14)
    const angle=Math.atan2(z-Z,X-x)
    for(let i=0;i<=n;i++){
      const w=i===0||i===n?.11:.039
      b.box(x+(X-x)*i/n,base+H/2,z+(Z-z)*i/n,w,H,w,iron)
    }
    for(const h of [.15,H-.38,H-.1])
      b.box((x+X)/2,base+h,(z+Z)/2,len,.073,.075,iron,angle)
    if(gate) b.box(x+(X-x)*.87,base+1.1,z+(Z-z)*.87,.16,.38,.16,iron)
  }
  grille(160.73,36.3,160.73,38.7,ground(160.73,37)-.12,3.65,true)
  const base=ground(256,66)-.15
  b.box(255.74,base+3.57,65.66,9.6,.36,10.62,'#dbd7cb')
  b.box(255.74,base+3.79,65.66,9.76,.1,10.74,'#eeeae2')
  for(const [x,z] of [[251.36,70.72],[253.76,70.72],[260.29,70.72],[260.29,65.6],[260.29,60.6],[251.36,60.6]])
    b.box(x,base+1.63,z,.29,3.65,.29,stone)
  grille(251.36,70.72,253.76,70.72,base,3.4,true)
  grille(253.76,70.72,260.29,70.72,base,3.4)
  grille(260.29,70.72,260.29,60.58,base,3.4)
  b.box(173.1,.95,59.06,3.32,2.8,.31,'#543a2b')
  b.box(173.1,2.41,59.12,3.76,.19,.64,stone)
  for(const s of [-1,1]){
    b.box(173.1+s*.74,.95,59.23,1.35,2.52,.09,'#415c6b')
    b.box(173.1+s*.15,.69,59.33,.05,.58,.08,'#d6ad6d')
    b.box(173.1+s*1.72,.95,59.11,.21,2.8,.46,stone)
  }
}
