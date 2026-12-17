import { engineeringEnd } from './keckEngineering'
import { table } from './commons'
import { steeleLink, linkDeck } from './watson'
import { ConeGeometry } from 'three'
import { arch } from './labCourt'
import { hedge, vines, lamp, rack } from './walkDetails'

const white='#f6f1e6', limestone='#dac6a7', metal='#b3b6b5', iron='#363636', pane='#243440'
const sides=[-1,1]

// Heights and setbacks estimated from the November 2026 Wilson view.
// Retain the north lab wing and its awnings. The stair lantern rises
// behind the lower south return and the small sloping-roof annex.
function broad(b,o){
  const y=o.base
  function block(x,X,z,Z,H,c){
    const w=X-x,d=Z-z,u=(x+X)/2,v=(z+Z)/2
    b.box(u,y+H/2-1,v,w,H+2,d,c)
    for(let j=.85;j<H;j+=.85)b.box(u,y+j,v,w+.03,.027,d+.03,'#abb3b9')
    for(let j=x+1;j<X;j+=1.35)b.box(j,y+H/2,Z,.026,H,.042,metal)
    for(let j=z+1;j<Z;j+=1.35)b.box(x,y+H/2,j,.042,H,.026,metal)
    b.box(u,y+H-.46,v,w+.08,.22,d+.08,'#919aa1')
  }
  b.box(-200.3,y+6,-216.3,.09,18.8,13.69,'#dce0e1')
  block(-209.71,-200.3,-223.15,-220.64,15.9,'#d4d9db')
  block(-213.25,-200.3,-220.64,-209.46,10.5,'#e4e6e6')
  block(-217.1,-213.14,-219.75,-210.25,6.25,'#eef0ee')
  b.box(-215.12,y+6.26,-215,4.13,1.08,9.68,'#d8deda',0,0,-.098)
  b.box(-217.14,y+1.47,-212,.1,2.93,1.31,'#717c80')
  b.box(-217.57,y+3,-212,1.04,.13,2,metal)
  block(-205.6,-199.9,-220.7,-211.15,17.92,'#dce1e3')
  for(const [x,z,w,a] of [[-205.69,-215.88,7.82,-Math.PI/2],[-202.76,-211.06,4.45,0]]){
    const bar=(u,h,width,height,d,c)=>b.box(x+Math.cos(a)*u+Math.sin(a)*d,y+h,z-Math.sin(a)*u+Math.cos(a)*d,width,height,.08,c,a)
    bar(0,13.85,w,6.82,0,'#517383')
    for(let j=0;j<9;j++)bar(0,10.65+j*.82,w,j===1?.2:.063,.08,metal)
    for(let j=-1;j<=1;j++)bar(w*j/3,13.85,.082,6.82,.09,metal)
  }
  b.cyl(-208,y+16.26,-222,.5,1.1,metal)
  for(let j=0;j<2;j++){
    const x=-212.5+j*2
    b.box(x,y+1.47,-209.4,1.88,3.1,.1,pane)
    b.box(x,y+3.14,-209,2.05,.18,.94,metal)
  }
}

// The low Ginsburg terrace ends at the west return of the glazed labs.
function ginsburg(b,o){
  const y=o.base
  b.box(-4.74,y+1.64,180.22,20.96,6.9,10.55,'#dfc8a7')
  b.box(-4.74,y+5.25,180.22,21.3,.35,10.83,'#f0e2cb')
  for(let j=0;j<12;j++)b.box(-14+j*1.68,y+2.23,185.51,1.56,4.3,.12,'#223353')
  for(let j=0;j<22;j++)b.box(-14.9+j*.96,y+5.92,185.27,.052,1.1,.055,iron)
  for(let j=0;j<11;j++)b.box(-15,y+5.92,175.38+j,.05,1.1,.05,iron)
  for(const h of [5.6,6.45])b.box(-15,y+h,180.27,.06,.057,10.1,iron)
  for(const h of [5.6,6.45])b.box(-4.7,y+h,185.27,20.6,.057,.06,iron)
  function curtain(x,z,w,a,n,pairs){
    const bar=(u,h,width,height,d,t,c)=>b.box(x+Math.cos(a)*u+Math.sin(a)*d,y+h,z-Math.sin(a)*u+Math.cos(a)*d,width,height,t,c,a)
    for(let j=0;j<4;j++){
      bar(w/2,2.25+j*4.5,w,4.51,0,.18,'#223353')
      bar(w/2,4.39+j*4.5,w,.23,.14,j?.17:1.02,iron)
      bar(w/2,3.36+j*4.5,w,.054,.11,.08,metal)
    }
    for(let j=0;j<=n;j++)bar(j*w/n,9,.079,18,.1,.12,iron)
    for(let j=0;j<pairs;j++)for(const s of sides){
      const u=(j+.5)*w/(pairs||1)+s*.32
      for(let k=0;k<3;k++)bar(u,6.75+k*4.5,.17,4.52,.53+k*.07,.95+k*.14,a<-.5?'#737e81':'#fafaf6')
      bar(u,2,.12,4,.38,.62,metal)
    }
  }
  curtain(5.73,175.23,10.06,-Math.PI/2,10,5)
  curtain(5.73,185.26,14.27,-.031,10,4)
  curtain(20,185.7,11.87,.027,8,0)
  // Carry the California glass, transoms and floor bands round the returns.
  for(const i of [0,1,2,3,11,12,13,14]){
    const [x,z]=o.p[i], [X,Z]=o.p[(i+1)%o.p.length]
    const L=Math.hypot(X-x,Z-z)
    curtain(x,z,L,Math.atan2(z-Z,X-x),Math.max(1,Math.round(L/1.48)),0)
  }
  for(const i of [4,6,7]){
    const [x,z]=o.p[i], [X,Z]=o.p[i+1]
    const n=Math.round(Math.hypot(X-x,Z-z)/1.65)
    for(let j=0;j<n;j++){
      const t=(j+.5)/n
      b.box(x+(X-x)*t-(i===7?.05:0),y+2.23,z+(Z-z)*t-(i===4?.33:.02),Math.hypot(X-x,Z-z)/n-.07,4.3,.22,'#223353',Math.atan2(z-Z,X-x))
    }
  }
}

export function steppedLabs(b,o){
  if(o.code==='096')broad(b,o)
  if(o.code==='036')ginsburg(b,o)
}

// Estimated Wilson entrance centers shared by the facades and stair flights.
const muddEntryZ=120.6, kerckhoffEntryZ=64.56

function woodenPair(box,center,landing){
  const h=3.83-landing
  box(center,landing+h/2,2.29,h,.08,.16,'#281b17')
  for(const side of sides){
    const u=center+side*.557
    box(u,landing+h/2,1.08,h-.08,.175,.07,'#70422d')
    for(const fraction of [.18,.5,.82]){
      const y=landing+fraction*h
      box(u,y,.85,h*.267,.216,.032,'#3b241d')
      box(u,y,.76,h*.235,.238,.036,'#593322')
    }
    const x=center+side*.105
    for(const y of [.93,1.33])box(x,landing+y,.072,.068,.29,.16,'#9d743c')
    box(x,landing+1.13,.053,.45,.37,.058,'#e2b567')
  }
}

export function streetFace(b,o,i,L,plane,box,pos,ground){
  const {code,h,base}=o,m=L/2
  if(code==='028' && i===2){
    wall('#eee4d7')
    const v=ground(-212,42)+.745-base, wood='#573a30'
    box(m,v+1.54,2.42,3.24,.64,1.29,wood)
    box(m,v+2.73,1.96,.68,1.32,.09,pane)
    for(const s of sides){
      box(m+s*.5,v+1.14,.95,2.25,1.32,.13,'#332625')
      box(m+s*.5,v+1.22,.81,1.88,1.4,.055,pane)
      box(m+s*.12,v+1.08,.055,.53,1.47,.09,'#be9a68')
      box(m+s*2.3,v+2.06,.47,4.2,3.22,.47,'#e2c8a4')
      for(const offset of [-.14,.14])box(m+s*2.3+offset,v+4.16,.17,.34,2.71,3.3,wood)
    }
    box(m,v+4.39,8.5,.18,2.62,3.16,wood)
    for(let j=-4;j<=4;j++)box(m,v+4.29,8.68,.21,2.63+j*.38,.19,'#49312b')
    for(const h of [v+6.15,v+10.05])window(m,h,1.34,2.12,2,2)
    return true
  }
  if(code==='096' && i===12){
    wall('#e0e5e6')
    for(let v=.86;v<h;v+=.85)plane(0,v,L,.028,.03,metal)
    return true
  }
  if(code==='096' && i>=2 && i<=11){
    if(i===2)plane(0,-4,L,h+4,0,'#dce0e1')
    return true
  }
  if(code==='036'){
    if(i===11){
      box(m,3.58,6.48,.17,1.24,2.55,metal)
      window(m,1.68,3.67,3.3,4,1,.21)
    }
    if(i<4||i>10)plane(0,-4,L,4,0,limestone)
    return true
  }
  function wall(c=white){plane(0,-4,L,h+4,0,c)}
  function window(u,v,w,H,n=2,k=2,d=.06){
    box(u,v,w+.14,H+.14,d,.1,iron)
    box(u,v,w,H,d+.06,.06,code==='036'?'#223353':pane)
    for(let j=1;j<n;j++)box(u-w/2+w*j/n,v,.043,H,d+.103,.04,metal)
    for(let j=1;j<k;j++)box(u,v-H/2+H*j/k,w,.043,d+.103,.04,metal)
  }
  function relief(u,v,w,H){
    box(u,v,w,H,.09,.19,limestone)
    for(const s of sides)box(u,v+s*(H/2-.06),w,.1,.21,.11,white)
    for(let j=.32;j<w;j+=.61)
      b.box(...pos(u-w/2+j,v,.2),.39,.39,.09,'#eee0ca',Math.atan2(- (pos(1,0,0)[2]-pos(0,0,0)[2]),pos(1,0,0)[0]-pos(0,0,0)[0]),Math.PI/4)
  }
  if((code==='023'&&i===10)||(code==='027'&&i===0)){
    const north=code==='023'
    const [x,,z]=pos(0,0,0)
    const center=(north?muddEntryZ:kerckhoffEntryZ)-z
    plane(0,4.22,L,h-4.22,0,white)
    plane(north?3:0,-4,north?L-3:L-3.55,8.22,0,white)
    box(m,9.17,L,.19,.16,.42,limestone)
    relief(center,8.82,13,.56)
    box(center,11.86,13,.22,.14,.4,limestone)
    for(const s of [-1,0,1]){
      const u=center+s*4.72
      for(const j of [-1,0,1])window(u+j,10.51,.56,1.96,2,5)
      for(const j of sides){
        box(u+j*1.04,6.61,.25,3.58,.17,.31,limestone)
        box(u+j*1.56,10.53,.23,2.43,.14,.26,limestone)
      }
      relief(u,8.2,2.52,.58)
      window(u,6.41,1.82,2.86,4,6)
      if(north){
        arch(b,(a,v,d)=>pos(a,v,d+1.34),u,2.62,1.51,base+4.23,.62)
        for(const j of sides)box(u+j*1.92,1.57,.82,5.3,1.03,.62,white)
      }
    }
    box(center,4.25,north?13.56:3.27,.2,.65,1.53,limestone)
    if(!north){
      box(center,5.16,3.24,.053,1.36,.07,iron)
      for(let j=-9;j<=9;j++)box(center+j*.17,4.72,.032,.9,1.36,.04,iron)
    }
    woodenPair(box,center,ground(x,z+center)+.745-base)
    for(const s of sides){
      box(center+s*1.28,1.96,.27,4,.19,.33,limestone)
      box(center+s*2.21,2.47,.23,.54,north?1.44:.32,.24,iron)
    }
    return true
  }
  if(code==='029'&&i>=3&&i<=7){
    wall()
    if(i===5){
      window(m,5.43,L,10.76,3,6,.52)
      for(let j=0;j<3;j++)for(const s of sides)
        b.box(-212.57,base+5.17+j*2.15,20.36,.09,.094,4.55,"#546168",0,0,s*.5)
      window(m,1.84,3.72,3.47,3,1,.75)
    }
    if(i===3||i===7)window(m,5.25,.82,5.51,1,3)
    return true
  }
  if(code==='028'&&i<=4){
    wall()
    if(!i||i===4)for(let j=0;j<3;j++)for(let k=0;k<3;k++)window(2+j*4.17,2.47+k*3.85,1.31,2.17)
    return true
  }
  if((code==='033E'&&i===8)||(code==='033W'&&i===3)){
    wall()
    for(const v of [3.71,4.42,h-.78,h-.17])box(m,v,L+.27,.14,.11,.37,limestone)
    for(const a of [-4.9,-3.05,3.05,4.9]){
      for(const v of [2.05,5.74,9.14])window(m+a,v,1.21,1.69,3,4)
      relief(m+a,7.46,1.81,1.04)
      window(m+a,10.52,1.05,.33,6,2)
    }
    return true
  }
  if(code==='021'&&[2,4,5,6,7,8,9].includes(i)){
    wall()
    const n=Math.round(L/1.94),pitch=L/n
    const courtyard=i===7||i===8
    const door=Math.floor(n/2)
    box(m,h,L+2.54,.34,.5,1.87,'#e8dfce')
    for(let j=0;j<n;j++){
      const u=(j+.5)*pitch
      window(u,h-2.03,pitch-.31,1.97,2,1)
      arch(b,(a,v,d)=>pos(a,v,d+.32),u,h-1.06,pitch*.42,base+h,.32)
      box(u-pitch/2,h-1.56,.17,3,.16,.35,white)
      if(courtyard && j===door){
        const [x,,z]=pos(u,0,.25),v=ground(x,z)-base
        box(u,v+1.43,pitch,2.86,.08,.17,iron)
        for(const s of sides){
          box(u+s*pitch*.24,v+1.42,pitch*.44,2.66,.19,.07,pane)
          box(u+s*.12,v+1.18,.04,.48,.26,.06,metal)
        }
        box(u,v+3.01,2.54,.14,.84,1.7,iron)
      }else window(u,1.89,pitch-.14,3.53,2,1)
      if(j%2===0){
        window(u,5.91,1.65,1.88,2,1)
        for(const s of sides)box(u+s*.99,5.93,.16,2.41,.55,1.06,white)
        box(u,6.96,2,.15,.5,.93,white)
      }
      if(j%4===0 && !(courtyard && j===door))box(u,1.58,.42,5.04,1.83,.54,'#e5dece')
    }
    box(m,3.76,L,.24,1.72,.48,white)
    for(let u=.1;u<L;u+=.48)box(u,3.91,.107,.16,1,2.22,white)
    return true
  }
  if(code==='078'&&(i<7||i>=18)){
    wall('#f2eee5')
    engineeringEnd(b,o,i)
    return true
  }
  if(code==='078'&&i>=7&&i<=17){
    wall()
    if(i===8||i===16){
      for(let j=0;j<8;j++){
        const u=(j+.5)*L/8
        box(u,6.13,1.59,11.49,.07,.15,'#d4d1c8')
        for(const s of sides)box(u+s*.82,6.13,.058,11.49,.15,.12,iron)
        for(const y of [1.95,6,10.24])window(u,y,1.46,2.23,1,2,.2)
      }
    }
    if(i===12){
      box(m,8.21,12.25,8.58,1.29,.8,'#f1e8d7')
      for(let j=-3.5;j<4;j++)box(m+j*1.31,8.14,.12,7.61,1.74,.23,iron)
      for(let j=0;j<5;j++)box(m,5.2+j*1.38,12.23,.028,1.7,.04,metal)
      window(m,1.8,L,3.79,6,2,.11)
      box(m,3.94,13.75,.46,2.56,2.85,iron)
      for(const s of sides)box(m+s*4.64,1.65,2.98,4.08,1.42,.39,'#73493c')
      for(let j=0;j<5;j++)box(m,11.35+j*.088,.95,.041,1.74,.045,iron)
    }
    return true
  }
  if(code==='079'||code==='081'){
    wall('#e6e1d2')
    // The north wall runs east to west. Leave the Watson landing and
    // the entrance directly below it clear of full-height window piers.
    const link=code==='081'&&i===18
    if(link){
      const u=o.p[i][0]-steeleLink.x
      for(const y of [ground(steeleLink.x,-126.7),linkDeck(ground)+.535]){
        const v=y-base
        window(u,v+1.24,2.05,2.48,2,1)
        for(const d of sides)box(u+d*.11,v+1.1,.043,.51,.22,.09,'#c6ac75')
      }
    }
    const n=code==='079'?({8:6,26:6})[i]:({7:6,8:3,11:4,14:3,18:4,21:9})[i]
    if(n){
      const powell=code==='079'
      const pitch=powell?4.93:Math.min(4.93,L/n)
      const start=powell||i===21?2.04:pitch/2
      for(let j=0;j<n;j++){
        const offset=start+j*pitch
        const u=i===26?L-offset:offset
        if(link&&Math.abs(pos(u,0,0)[0]-steeleLink.x)<steeleLink.width/2+1.06)continue
        window(u,6.36,1.75,12.8,2,6)
        for(const s of sides)box(u+s*.99,6.4,.14,13,.15,.39,white)
      }
    }
    if(code==='079'&&i===17){
      const v=1.46-base
      window(m,v+1.48,6.1,2.96,3,1)
      box(m,v+1.47,.07,2.94,.21,.1,iron)
      for(const d of sides){
        box(m+d*.13,v+1.22,.045,.74,.29,.11,metal)
        box(m+d*3.21,v+1.44,.26,3.44,1.03,2.12,white)
        window(m+d*7.47,6.4,.67,12.63,1,7)
      }
      box(m,v+3.14,6.68,.22,1.04,2.14,white)
      for(let j=1;j<6;j++)box(m,v+3.44+j*1.26,13.7,.026,.014,.03,'#bcb6a9')
    }
    return true
  }
  if(code==='041'&&(i===0||i===5)){
    wall('#eee3c9')
    if(!i){
      for(const s of sides)for(let j=0;j<10;j++){
        const u=m+s*(4.86+j*2.73)
        for(const v of [1.93,5.64,9.38])window(u,v,1.76,1.97,2,1)
        box(u+s*1.27,5.37,.32,12.35,.17,.38,white)
      }
      box(m,7.48,6.45,8.15,.15,.51,white)
      // Pair of glazed doors, fixed sidelights and transom under the sign.
      window(m,2.96,4.16,.82,4,1)
      for(const s of sides){
        window(m+s*1.61,1.27,.91,2.42,1,1)
        const u=m+s*.54
        box(u,1.24,1.065,2.5,.12,.22,iron)
        box(u,1.35,.88,2.05,.24,.06,pane)
        box(u,.17,.92,.26,.25,.07,metal)
        box(u,1.09,.95,.085,.28,.075,iron)
        for(const v of [.89,1.39])box(m+s*.17,v,.046,.045,.34,.17,metal)
        box(m+s*.17,1.14,.052,.55,.42,.052,'#bf995c')
      }
    }else{
      box(m,7.22,9.82,7.23,.31,.69,white)
      window(m+2,2.03,3.1,3.01,2,1)
      for(const s of sides){
        box(m+2+s*1.56,2.03,.1,3.01,.22,.09,metal)
        box(m+2+s*.14,1.8,.046,.5,.26,.061,metal)
      }
      box(m+2,3.5,4,.17,.93,1.92,white)
    }
    return true
  }
  return false
}

export const streetTrees=[
  [-232,-219,1,14],[-225,-227,3,10],[-224,-214,3,7],[-226,28,3,11],[-223,51,3,5],[-232,35,3,7],[-230,46,3,6],[-229,62,3,5],
  [-229,73,1,14],[-229,110,1,14],[-222,137,3,9],[-224,155,3,10],
  [-223,176,3,6],[-213,189.04,1,19],[-197,186,3,7],[-177,186,1,16],
  [-167,179,3,9],[-151,179,3,8],[-133,182,3,9],[-115,182,3,7],
  ...[-102,-90,-77,-58,-51].map((x,i)=>[x,181,i===4?1:3,i===4?16:8+i%3]),
  [8,189.82,1,16],[26,189.89,1,18],[65,-84,3,10],[64,-58,3,9],[87,-87,3,11],
  [86,-63,3,9],[54,-4,3,9],[81,-4,3,10],[106,15,3,8],
]

// Rectangles shared by masonry geometry and movement, with clear gaps at entries.
const walls=[
  [-77,185.32,58,.36,2.22],[-105.86,181.81,.32,7,1.94],[-48.15,181.2,.31,8.26,2.03],
  [-32,171.6,15,.43,.76],[-129,179,8,.4,.45],[-117,179,9,.4,.45],
  [-8,186.07,14,.37,1.72],[18,186.21,25,.37,.88],
  [-207,184,22,.44,1.64],[-182,184,18,.4,1.64],
  [-221.98,172,.42,16,1.34],[-219.84,149,.4,26,1.39],
  [-212,33,.4,10,1.11],[-212,50.95,.4,10.1,1.11],
  [-221,-211.74,7,.4,1.18],
]
// Two four-seat sets fit between each pair of Alles pergola posts.
const allesRows=[31,53], allesTables=[-207.25,-203.75,-200.25,-196.75]
export function streetBarrier(x,z,h,pad){
  if(h<.92 && x> -210 && x< -194 && allesRows.some(row=>Math.abs(row-z)<1.27+pad))
    for(const a of allesTables)for(const row of allesRows)
      if(Math.hypot(x-a,z-row)<1.24+pad)return true
  if(x>97 && x<101 && z> -79.5 && z< -71.3)
    return (h>4 && h<5.57) || (h>7.3 && h<8)
  if(x>=32 || x<=-226 || h>2.4 || (z<26 && Math.abs(z+211.74)>1))return false
  return walls.some(([a,c,w,d,H])=>h<H && Math.abs(x-a)<w/2+pad && Math.abs(z-c)<d/2+pad)
}

export function streetGardens(b,g){
  // Powell-Booth south portal, twin flights with a central divider.
  const x0=101.36,top=1.46,foot=g(x0,-28.6)
  b.tread(x0,top-.76,-32.77,6.47,1.52,2.58,limestone)
  for(let j=0;j<8;j++)
    b.tread(x0,foot+(top-foot)*(j+1)/8-.76,-28.78-j*.36,6.47,1.52,.36,'#d1cbbd')
  b.box(x0,top-.69,-30.29,.47,1.77,3.11,limestone)
  for(const d of sides){
    b.steps.flight(x0+d*1.71,-28.6,0,-1,2.88,2.95,true)
    for(const dx of [.3,3.12]){
      for(const j of [0,1])b.box(x0+d*dx,(j?top:foot)+.46,-28.6-j*2.88,.05,1,.05,metal)
      b.box(x0+d*dx,(top+foot)/2+.95,-30.04,.055,.055,Math.hypot(2.88,top-foot),metal,0,0,Math.atan((top-foot)/2.88))
    }
    hedge(b,g,x0+d*3.94,-30.9,d*3.3,0,1.24)
  }
  // Spalding east landing with lateral flights and a continuous guard.
  const landing=g(101,8.48)+.72
  b.tread(102.14,landing-.58,8.48,2.91,1.16,6.6,white)
  for(const s of sides){
    for(let j=0;j<5;j++)b.tread(102.14,landing-.61-j*.15,8.48+s*(3.48+j*.36),2.9,1.21,.37,limestone)
    b.box(103.51,landing+.61,8.48+s*4.13,.069,.07,1.94,iron,0,0,s*.39)
  }
  b.box(103.51,landing+.95,8.48,.07,.07,6.6,iron)
  for(let j=-16;j<=16;j++)b.box(103.51,landing+.48,8.48+j*.2,.038,.95,.04,iron)
  for(const z of [2.1,14.86]){
    b.box(102.26,landing-.53,z,3.1,1.01,1.2,white)
    hedge(b,g,101.3,z,2,0,1.15,true)
  }
  const blade=new ConeGeometry(1,1,4)
  function agave(x,z,size,dy=0){
    const y=g(x,z)+dy
    for(let j=0;j<13;j++){
      const a=j*2.4, t=j/13
      b.shape(blade,x+Math.sin(a)*size*t*.42,y+size*(.38-.22*t),z+Math.cos(a)*size*t*.42,
        size*.12,size*.88,size*.072,j%2?'#678357':'#486651',a,0,t*1.25)
    }
  }
  for(let i=0;i<55;i++){
    const x=-232+(i*4.26)%13
    if (x< -226.3 || x> -223.8) agave(x,-210.8-(i*3.09)%16,.33+.12*Math.sin(i))
  }
  for(let i=0;i<7;i++)agave(-223.1,171.32+i*1.22,1.24,.69)
  for(const [x,z,w,d,H] of walls){
    const y=g(x,z)
    b.box(x,y+H/2-.52,z,w,H+1.04,d,white)
    b.box(x,y+H,z,w+.11,.11,d+.11,'#e1d7c4')
  }
  for(let bay=0;bay<10;bay++){
    const x=-106+bay*5.8
    const y=g(x,185.32)
    b.box(x,y+.95,185.32,.46,2.74,.56,white)
    if(x< -72||x> -66)vines(b,x+.34,y+2.26,185.57,5.17,1.94)
  }
  for(let x=5.73;x<31;x+=1.23)b.box(x,g(x,186.21)+1.23,186.21,.049,.76,.05,iron)
  b.box(18.22,g(18,186.21)+1.62,186.21,25.12,.07,.069,iron)
  for(const x of [-106,-48]){
    const y=g(x,185.32)
    b.box(x,y+1.29,185.32,.89,3.51,.9,white)
    for(const h of [2.52,2.94,3.09])b.box(x,y+h,185.32,1.1,.13,1.13,limestone)
  }
  for(const x of [-46,-42,-22,-19])for(let z=174;z<186;z+=3.4){
    const y=g(x,z)
    b.cyl(x,y+.46,z,.089,.95,iron)
    b.cyl(x,y+.82,z,.094,.13,'#ffe0a4')
  }
  hedge(b,g,-39,170.95,14,0,1.21)
  for(const x of [-136,-120,-156,-149])hedge(b,g,x,182,5,0,.66)
  b.box(-153,g(-153,184)+.61,184,4.63,1.17,.43,'#c17d55')
  b.box(-153,g(-153,184)+.14,184,4.76,.31,.55,metal)
  for(const x of [-206,-181]){
    b.box(x,g(x,185)+.21,185,17,.68,1.29,'#d7cbb8')
    hedge(b,g,x-8,185,16,0,.91,true)
  }
  hedge(b,g,-223,171,0,8,1.04)
  hedge(b,g,-220.6,136,0,24,.8)
  hedge(b,g,-224,-212.4,6,0,1.63)
  const y=g(-212,42)
  b.tread(-197.56,y+.29,42,28.86,.91,27.72,'#dcbd99')
  for(const z of allesRows){
    for(const x of allesTables)table(b,x,y+.29+.91/2,z,4,false,true)
    for(const x of [-209,-202,-195])b.box(x,3.64,z,.25,3.54,.25,white)
    for(let x=-209;x<=-195;x+=.57)b.box(x,5.42,z,.15,.17,4.34,'#675041')
    for(const s of sides)b.box(-202,5.27,z+s*1.71,14.6,.19,.16,iron)
  }
  for(const s of sides){
    if(s<0) for(let i=0;i<4;i++){
      const x=-227+i*2.7,z=-208.76
      b.cyl(x,g(x,z)+.4,z,.104,.83,'#59616a')
    }
    const z=42+s*5,y=g(-212,z)
    b.box(-212,y+1.45,z,.64,1.77,3.91,white)
    for(let j=0;j<35;j++)b.box(-212,y+1.56,42+s*(7+j*.19),.05,1.51,.04,iron)
    for(const v of [1.2,2.26])b.box(-212,y+v,42+s*10.3,.062,.061,6.75,iron)
    hedge(b,g,61,-71.3+s*7,0,s*10,1.31)
    b.box(61,g(61,-71)+.25,-71.3+s*12,1.43,.53,11,'#cfc7ba')
    hedge(b,g,88,-75+s*10,0,s*8,1.17)
    hedge(b,g,68.7+s*6,-.3,s*15,0,.86)
  }
  for(const [x,z,w] of [[-212,42,5.94],[-212.72,muddEntryZ,2.86],[-212.2,kerckhoffEntryZ,3.1],[-212.28,20.35,6],[-222,182.18,3.3]]){
    const mudd=x===-222
    const a=mudd?g(x-1.8,z):g(x,z)
    if(mudd){
      b.steps.flight(x-1.8,z,1,0,1.8,w-.19,true)
      // The graded pavement already forms the landing at the top tread.
    }
    for(let j=0;j<5;j++)b.tread(x-.18-j*.36,a+.14-j*.15,z,.37,1.21,w,'#b77d61')
    for(const s of sides){
      for(const j of [0,4])b.box(x-.18-j*.36,a+1.18-j*.15,z+s*(w/2-.16),.06,.98,.06,iron)
      b.box(x-.9,a+1.36,z+s*(w/2-.16),1.81,.064,.06,iron,0,.395)
    }
  }
  for(let j=0;j<6;j++){
    rack(b,g,62+j*.96,-66)
    rack(b,g,86+j*.92,-81)
    rack(b,g,60+j*.93,-2.51)
    b.box(63+j*.107,g(63,-78)+.51,-78,.091,.11,2.41,'#935836')
  }
  for(const s of sides)b.box(63.3,g(63,-78)+.21,-78+s*.91,.51,.48,.11,iron)
  lamp(b,g,85,-70)
  b.box(75,-.01+g(75,-2)+1.4,-2,.29,2.9,.29,'#2068ae')
  const deck=g(99,-75)+4.36
  for(const h of [deck,deck+3.27])b.box(99,h,-75.2,4,.28,9.4,white)
  for(const s of sides){
    for(let j=0;j<42;j++)b.box(99+s*1.91,deck+.61,-79.25+j*.2,.042,1.02,.045,white)
    b.box(99+s*1.91,deck+1.12,-75.2,.09,.082,8.4,white)
    for(const k of sides)b.box(99+s*1.84,deck+1.64,-75.2+k*3.33,.14,3.29,.14,white)
  }
  for(let i=0;i<6;i++)b.box(103+i*.69,g(103,-73)+1.56,-73.61,.1,3.3,1.25,'#456158',i%2?.56:-.56,0,.21)
}
