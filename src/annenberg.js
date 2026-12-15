// The east setback follows the mapped footprint. Flights, screens and
// landings are estimated from the north elevation in the reference photo.
const wall = 156.53, east = 160.04, divider = (wall + east) / 2
const nose = -241.43, turn = -233.7, rear = -231.6, upper = -239.55
const steel = '#283237', beam = '#596165', wood = '#a06c44'
const floors = ground => {
  const base = ground(133, -217)
  return [ground(159.16, nose), base + 3.85, base + 7.7]
}

export function stairBay(x, z) {
  return x >= wall && x <= east && z >= nose && z <= rear
}

// Keep the two heights separated until the shared second-floor landing.
export function stairBarrier(x, z) {
  if (x < wall || x > east + .25 || z < nose - .25 || z > rear) return false
  if (x > east - .2) return true
  if (z > turn + .19) return false
  return Math.abs(x-divider) < .2 || (x < divider && z < nose + .22)
}

function flights(ground) {
  const [start, middle, top] = floors(ground)
  return [
    [(east+divider)/2, nose, turn, start, middle],
    [(wall+divider)/2, turn, upper, middle, top],
  ]
}

export function stairTreads(b, ground) {
  const [, middle, top] = floors(ground)
  const width = (east-wall)/2
  for (const [x,z,Z,y,Y] of flights(ground)) {
    for (let i=0; i<21; i++) {
      const step = z + (Z-z)*(i+.5)/21
      const h = y + (Y-y)*(i+1)/21
      b.tread(x,h-.052,step,width,.104,Math.abs(Z-z)/21+.001,wood)
    }
  }
  b.tread(divider,middle-.11,(turn+rear)/2,2*width,.22,rear-turn,beam)
  b.tread((wall+divider)/2,top-.11,(upper+nose)/2,width,.22,upper-nose,beam)
}

export function stairTower(b, glass, ground) {
  const [, middle, top] = floors(ground), roof = top+3.85
  const box = (...args) => b.box(...args)
  box(wall-.08,roof-6.5,(nose+rear)/2,.16,13,rear-nose,'#a49b88')
  box(divider,roof-6.5,rear,east-wall,13,.16,'#877f70')
  for (const [x,z,Z,y,Y] of flights(ground)) {
    const angle = -Math.atan((Y-y)/(Z-z)), length = Math.hypot(Y-y,Z-z)
    for (const s of [-1,1]) {
      const u=x+s*.804
      for (const [offset,size] of [[-.14,.19],[.56,.034],[1.08,.065]])
        box(u,(y+Y)/2+offset,(z+Z)/2,.07,size,length,steel,0,0,angle)
      for(let i=0;i<=21;i++){
        const t=i/21
        box(u,y+(Y-y)*t+.5,z+(Z-z)*t,.034,1.16,.034,beam)
      }
    }
  }
  // Single doors face the landings, recessed behind projecting steel headers.
  for(const [y,z] of [[middle,-232.65],[top,-240.48]]){
    box(wall+.025,y+1.3,z,.09,2.6,1.32,steel)
    box(wall+.084,y+1.31,z,.04,2.42,1.15,'#527483')
    box(wall+.13,y+1.08,z+.43,.06,.68,.045,'#d1bf92')
    box(wall+.85,y+2.84,z,1.77,.17,1.86,beam)
    box(wall+.77,y+2.74,z,.42,.035,.82,'#ffebc0')
  }
  for(const z of [nose,turn,rear]){
    box(east-.08,roof-6.25,z,.15,12.5,.15,steel)
    box(divider,roof-.22,z,east-wall,.31,.16,beam)
  }
  for(const [z,y] of [[turn,middle],[rear,middle],[upper,top],[nose,top]]){
    const span=y===top?divider-wall:east-wall
    box(wall+span/2,y-.24,z,span,.27,.12,steel)
  }
  box((wall+divider)/2,top+.54,nose,divider-wall,1.08,.08,beam)
  // Wood soffit and exposed ribs under the glass cantilever.
  box(divider,roof-.1,-237.32,3.55,.2,11.46,steel)
  for(let i=0;i<22;i++)
    box(divider,roof-.24,-242.86+i*.52,3.5,.11,.2,wood)
  box(158.29,middle-.19,-242.24,3.55,.22,1.68,beam)
  for(let i=0;i<18;i++) box(156.65+i*.19,middle-.33,-242.24,.13,.08,1.68,wood)
  const screen = (start,end,n,north) => {
    for(let i=0;i<=n;i++){
      const u=start+(end-start)*i/n
      const panel=(batch,v,y,w,h,d,color) => north
        ? batch.box(v,y,-243.05,w,h,d,color)
        : batch.box(east,y,v,d,h,w,color)
      panel(b,u,(middle+roof)/2,.063,roof-middle,.12,steel)
      if(i===n) break
      const w=(end-start)/n, center=u+w/2
      panel(glass,center,(middle+roof)/2,w-.05,roof-middle,.027,'#658ca5')
      for(const y of [middle,top,roof,roof-1.1])
        panel(b,center,y,w,.075,.13,steel)
      if(i%4===0) panel(b,center,roof-.59,w-.07,1,.08,'#354b5d')
    }
  }
  // Glazed bays over the ground-floor double doors.
  box(154.63,middle-2.15,-242.95,3.8,4.3,.15,steel)
  box(154.63,(middle+roof)/2,-242.68,3.8,roof-middle,.12,'#415c6b')
  box(154.63,roof-.09,-242.25,3.8,.18,1.63,steel)
  box(154.63,middle-.15,-242.95,3.8,.3,1.12,beam)
  screen(152.73,east,6,true)
  screen(-243.05,rear,8,false)
  // Column at the mouth of the stair and a screened return under the upper flight.
  box(divider,middle-2.1,nose,.15,4.15,.15,'#c1bdb0')
  for(let i=0;i<10;i++) box(wall+.09+i*.166,middle-2.1,nose,.115,4.16,.13,beam)
  box(156.46,middle-2.14,-243.04,.18,4.1,.18,'#c1bdb0')
  box(154.53,middle-2.04,-243.08,3.53,3.78,.18,steel)
  for(const s of [-1,1]){
    box(154.53+s*.71,middle-2.48,-243.19,1.31,2.61,.07,'#527483')
    box(154.53+s*.12,middle-2.66,-243.26,.05,.65,.06,'#cbc5ba')
    box(154.53+s*.83,middle-.74,-243.19,1.58,.72,.07,'#ab936a')
  }
}
