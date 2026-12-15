// Estimated from the entrance photos. Positive z points toward Olive Walk.
const columns=[200,202,205.2,208.4,211.6,214.8,217.87,221.67]
const iron='#252426', stone='#e2dccc'
export function sharedBarrier(x,z,h,pad){
  if(x<188||x>223||z<76||z>89.5) return false
  if(h>=3.7) return h<5 && z<88 && (z>83.9 || (x>193.7 && x<215.4))
  return (x>189.8-pad && x<198.1+pad && z>87.4-pad && z<88.65+pad) ||
    (x<199.4+pad && x>193.7-pad && z>82-pad && z<84.4+pad) ||
    (Math.abs(x-193.8)<.2+pad && z>84 && z<87.5) ||
    (x>201.8-pad && x<206.1+pad && z>86.6-pad && z<87.85+pad) ||
    (columns.some(a=>Math.abs(x-a)<.15+pad) && Math.abs(z-87.4)<.15+pad) ||
    (x>215 && x<222.1 && z<84.36+pad && z>83) ||
    (h<2.5 && Math.abs(Math.abs(x-204.55)-1.2)<.06+pad && z<77.35) ||
    (h<2.5 && Math.abs(z-77.35)<.09+pad && Math.abs(x-204.55)<10.7 &&
      Math.abs(x-204.55)>1.2-pad) ||
    (h<1.95 && Math.abs(Math.abs(z-85.85)-1.45)<pad+.04 && x<199.4 && x>(z<85.85?197:194))
}
export function pageStairs(b,ground){
  const y=ground(199.4,85.85)
  for(let i=0;i<6;i++)
    b.tread(199.2-i*.4,y+.15*(i+1)-.6,85.85,.402,1.2,3,stone)
  b.tread(195.5,y+.3,85.85,3,1.2,3,stone)
  for(const z of [84.4,87.3]){
    for(let i=0;i<=2;i++)
      b.cyl(199.4-i*1.2,y+.49+i*.45,z,.036,1,iron)
    b.box(198.2,y+1.43,z,Math.hypot(2.4,.9),.065,.065,iron,0,Math.atan2(-.9,2.4))
  }
  b.box(195.5,y+1.88,87.3,3,.065,.065,iron)
  b.cyl(194,y+1.39,87.3,.036,1,iron)
}
export function sharedEntry(b,ground,sign){
  const y=ground(199.4,85.85)
  const box=(x,v,z,w,h,d,c)=>b.box(x,y+v,z,w,h,d,c)
  const wall='#dbc49f', glass='#394646'
  box(204.55,4.24,80.65,21.5,.96,7.3,stone)
  box(205.5,4.24,86,33,.96,4,'#beb09c')
  for(const v of [3.76,4.74]) box(205.5,v,86,33.1,.08,4.1,stone)
  for(let i=0;i<=16;i++) box(189+i*33/16,4.24,88.01,.045,.98,.06,stone)
  for(const x of columns) b.cyl(x,y+1.59,87.4,.15,4.4,stone)
  box(196.6,1.6,83.21,5.6,4.4,2.28,stone)
  box(193.8,1.6,85.9,.4,4.4,3.1,stone)
  box(218.65,1.6,84.08,6.9,4.4,.44,wall)
  function pair(x,z,side,v){
    box(x,v+1.31,z,2.53,2.68,.15,iron)
    for(const s of [-1,1]){
      box(x+s*.6,v+1.35,z+side*.084,1.09,2.38,.04,glass)
      box(x+s*.6,v+1,z+side*.12,1.1,.07,.05,iron)
      box(x+s*.13,v+1.09,z+side*.17,.044,.48,.08,'#c5b28c')
    }
  }
  pair(195.5,84.39,1,.9)
  pair(216.9,84.34,1,ground(216.9,84.5)-y)
  pair(220.2,84.34,1,ground(220.2,84.5)-y)
  sign(220.2,84.45,2.99,2.28,'LLOYD HOUSE',0,stone,iron,.41)
  sign(216.9,84.45,2.99,1.42,'OFFICE',0,stone,iron,.34)
  sign(195,88.13,y-ground(195,88.13)+4.23,1.79,'PAGE HOUSE',0,stone,iron,.47)
  // Perforated concrete screens with open octagonal rings.
  function screen(start,n,rows){
    for(let j=0;j<=rows;j++)
      box(start+n*.18,j*.36,87.53,n*.36,.046,.13,stone)
    for(let i=0;i<n;i++) for(let j=0;j<rows;j++)
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4
        b.box(start+(i+.5)*.36+.15*Math.sin(a),y+(j+.5)*.36+.15*Math.cos(a),87.54,
          .15,.05,.13,stone,0,-a)
      }
  }
  screen(190,22,10)
  screen(201.8,12,7)
  box(193.95,.21,88.1,8.3,.81,1.04,stone)
  for(let i=0;i<50;i++){
    const t=Math.sin(i*24)
    b.box(190.1+i*.156,y+.68,88.1+.18*t,.28,.28+.13*t,.29,
      t>0?'#56703b':'#395532',i,t)
  }
  // Round clock on the fascia.
  for(let i=0;i<24;i++){
    const a=i*Math.PI/24
    b.box(210,y+4.24,88.1,.78,.055,.15,iron,0,a)
    b.box(210,y+4.24,88.19,.68,.052,.05,'#fffdf2',0,a)
  }
  box(210,4.38,88.23,.024,.28,.03,iron)
  b.box(209.92,y+4.19,88.23,.2,.034,.03,iron,0,.55)
  box(203.96,1.54,87.69,3.33,1.42,.18,iron)
  box(203.96,1.54,87.79,3.16,1.28,.04,'#82664b')
  for(let i=0;i<7;i++) box(202.68+i*.42,1.85,87.83,.31,.43,.02,'#eee8da')
  for(let i=0;i<5;i++) box(203.96,.48+i*.11,88.27,1.89,.09,.08,'#996441')
  box(203.96,.45,88.48,1.89,.09,.46,'#ab794f')
  for(const x of [203.2,204.72]) box(x,.18,88.48,.08,.51,.42,iron)

  // North-facing bank of letter boxes behind the bulletin board.
  box(204.25,1,87.04,3.6,2.1,.76,iron)
  for(let i=0;i<10;i++) for(let j=0;j<5;j++){
    const x=202.675+i*.35, v=.49+j*.34
    box(x,v,86.64,.331,.32,.05,'#987450')
    box(x,v+.075,86.605,.24,.04,.03,iron)
    box(x+.1,v-.065,86.6,.046,.046,.04,'#e1ca91')
  }
  for(const side of [-1,1]){
    for(const v of [.18,2.09,2.35]) box(204.55+side*5.95,v,77.35,9.5,.061,.08,iron)
    for(let i=0;i<=60;i++) box(204.55+side*(1.2+i*9.5/60),1.19,77.35,i%12?.035:.115,2.55,.09,iron)
    // Open leaves folded back into the court.
    const x=204.55+side*1.2
    for(const v of [.18,2.35]) box(x,v,76.75,.09,.07,1.2,iron)
    for(let i=1;i<=8;i++) box(x,1.22,77.35-i*.15,.055,2.35,.055,iron)
  }
}
