// Keep the tall west stair tower. The lower laboratory and entrance canopy
// heights are estimated from the doors in the service-drive views.
const split=-101, west=-138, east=-115.68, height=4.65
const stone='#efece2', metal='#342d2a', pane='#333842'
const columns=Array.from({length:8},(_,j)=>-137.53+3.03*j)
export function noyesRoof(p){
  return [...p.slice(0,28),[east,split],[west,split],...p.slice(36)]
}
export function aboveNoyesWing(o,x,z,y){
  return x>west && z<split && y>o.base+height+.15
}
export function canopyBarrier(x,z,h,pad){
  if(x<west-pad||x>east+pad||z> -107.9||z< -113.25-pad)return false
  return (h>=4 && h<4.95) || (h<4.5 && Math.abs(z+112.47)<.16+pad &&
    columns.some(a=>Math.abs(x-a)<.16+pad))
}

export function noyesNorth(b,o,i,len,plane,box,pos,ground){
  const {base,h}=o
  if(i===27){
    const mid=(west+east)/2,width=east-west
    plane(0,-4,len,height+4,0,'#ceba94')
    plane(0,height,o.p[i][1]-split,h-height,0,'#ceba94')
    for(let u=.08;u<len;u+=.155)
      plane(u,-1,.03,(u<o.p[i][1]-split?h:height)+1,.009,'#968365')
    b.box(mid,base+(height+h)/2,split+.06,width,h-height,.12,stone)
    b.box(west+.06,base+(height+h)/2,(split-107.97)/2,.12,h-height,6.97,'#ceba94')
    b.box(mid,base+height-.22,(split-113.25)/2,width,.44,12.25,stone)
    b.box(mid,base+height-.025,-113.23,width+.12,.12,.2,'#fffcf4')
    for(const x of columns)b.box(x,base+1.94,-112.47,.32,4.58,.32,stone)
    for(let j=1;j<columns.length;j++){
      const x=columns[j]-1.515
      b.box(x,base+4.18,-111.44,.91,.08,.71,'#89867a')
      b.box(x,base+4.12,-111.44,.75,.06,.58,'#fff3cf')
    }
    return true
  }
  if(i>=28 && i<=34){
    plane(0,-4,len,height+3.6,0,'#453731')
    if(i===30||i===34){
      const count=i===34?3:2
      for(let j=0;j<count;j++){
        const w=len/count,u=w*(j+.5)
        box(u,2,w-.14,4,.04,.1,'#415c6b')
        box(u,2.78,w,.21,.14,.17,metal)
        box(u-w/2,2,.14,4.4,.11,.2,metal)
        if(i===34&&j===1){
          for(const side of [-1,1])box(u+side*1.09,1.31,.09,2.69,.15,.15,metal)
          box(u,1.31,.078,2.69,.15,.15,metal)
          for(const s of [-1,1])box(u+s*.13,1.15,.05,.55,.24,.09,'#dacda8')
        }
      }
    }
    return true
  }
  if(i===38){
    plane(0,-4,len,h+4,0,'#1e2428')
    for(let k=1;k<9;k++)box(len/2,h*k/9,len,.055,.055,.11,metal)
    box(len/2,h/2,.064,h,.06,.12,metal)
    return true
  }
  if(i===42||i===44){
    const [x,y,z]=pos(1,0,.4),floor=ground(x,z)-y-.04
    if(i===44){
      box(1.25,floor+1.15,1.22,2.3,.09,.19,stone)
      box(1.7,floor+1,.09,.11,.22,.12,metal)
      return false
    }
    plane(0,-4,len,h+4,0,stone)
    box(len/2,3.05,len,.027,.04,.06,'#beb6a5')
    for(const u of [1.23,4.14,7.05]){
      for(const v of [1.96,6.07]){
        if(u===1.23&&v<3)continue
        box(u,v,1,1.47,.05,.12,metal)
        plane(u-.43,v-.65,.86,1.3,.12,pane)
        box(u,v-.29,.93,.052,.15,.07,metal)
      }
    }
    box(1.23,floor+1.48,2.22,2.96,.06,.14,metal)
    for(const s of [-1,1]){
      plane(1.23+s*.49-.45,floor+.18,.9,2.52,.14,pane)
      box(1.23+s*.49,floor+1.44,.041,2.54,.16,.06,metal)
      box(1.23+s*.11,floor+1.19,.045,.54,.23,.07,'#bfaa78')
    }
    box(1.23,floor+2.29,2,.065,.16,.08,metal)
    for(const u of [.17,2.29])box(u,floor+1.49,.17,3,.31,.65,stone)
    box(1.23,floor+2.91,2.29,.19,.34,.68,stone)
    return true
  }
  return false
}
