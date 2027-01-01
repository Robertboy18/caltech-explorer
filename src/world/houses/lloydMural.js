// Original simplified heraldry, hills and dragon. The mural occupies four
// panels between windows. The lower sill and all proportions are estimated.
function fill(c, color, x, y, ...curves) {
  c.fillStyle=color
  c.beginPath()
  c.moveTo(x,y)
  for (const pts of curves) {
    if (pts.length===2) c.lineTo(...pts)
    else c.bezierCurveTo(...pts)
  }
  c.fill()
}

export function shield(c,x,y,size,field='#1c4982') {
  c.save()
  c.translate(x,y)
  c.scale(size,size)
  for(const color of ['#c79033',field]) {
    fill(c,color,-46,-48,[0,-41],[46,-48],[43,2],[42,25,20,48,0,55],
      [-20,48,-42,25,-43,2])
    c.scale(.92,.92)
  }
  // Gold lion with raised head, paw, heel and curling tail.
  const gold='#efae3a'
  fill(c,gold,-24,-25,[-11,-31],[-8,-37],[-1,-30],[7,-28],[3,-20],[10,-21],
    [4,-14],[10,3],[16,10],[7,21],[14,29],[10,33],[-1,22],[5,13],
    [-9,17],[-17,31],[-28,24],[-21,22],[-17,13],[-6,4],[-10,-7],[-22,1],
    [-33,-4],[-29,-9],[-23,-6],[-15,-14],[-31,-18],[-34,-25],[-29,-26],
    [-24,-22],[-10,-22],[-22,-20])
  c.beginPath()
  c.strokeStyle=gold
  c.lineWidth=4
  c.moveTo(11,9)
  c.bezierCurveTo(40,-1,8,-23,25,-28)
  c.bezierCurveTo(31,-33,37,-20,26,-18)
  c.stroke()
  c.restore()
}

export function mural(c,W,H) {
  c.scale(W/1200,H/310)
  const sky=c.createLinearGradient(0,0,0,310)
  sky.addColorStop(0,'#244957')
  sky.addColorStop(.71,'#b4c7bb')
  sky.addColorStop(1,'#edcf80')
  c.fillStyle=sky
  c.fillRect(0,0,1200,310)
  fill(c,'#35552f',0,226,[380,148,522,306,830,196],[997,220],[1200,205],[1200,310],[0,310])
  fill(c,'#597438',0,211,[530,280,648,192,1097,247],[1200,212],[1200,310],[0,310])
  const ink='#19292c', wing='#253d3d', fire='#a44027', amber='#d08a40'
  for (let i=0;i<55;i++) {
    const x=i*23-8,y=206+Math.sin(i*6.63)*15
    fill(c,i%3?'#2d532f':'#3f642e',x-25,y+21,[x-7,y-18-(i*7%19)],[x+23,y+18])
  }
  // Swept wing and curled, serrated tail behind the shield.
  fill(c,ink,0,12,[293,-40],[525,32],[302,12,209,40,127,131],[144,67,81,69,27,99],
    [41,73,39,38,0,60])
  fill(c,wing,38,69,[53,12],[294,1],[164,42,177,35,127,99],[149,62,85,54,38,69])
  fill(c,fire,0,176,[243,8,442,286,641,12],[685,67],[487,318,207,89,0,195])
  fill(c,ink,0,176,[223,0,445,265,603,0],[671,0],[455,348,259,43,0,176])
  for(let i=0;i<27;i++) {
    const x=i*8,y=164-.628*x+.00165*x*x
    fill(c,ink,x,y+6,[x-2,y-9],[x+24,y-3])
  }
  fill(c,fire,365,0,[540,0],[506,202],[487,285],[389,210])
  // Second bay, rolled mantling, helmet and ribbon.
  for(const sign of [-1,1]) {
    c.save()
    c.translate(450,141)
    c.scale(sign,1)
    for(let i=0;i<6;i++) {
      const t=i*31-87
      fill(c,i%2?'#d69538':'#c28131',35,t+39,[94,t+2,80,t+30,110,t-8],
        [106,t+10],[93,t+18],[95,t+31],[79,t+21],[64,t+25],[53,t+47])
    }
    c.restore()
  }
  fill(c,'#a3a59d',404,71,[437,25,490,40,482,75],[468,101],[430,108])
  fill(c,'#5b605c',403,67,[460,55],[439,76])
  fill(c,'#838781',407,71,[457,83],[433,96])
  for(let i=0;i<5;i++) {
    const x=418+6*i
    fill(c,'#4e4e47',x,76+i,[x+3,77+i],[x+2,82+i*2],[x,81+i*2])
  }
  for(let i=0;i<6;i++) {
    const y=56+i*25
    for(const s of [-1,1]) {
      const x=450+s*83
      c.beginPath()
      c.strokeStyle=i%2?'#c48831':'#da9e38'
      c.lineWidth=7-i*.44
      c.moveTo(x-s*19,y+30)
      c.bezierCurveTo(x+s*7,y+5,x-s*14,y+19,x-s*3,y+8)
      c.bezierCurveTo(x+s*16,y-15,x+s*27,y+15,x+s*12,y+11)
      c.stroke()
    }
  }
  shield(c,450,151,1.28)
  fill(c,'#e4c98e',355,224,[433,249,469,248,546,221],[531,245],[461,270,402,265,370,247])
  // Fourth bay wing. Head in the third bay faces the crest.
  fill(c,ink,807,0,[1200,0],[1200,185],[1128,128,1093,126,1051,152],
    [1062,85,1003,75,973,123],[957,69,911,66,845,68])
  fill(c,wing,888,5,[1194,6],[1194,158],[1115,103,1098,111,1057,133],
    [1060,68,995,51,972,96],[954,55,893,22,888,5])
  fill(c,fire,690,207,[834,157,841,89,787,21],[921,52],[853,218,786,201,690,227])
  fill(c,ink,605,109,[639,63,701,84,745,60],[691,25],[759,45],[761,7],[805,38],
    [859,3],[828,60],[867,47],[842,125],[798,109],[770,171],[692,213],[678,196],
    [747,150],[761,120],[697,146],[657,128],[626,141])
  fill(c,wing,609,101,[680,66,734,120,791,69],[750,112],[637,122])
  fill(c,fire,675,133,[781,107],[752,159],[688,205],[741,151],[754,125])
  fill(c,ink,623,109,[669,123,707,120,758,101],[748,117],
    [690,158,681,149,623,119])
  fill(c,'#753222',635,114,[676,135,716,131,751,108],[746,118],
    [694,155,672,140,635,119])
  for (let i=0;i<11;i++) {
    const x=i*10+641,y=115+13*Math.sin(i*.319)
    fill(c,'#dfd396',x,y,[x+5,y+10+(i*3%7)],[x+10,y-1])
  }
  fill(c,amber,716,90,[748,76],[732,96])
  fill(c,ink,726,87,[731,86],[729,92])
  fill(c,ink,622,106,[634,98],[637,104])
}
