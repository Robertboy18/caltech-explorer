// West court, 2023 walk at 529–532 s and Caltech Library's west portal
// photograph. The footprint and existing treads fix the frame. Depths and
// relief are estimates from the open gates, door lights and tile courses.
const iron = '#262527', oak = '#54342a', screen = '#407375'
const limestone = '#d8cab1', edge = '#ad9f88', cheek = '#978e81'
const sides = [-1, 1]

// Share the inscription's location with the canvas batch. Only the west
// entrance is documented with the inscription and open grilles.
export function dabneyLettering(ground) {
  const x = -18.395, z = 36.865, yaw = Math.atan2(-39.53,.05)
  return { point:[x + .969 * Math.sin(yaw), ground(x,z) + 4.165, z + .969 * Math.cos(yaw)], yaw }
}

function barrier(b,pt,yaw) {
  return (u,d,w,depth,foot,top) => {
    const [x,y,z] = pt(u,0,d)
    b.contacts?.box(x,z,w,depth,yaw,y+foot,y+top)
  }
}

// The landing, four treads and grade stay shared with the garden side.
export function dabneyRails(b,{ pt,box },yaw) {
  const block = barrier(b,pt,yaw)
  for (const s of sides) {
    // The upper post has a short flat return before the rail slopes down.
    const u = s*1.2, elbow = 1.28, end = 2.32, span = end-elbow
    const line = d => 1.61 - .48 * Math.max(d-elbow,0) / span
    for (const [d, foot] of [[1.015,.73],[end,.25]]) {
      const height = line(d)-foot
      b.cyl(...pt(u,foot+height/2,d), .022, height, iron)
      box(u,foot+.012,d,.078,.024,.078,iron)
    }
    box(u,line(elbow),1.14,.042,.044,.326,iron)
    const mid = elbow + span/2
    b.box(...pt(u,line(mid),mid),.042,.044,Math.hypot(.48,span)+.04,iron,yaw,0,Math.atan2(.48,span))
    block(u,1.14,.05,.326,.72,1.632)
    for(let i=0;i<12;i++) {
      const d = elbow + i*span/12
      block(u,d+span/24,.05,span/12,.22,line(d)+.023)
    }
  }
}

export function dabneyEntrance(b, { pt,box }, yaw, arc) {
  const block = barrier(b,pt,yaw)
  for (const s of sides) {
    for(const [a,c,h] of [[0,1.54,1.69],[1.54,2.06,1.405],[2.06,2.74,1.14]]) {
      const v=s*2.57, r=(a+c)/2
      box(v,h/2-.22,r,.57,h+.44,c-a,cheek)
      box(v,h+.043,r,.603,.086,c-a,'#aa9f8f')
      // Wider than the stone, so a walker's lens stays out of the cap.
      block(v,r,.84,c-a,-.44,h+.086)
    }

    // Return the stone jambs to the recessed timber pair. Reuse the
    // existing rear ashlar courses behind this relief.
    for (let j=0; j<11; j++) {
      const h = .39, y = h*(j+.5)
      const half = j < 10 ? 1.04 : 1.33
      const outer = 2.435
      box(s*(half+outer)/2,y,.602,outer-half,h-.008,.694,j%3 ? limestone:'#d2c3aa')
    }
    block(s*1.727,.488,1.445,.945,-.1,4.29)
    box(s*.474,1.904,.07,.935,2.345,.133,oak)
    box(s*.473,2.25,.139,.695,1.282,.036,'#243438')
    box(s*.473,1.15,.14,.704,.54,.044,'#70432c')
    box(s*.473,1.153,.163,.61,.452,.032,'#563628')
    box(s*.473,2.25,.165,.047,1.3,.046,oak)
    for (const y of [1.92,2.25,2.58]) box(s*.473,y,.169,.714,.044,.051,oak)
    box(s*.109,1.72,.187,.031,.218,.112,'#c39d58')
    // Open verdigris leaves run back along the reveal, clear of the route.
    for(let j=0;j<6;j++) box(s*.992,2.055,.239+.133*j,.026,2.535,.03,screen)
    for(const y of [.822,1.111,2.926,3.303]) box(s*.998,y,.571,.041,.039,.745,screen)

    // Tapered lantern frames with a narrow, lit face.
    const lamp = s*1.743
    box(lamp,3.37,.997,.258,.472,.161,iron)
    box(lamp,3.366,1.072,.186,.378,.05,'#e7c98f')
    box(lamp,3.633,.998,.335,.06,.267,iron)
    for(const y of [3.097,3.701]) box(lamp,y,.998,.148,.077,.15,iron)
    box(lamp,3.75,.998,.032,.158,.034,iron)
  }
  // A small mat in front of the reveal, then an arched glazed light.
  box(0,.735,1.097,1.968,.01,.358,'#373b3b')
  box(0,3.082,.102,1.94,.125,.147,oak)
  arc(0,3.123,.95,.581,.132,.108,oak,'#1d272a')
  for (let i=-2;i<=2;i++) {
    const h=.58*Math.sqrt(1-(i*.33)**2)
    box(i*.314,3.123+h/2,.16,.034,h,.042,oak)
  }
  box(0,3.371,.162,1.714,.035,.041,oak)

  // Cut teeth across the underside of the name stone. Two opposing
  // triangular faces per notch keep the breaks visible looking upwards.
  box(0,4.205,.52,2.654,.452,.876,limestone)
  block(0,.52,2.654,.876,3.881,4.431)
  for(let i=0;i<10;i++) {
    const u = (i-4.5)*.207
    const low = pt(u,3.881,.96), peak = pt(u,3.981,.816)
    for (const s of sides) {
      const a = pt(u+s*.1035,3.98,.96)
      b.quad(a, peak, low, low, s===1 ? edge:'#b6a992')
    }
  }
  box(0,4.503,.588,3.16,.146,1.184,limestone)
  for (let i=-10;i<=10;i++) box(i*.143,4.404,1.113,.101,.065,.13,edge)
  for(const s of sides) box(s*1.276,4.294,.957,.224,.277,.294,edge)
}
