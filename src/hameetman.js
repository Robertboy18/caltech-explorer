import { facade } from './campus'
const snow = '#f8f7f2',
  graphite = '#363632',
  joint = '#dedbd2',
  glass = '#384a53'
const { PI } = Math
// Hameetman wraps the café terrace on its west and south sides. The upper
// floor carries over an open passage to the lawn along Olive Walk.
export function hameetman(b, o, clear) {
  const y = o.base
  const box = (x, v, z, ...rest) => b.box(x, y + v, z, ...rest)
  const wall = (x, z, a, w, rows = 5) => {
    const f = facade(b, x, y, z, a)
    for (let j = 0; j < rows; j++) {
      f.box(0, 4.12 + j * 1.23, 0.008, w, 0.012, 0.013, joint)
      for (let k = 3.28; k < w; k += 3.28)
        f.box(k - w / 2, 4.735 + j * 1.23, 0.008, 0.012, 1.23, 0.013, joint)
    }
    f.box(0, 4.04, 0, w, 0.105, 0.18, graphite)
    return f
  }
  function window({ box, pt }, u, v, w, h, columns, r = 0.15) {
    box(u, v, r, w, h, 0.26, graphite)
    const W = (w - 0.18) / columns
    for (let i = 0; i < columns; i++) {
      const x = u - (w - 0.18) / 2 + W * i + 0.025,
        z = r + 0.14
      b.quad(
        pt(x, v - h / 2 + 0.086, z),
        pt(x + W - 0.05, v - h / 2 + 0.086, z),
        pt(x + W - 0.05, v + h / 2 - 0.086, z),
        pt(x, v + h / 2 - 0.086, z),
        ['#466875', '#4e7783', glass, '#28424b'][(i + columns) % 4],
        0.6,
      )
    }
    box(u, v + h / 2, r + 0.022, w + 0.11, 0.086, 0.45, graphite)
  }
  function pane({pt}, left, right, bottom = .13, top = 4.04, r = .014) {
    clear?.quad(pt(left,bottom,r),pt(right,bottom,r),pt(right,top,r),pt(left,top,r),'#92babc')
  }
  function storefront(f, left, right, mullions) {
    pane(f,left,right)
    for(const x of mullions) f.box(x,2.03,.021,.048,4.02,.119,graphite)
    f.box((left+right)/2, 3.221, .023, right-left, .06, .123, graphite)
    f.box((left+right)/2, .113, .012, right-left, .224, .111, '#777670')
  }
  // Opaque upper cladding on the L, recessed storefront below.
  // Two distinct roof planes in the LA survey, including the PV racks.
  for (const [x, z, w, d, top] of [
    [124.63, 39.275, 17.87, 27.45, 9.04],
    [132.4, 60.44, 33.4, 14.88, 10.69],
  ]) {
    box(x, (top+4.05)/2, z, w, top-4.05, d, snow)
    box(x, top+.03, z, w - 0.38, 0.08, d - 0.38, '#adaca5')
    const cols = Math.floor((w - 2) / 1.2),
      rows = Math.floor((d - 2) / 2)
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        box(
          x + 1.2 * (i - (cols - 1) / 2),
          top+.23,
          z + 2 * (j - (rows - 1) / 2),
          1.147,
          0.11,
          1.94,
          '#364955',
          0,
          0,
          -0.061,
        )
      }
  }
  // Retain the opaque west spine and the shop stockroom. The public café
  // and lobby use the same geometry through the glass as they do indoors.
  box(117, 1.55, 46.71, 2.62, 5, 42.28, '#d9d5cb')
  box(124.59, -.451, 46.71, 17.78, .96, 42.28, '#7d7166')
  box(125.92,1.55,61.52,15.26,5,12.71,'#514c45')
  box(121.12,1.55,39.3,5.7,5,10.9,'#4c4943')
  for (const [x, z, w, d] of [
    [117.81, 27.13, 8.25, 3.16],
    [114.8, 49.36, 1.99, 8.86],
  ]) {
    box(x, 4, z, w, 10, d, '#eeece7')
    box(x, 9, z, w + 0.08, 0.12, d + 0.09, '#bcb9ae')
  }
  const east = wall(133.57, 39.275, PI / 2, 27.45, 4)
  const eastBars=Array.from({length:18},(_,i)=>13.725-1.437*i)
  storefront(east,-11.037,13.725,eastBars)
  storefront(east,-13.725,-13.093,[-13.725])
  // Brushed double doors at the bookstore end, separate from the red portal.
  const silver=facade(b,133.57,y,51.34,PI/2)
  pane(silver,-1.028,1.028,.09,4.04,.009)
  for(const s of [-1,1]){
    const u=s*.514
    for(const i of [-1,1]) silver.box(u+i*.484,1.312,.035,.056,2.62,.123,'#b8b9b3')
    for(const v of [.12,1.066,2.594]) silver.box(u,v,.038,1.028,.079,.126,'#c2c1bb')
    for(const v of [.92,1.403]) silver.box(s*.149,v,.143,.032,.032,.101,'#aeafa9')
    silver.box(s*.149,1.16,.201,.035,.534,.034,'#d6d6cd')
    silver.box(u,1.455,.02,.131,.131,.018,'#d8b453')
    silver.box(s*1.028,2.019,.04,.067,4.04,.146,'#a6a8a5')
  }
  silver.box(0,3.221,.021,2.06,.06,.123,graphite)
  for (let u of [-9, 0, 9]) window(east, u, 6.48, 4.42, 2.68, 4)
  const north = wall(127.77, 25.55, PI, 11.63, 4)
  storefront(north,-5.815,-3.98,[-5.785,-3.98])
  storefront(north,-.88,5.815,[-.88,.63,2.18,3.73,5.28])
  pane(north,-3.98,-.88,3.12)
  north.box(-2.43,3.221,.021,3.11,.06,.123,graphite)
  window(north, -1.65, 6.48, 3.71, 2.68, 3)
  // The red surround projects well past the recessed pair of glass leaves.
  const red = '#ef1823', frame = '#261d21'
  box(130.2, 3.09, 24.61, 3.1, .31, 1.88, red)
  const doors=facade(b,130.2,y,25.18,PI)
  pane(doors,-1.1,1.1,.091,2.96,.025)
  doors.box(0,2.781,.038,2.25,.105,.098,frame)
  box(130.2, .01, 24.42, 2.16, .06, 1.46, '#706c64')
  b.contacts?.box(130.2,25.18,2.22,.14,0,y-.2,y+3)
  for (const s of [-1,1]) {
    const x = 130.2 + s * .54, jamb = 130.2 + s * 1.32
    box(jamb, 1.41, 24.61, .46, 3.07, 1.88, red)
    b.contacts?.box(jamb,24.61,.46,1.88,0,y-.2,y+3.25)
    for(const j of [-1,1])box(x+j*.505,1.39,25.15,.072,2.79,.113,frame)
    box(x,.132,25.15,1.079,.245,.116,frame)
    box(x,1.054,25.192,1.06,.068,.072,frame)
    box(130.2+s*.127, 1.16, 25.011, .033, .491, .033, '#d0d0cb')
    for(const v of [.95,1.37])box(130.2+s*.127,v,25.07,.034,.031,.121,'#acb0ad')
  }
  // White split R/D emblem on the east jamb, visible along the courtyard.
  const rd=facade(b,131.75,y,24.61,PI/2)
  for(const [u,v,w,h] of [
    [0,30,40,9],[0,31,8,41],[33,35,7,16],[6,46,34,8],[49,0,2,100],
    [59,30,41,9],[92,38,8,27],[59,62,41,9],[59,45,7,22]
  ])rd.box((u+w/2-50)*.0071,2.12+(.5-(v+h/2)/100)*.56,.006,w*.0071,h*.0056,.01,'#fffef7')
  b.quad(rd.pt(-.298,2.11,.012),rd.pt(-.078,2.004,.012),rd.pt(-.078,2.054,.012),rd.pt(-.205,2.11,.012),'#fffef7')
  // Stair to the upper terrace and railing.
  for (let i = 0; i < 22; i++) {
    const h = (i + 1) * 0.192
    b.tread(
      126.37 - i * 0.254,
      y + h * 0.5 - 0.19,
      24.51,
      0.258,
      h + 0.38,
      2.06,
      '#c9c5b8',
    )
    if (!(i % 3))
      box(126.37 - i * 0.254, h + 0.46, 23.43, 0.043, 0.99, 0.05, graphite)
  }
  box(123.68, 3.13, 23.43, 6.92, 0.065, 0.061, graphite, 0, -0.647)
  b.steps?.solids?.box(123.68,23.43,5.58,.06,0,y-.2,y+5.24)
  // Level return to the north-facing upper door.
  b.tread(119.4, y+4.124, 23.78, 3.02, 0.2, 3.55, '#d6d1c6')
  box(119.62, 8.35, 23.3, 4.94, 0.33, 3.54, snow)
  box(117.97, 6.19, 22.32, 0.18, 4.04, 0.18, graphite)
  box(119.4,5.56,25.47,1.72,2.68,.16,graphite)
  // Set the leaf slightly inward toward the south.
  const door=facade(b,119.4,y,25.22,PI+.21)
  door.box(0,5.49,0,1.5,2.53,.09,'#665548')
  door.box(0,5.95,.06,1.18,1.13,.045,glass)
  door.box(.58,5.28,.1,.055,.42,.09,'#d7d2bd')
  for(const s of [-1,1]) box(119.4+s*.83,5.56,25.22,.16,2.68,.58,graphite)
  box(119.4,6.9,25.22,1.82,.16,.58,graphite)
  box(117.96,4.78,23.78,.14,1.14,3.52,snow)
  box(119.55, 4.79, 22.08, 3.34, 1.16, 0.13, snow)
  box(121.15, 4.79, 22.73, 0.12, 1.16, 1.42, snow)
  b.steps?.solids?.box(117.96,23.78,.14,3.52,0,y+4,y+5.36)
  b.steps?.solids?.box(119.55,22.08,3.34,.13,0,y+4,y+5.36)
  b.steps?.solids?.box(121.15,22.73,.12,1.42,0,y+4,y+5.36)
  box(116.19, 4.11, 23.72, 3.89, 0.14, 0.35, '#ccc7b9')
  const south = wall(132.4, 67.88, 0, 33.4)
  for (let k = -3; k <= 3; k++) {
    if (k === 1) window(south, 3.77, 7.58, 1.86, 4.24, 2)
    else
      window(
        south,
        3.73 * k,
        7.53 + (k % 2 ? 0.73 : -0.59),
        0.58,
        1.66,
        1,
        0.06,
      )
  }
  window(facade(b,124.61,y,67.88,0),0,1.97,17.81,4.16,12,.04)
  const patio = wall(141.34, 53, PI, 15.5)
  window(patio, -3.26, 7.23, 1.81, 3.93, 2)
  const end = wall(149.1, 60.45, PI / 2, 14.91)
  for (let u of [-4, 0, 4]) window(end, u, 7.26, 0.94, 2.47, 1)
  const back = wall(115.69, 46.72, -PI / 2, 42.31, 4)
  for (let u of [-13, -7, 9, 15]) window(back, u, 6.48, 2.67, 2.68, 2)
  passage(b,box,y)
}

// The 2024 tour and walk from Olive Walk show a continuous timber soffit,
// a recessed return stair to the right and shop windows to the left.
function passage(b,box,y) {
  box(146.91,1.55,55.52,4.38,5,5.04,'#dbd6cd')
  box(146.91,1.55,66.74,4.38,5,2.28,'#dbd6cd')
  box(147.573,1.55,61.82,3.05,5,7.65,'#a99d90')
  box(144.874,2,61.39,.31,4,6.85,'#dfd9ce')
  for(let j=0;j<16;j++){
    const h=.18*(j+1)
    box(145.445,h/2,65.34-j*.257,1.03,h,.26,'#ada295')
  }
  box(144.854,2.412,63.428,.052,.063,5.12,'#484541',0,0,.607)
  for (let z of [57.75,63.43]){
    box(133.565,1.92,z,.088,4,5.78,'#345057')
    box(133.641,.045,z,.109,.168,5.78,'#98948b')
    box(133.641,3.2,z,.109,.051,5.78,graphite)
    for(let j=0;j<4;j++)box(133.62,2,z-2.848+j*1.42,.107,4,.053,graphite)
  }
  for(const z of [53.961,67.11])box(133.581,1.91,z,.094,4,1.886,glass)
  box(139.127,4.002,60.44,11.289,.103,14.88,'#593e32')
  const boards=['#ae704c','#b27550','#be7a53','#b47755','#b57e59','#af734f','#c58356']
  for(let i=0;i<104;i++) {
    const x=133.57+(i+.5)*.1073
    const split=57.19+((i*91)%67)*.091
    box(x,3.97,(53+split)/2,.104,.075,split-53,boards[i%7])
    box(x,3.97,(split+67.88)/2,.104,.075,67.88-split,boards[(i+3)%7])
  }
  for(const [i,x] of [135.33,138.45,141.55,143.44].entries()){
    for(let j=0;j<4;j++){
      const z=54.29+3.535*j+(i%2)*1.42
      box(x,3.915,z,1.172,.043,.25,'#9d8066')
      box(x,3.893,z,1.115,.023,.197,'#fff8cf')
    }
  }
  for(const x of [134.08,143.94]){
    box(x,4.747,67.974,.295,.108,.233,'#4e4d48')
    box(x,4.676,68.035,.285,.045,.153,'#fff3d4')
  }
  box(146.14,1.72,67.917,.729,1.009,.078,'#c4b79c')
  box(146.14,1.72,67.961,.611,.872,.018,'#84654d')
  for(let i=0;i<14;i++)box(146.14,2.032-i*.051,67.974,i%4?.423:.292,.012,.008,'#d6bf98')
}
