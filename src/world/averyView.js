import { libraryColumns, libraryPots } from './averyThreshold'

// Two transparent strips below the existing courtyard, in the same map.
// Varying the viewing angle slides each row independently. No extra planes,
// transparent draw ordering, or second render of the outdoor scene.
export function paintGallery(c,slab,leaf) {
  // The court is 53 cm below the gallery. The west-facing visitor
  // sees north to the right, and the orange row before the green row.
  const along = z => 24 - (z + 289.46)
  for(const z of [-290,-283]) {
    const x=along(z)
    slab(x-.038,16.89,.076,2.95,'#573822')
    for(const sign of [-1,1]) {
      const u=x+sign*1.02
      slab(u-.23,18.87,.46,.57,'#704539')
      for(const t of [-.17,.17]) slab(u+t,19.3,.063,.55,'#452d25')
      for(let j=0;j<4;j++) slab(u-.132+j*.09,18.92,.045,.35,'#b48865')
      slab(x+sign*.39,19.1,.066,.73,'#5d392c')
    }
    slab(x-.84,19.057,1.68,.09,'#925334')
    c.beginPath()
    c.moveTo(x-1.71,17.47)
    c.lineTo(x-.24,16.98)
    c.lineTo(x,16.9)
    c.lineTo(x+.24,16.98)
    c.lineTo(x+1.71,17.47)
    c.fillStyle='#e97827'
    c.fill()
    leaf(x,17.48,1.71,.095,'#ad521f')
    for(const t of [-1.54,-.88,.88,1.54]) {
      c.beginPath()
      c.moveTo(x,17.34)
      c.lineTo(x+t,17.47)
      c.strokeStyle='#633922'
      c.lineWidth=.039
      c.stroke()
    }
  }
  // Paired posts and the soffit seen through all four panes.
  for(const z of libraryColumns) {
    const x=along(z)
    for(const t of [-.184,.184]){
      slab(x+t-.134,20.43,.268,2.66,'#b49577')
      slab(x+t-.103,20.43,.132,2.66,'#e0c6a6')
      slab(x+t-.15,20.58,.30,.09,'#d7bb95')
    }
    slab(x-.421,22.88,.842,.12,'#ba946c')
    slab(x-.39,22.99,.78,.47,'#dac6aa')
  }
  for(const z of libraryPots) {
    const x=along(z)
    slab(x-.19,23.45,.38,.41,'#a75434')
    slab(x-.24,23.39,.48,.09,'#bf6943')
    leaf(x,23.23,.36,.22,'#3d593a')
    leaf(x-.08,23.12,.24,.172,'#597546')
  }
  slab(0,20.04,48,.57,'#a7876c')
  slab(0,20.44,48,.113,'#d2b595')
}
