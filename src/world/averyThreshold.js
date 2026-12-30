// Approximate centre of wall 44, across the paving from the east steps.
// Caltech Dining puts the library on this side of the court. No surveyed
// door point is available. Distances below follow the glazed leaf in 2024.
export const atAveryLibrary = ({x,z}) =>
  x > 165.82 && x < 168.56 && Math.abs(z+289.46) < 1.52

export function libraryFrame(bar) {
  const casing = '#94897e'
  bar(0,1.222,.064,2.45,.084,.063,casing)
  for (const side of [-1,1]) {
    bar(side*.943,1.262,.106,2.594,.067,.158,casing)
    bar(side*.46,.106,.866,.211,.104,.039,casing)
    for (const y of [.82,1.71]) bar(side*.46,y,.869,.036,.097,.041,casing)
    bar(side*.129,1.146,.046,.382,.207,.053,'#51473d')
    for(const y of [.97,1.32]) bar(side*.129,y,.045,.043,.135,.142,'#584f47')
  }
  bar(0,2.46,1.89,.102,.068,.135,casing)
  bar(0,2.588,2.12,.168,.074,.226,'#dccfb7')
}

export function averyLibraryDoor(center, floor, plane, box) {
  plane(center-1,floor-.1,2,2.68,.032,'#322f2e')
  for (const s of [-1,1]) {
    plane(center+.46*s-.424,floor+.1,.848,2.302,.066,'#3c5053')
    // Muted reflections of the courtyard glass. Keep the light bands
    // behind the horizontal frame on the two leaves.
    plane(center+.46*s-.41,floor+.86,.816,.81,.072,'#505d59')
    plane(center+.46*s-.41,floor+1.737,.816,.65,.072,'#687979')
  }
  libraryFrame((x,y,w,h,r,d,c)=>box(center+x,floor+y,w,h,r,d,c))
}
