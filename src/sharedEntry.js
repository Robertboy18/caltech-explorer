// Dimensions estimated from the Page and Lloyd entrance photos.
// The Page landing backs onto the screen, with the doors opening north.
const columns=[198.8,202,205.2,208.4,211.6,214.8,217.87,221.67]
const iron='#252426', stone='#e2dccc'
export function sharedBarrier(x,z,h,pad){
  if(x<188||x>223||z<76||z>87.1) return false
  if(h>=3.7) return h<5 && z<86 && (z>83.9 || (x>193.7 && x<215.4))
  return (x>189.8-pad && x<198.1+pad && z>85.4-pad && z<86.65+pad) ||
    (x<198.4+pad && x>193.7-pad && z>81.9-pad && z<85.5+pad) ||
    (x>201.8-pad && x<206.1+pad && Math.abs(z-85.55)<.25+pad) ||
    (columns.some(a=>Math.abs(x-a)<.15+pad) && Math.abs(z-85.4)<.15+pad) ||
    (x>215 && x<222.1 && z<84.36+pad && z>83) ||
    (h<1.1 && Math.abs(Math.abs(x-196.1)-1.42)<pad+.04 && z>78 && z<82)
}
export function pageStairs(b,ground){
  const y=ground(196.1,78)
  for(let i=0;i<6;i++)
    b.tread(196.1,y+.15*(i+1)-.6,78.2+.4*i,3,1.2,.402,stone)
  b.tread(196.1,y+.3,81.25,3,1.2,1.7,stone)
  for(const x of [194.68,197.52]){
    for(let i=0;i<=3;i++)
      b.cyl(x,y+.49+Math.min(i,2)*.45,78+Math.min(i,2)*1.2+(i===3?1.4:0),.036,1,iron)
    b.box(x,y+1.43,79.2,Math.hypot(2.4,.9),.065,.065,iron,-Math.PI/2,Math.atan2(.9,2.4))
    b.box(x,y+1.88,81.1,.065,.065,1.4,iron)
  }
}
export function sharedEntry(b,ground,sign){
  const y=ground(196.1,78)
  const box=(x,v,z,w,h,d,c)=>b.box(x,y+v,z,w,h,d,c)
  const wall='#dbc49f', glass='#394646'
  box(204.55,4.24,80.65,21.5,.96,7.3,stone)
  box(205.5,4.24,85,33, .96,2,'#beb09c')
  for(const v of [3.76,4.74]) box(205.5,v,85,33.1,.08,2.1,stone)
  for(let i=0;i<=16;i++) box(189+i*33/16,4.24,86.01,.045,.98,.06,stone)
  for(const x of columns) b.cyl(x,y+1.59,85.4,.15,4.4,stone)
  box(196.1,1.6,83.02,4.6,4.4,1.86,wall)
  box(218.65,1.6,84.08,6.9,4.4,.44,wall)
  function pair(x,z,side,v){
    box(x,v+1.31,z,2.53,2.68,.15,iron)
    for(const s of [-1,1]){
      box(x+s*.6,v+1.35,z+side*.084,1.09,2.38,.04,glass)
      box(x+s*.6,v+1,z+side*.12,1.1,.07,.05,iron)
      box(x+s*.13,v+1.09,z+side*.17,.044,.48,.08,'#c5b28c')
    }
  }
  pair(196.1,82,-1,.9)
  pair(216.9,84.34,1,ground(216.9,84.5)-y)
  pair(220.2,84.34,1,ground(220.2,84.5)-y)
  sign(220.2,84.45,2.99,2.28,'LLOYD HOUSE',0,stone,iron,.41)
  sign(216.9,84.45,2.99,1.42,'OFFICE',0,stone,iron,.34)
  sign(195,86.13,y-ground(195,86.13)+4.23,1.79,'PAGE HOUSE',0,stone,iron,.47)
  // Perforated concrete screens with open octagonal rings.
  function screen(start,n,rows){
    for(let j=0;j<=rows;j++)
      box(start+n*.18,j*.36,85.53,n*.36,.046,.13,stone)
    for(let i=0;i<n;i++) for(let j=0;j<rows;j++)
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4
        b.box(start+(i+.5)*.36+.15*Math.sin(a),y+(j+.5)*.36+.15*Math.cos(a),85.54,
          .15,.05,.13,stone,0,-a)
      }
  }
  screen(190,22,10)
  screen(201.8,12,7)
  box(193.95,.21,86.1,8.3,.81,1.04,stone)
  for(let i=0;i<50;i++){
    const t=Math.sin(i*24)
    b.box(190.1+i*.156,y+.68,86.1+.18*t,.28,.28+.13*t,.29,
      t>0?'#56703b':'#395532',i,t)
  }
  // Round clock on the fascia.
  for(let i=0;i<24;i++){
    const a=i*Math.PI/24
    b.box(210,y+4.24,86.1,.78,.055,.15,iron,0,a)
    b.box(210,y+4.24,86.19,.68,.052,.05,'#fffdf2',0,a)
  }
  box(210,4.38,86.23,.024,.28,.03,iron)
  b.box(209.92,y+4.19,86.23,.2,.034,.03,iron,0,.55)
  box(203.96,1.54,85.69,3.33,1.42,.18,iron)
  box(203.96,1.54,85.79,3.16,1.28,.04,'#82664b')
  for(let i=0;i<7;i++) box(202.68+i*.42,1.85,85.83,.31,.43,.02,'#eee8da')
  for(let i=0;i<5;i++) box(203.96,.48+i*.11,86.27,1.89,.09,.08,'#996441')
  box(203.96,.45,86.48,1.89,.09,.46,'#ab794f')
  for(const x of [203.2,204.72]) box(x,.18,86.48,.08,.51,.42,iron)
}
