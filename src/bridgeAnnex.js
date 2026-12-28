const frame='#252421'

// Estimated casements and radial fanlight from the north arcade photograph.
function bridgeWindow(plane,box,u,y,pitch){
  const w=Math.min(2.38,pitch-.54), bottom=y+.85
  box(u,bottom+.84,w+.16,1.84,.04,.1,frame)
  plane(u-w/2,bottom,w,1.68,.1,'#405155')
  for(let i=1;i<8;i++){
    const bar=i%2?.022:.085
    plane(u+w*(i-4)/8-bar/2,bottom,bar,1.68,.115,frame)
  }
  for(let i=1;i<5;i++)plane(u-w/2,bottom+i*1.68/5,w,.029,.12,frame)
  box(u,bottom-.07,w+.22,.09,.09,.19,frame)
}

export function bridgeAnnex(b,o,pitch,n,plane,box,pos,ground,edge){
  const wood='#48342b'
  // The north door is in the first bay, at the Facilities entrance point.
  // The courtyard door stays in the middle.
  const entrance=edge===0?0:Math.floor(n/2)
  for(let k=0;k<n;k++){
    const u=(k+.5)*pitch, [x,,z]=pos(u,0,.25)
    const y=edge===0?0:ground(x,z)-o.base
    if(n<4 || k!==entrance){
      bridgeWindow(plane,box,u,y,pitch)
      continue
    }
    box(u,y+1.14,1.8,2.28,.04,.11,frame)
    for(const side of [-1,1]){
      const a=u+side*.405
      box(a,y+1.12,.795,2.19,.1,.055,wood)
      for(const v of [.4,1.1,1.8]){
        box(a,y+v,.61,.58,.134,.025,'#291e1a')
        box(a,y+v,.54,.51,.15,.025,'#38271e')
      }
      box(u+side*.087,y+1.05,.033,.23,.18,.08,'#b08c55')
    }
    const pt=(i,r,d)=>pos(u+r*Math.cos(i*Math.PI/24),y+2.28+r*Math.sin(i*Math.PI/24),d)
    for(let i=0;i<24;i++){
      for(const [r,R,d,color] of [[0,.85,.07,'#374842'],[.81,.9,.12,frame],[.39,.43,.1,frame]])
        b.quad(pt(i,r,d),pt(i,R,d),pt(i+1,R,d),pt(i+1,r,d),color)
    }
    for(let i=4;i<24;i+=4)
      b.quad(pt(i-.4,.09,.11),pt(i-.19,.815,.11),pt(i+.19,.815,.11),pt(i+.4,.09,.11),frame)
    box(u,y+2.28,1.8,.1,.095,.1,frame)
  }
}
