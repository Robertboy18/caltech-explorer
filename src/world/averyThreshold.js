// From the foot of the steps to the door behind Facilities roof edge 44.
// Caltech Dining puts the library on this side of the court. No surveyed
// door point is available. Distances below follow the glazed leaf in 2024.
export const atAveryLibrary = ({x,z}) =>
  x > 165.82 && x < 172.19 && Math.abs(z+289.46) < 1.52

export const sideGlass = { offset:3.55, middle:1.66, width:2.116, height:2.208 }
// Local +X points south. +Z points from the exhibit wall toward the court.
// The projection seen through the door uses the same low-detail layout.
export const library = {
  w:5.66, d:3.7, h:3.63,
  tables:[-1.62,1.62], rows:[-1.58,1.58], bowls:[-3.37,0,3.37],
  cases:[-3.6,0,3.6],
}
export const libraryColumns = [-295.2,-291.66,-287.26,-283.48]
export const libraryPots = libraryColumns.slice(1)
// One occupied room. Keep the night tint consistent across the whole
// wall even in the distance, where the room projection has faded out.
const light = .14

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

const trim=.155
export function libraryPanes(center, floor, pane) {
  const {offset,middle,width,height}=sideGlass
  for(const s of [-1,1]){
    pane(center+.46*s-.424,floor+.1,.848,2.302,trim+.066)
    pane(center+offset*s-width/2,floor+middle-height/2,width,height,.082)
  }
}

export function averyLibraryDoor(center, floor, plane, box) {
  box(center,floor+1.24,2.14,2.66,trim/2,trim+.018,'#dacdb6')
  plane(center-1,floor-.1,2,2.68,trim+.032,'#322f2e')
  for (const s of [-1,1]) {
    // The public room has two low sills under the gallery. Use the same
    // mullion spacing on both sides of the wall and keep its upper sash.
    const {offset,middle} = sideGlass
    const x=center+offset*s, y=floor+middle, dark='#453931'
    plane(x-1.125,y-1.192,2.25,2.384,.053,dark)
    box(x,y,.061,2.27,.102,.063,dark)
    box(x,floor+1.31,2.14,.041,.102,.063,dark)
    box(x,floor+.49,2.38,.095,.096,.193,'#d6c4a9')
  }
  libraryPanes(center,floor,(u,v,w,h,r)=>plane(u,v,w,h,r,'#627b70',.83,light))
  libraryFrame((x,y,w,h,r,d,c)=>box(center+x,floor+y,w,h,r+trim,d,c))
}
