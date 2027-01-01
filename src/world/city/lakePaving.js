// The blocks west of Mentor are scenery. Do not put these into the street
// graph, building index or room playfield. Local metres, x east, z south.
// Tie the centre lines to campus.json at its three open west ends.
export const lakeRoads = [
  [[[-649.3,-550],[-649,-538],[-649,-496],[-647,-411],[-646.4,-331],[-644.7,-46],[-644.9,-16],[-643,74],[-642.6,218]],21],
  [[[-789,-550],[-788,-412],[-787,-252],[-783.8,218]],12],
  [[[-573.39,-539.24],[-572.8,-413],[-569.7,-18]],6.5],
  [[[-799,-537],[-649,-538],[-573.39,-539.24]],13],
  [[[-562.45,-355.65],[-575,-354.5],[-615,-344],[-646.4,-331],
    [-686,-320],[-717,-311],[-739,-306],[-760,-302],[-802,-301]],16],
  [[[-569.67,-17.9],[-602.4,-16.5],[-644.9,-16],[-665,-13]],9],
  [[[-591.89,201.16],[-642.6,201.64],[-784,202.5],[-805,202.7]],13],
  [[[-643,73.7],[-545,72.4]],7.2],
]

// Use a local sequence. Adding a street tree must never move campus foliage.
function pattern(seed) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647
}

// Intersections of the imported parking aisles with x=-536, rounded to
// decimetres. Keep the tree islands halfway between consecutive aisles.
const aisles = [-400.8,-381.4,-331.8,-312,-293,-273.3,-254,-234,-215,-194.8,
  -175.3,-155.9,-136.4,-117.1,-97.2,-77.7,-58.4,-39.9]

export function shopperBays(place) {
  const random = pattern(73)
  const colors = ['#d7d5ca','#384046','#bfc0b9','#745752','#4a5762']
  for (const z of aisles) for (const side of [-1,1]) {
    if (z+side*5.7 < -404) continue
    for (let x=-563.6; x<-525; x+=2.8) {
      if(Math.abs(x+536)<2.5) continue
      const paint = random()<.62 ? colors[Math.floor(random()*colors.length)] : undefined
      place(x,z+side*5.7,paint)
    }
  }
}

export function allees(tree) {
  const rnd = pattern(401)
  for (let z = -397; z < 188; z += 10 + rnd()*5) {
    if (Math.abs(z+331)<11 || Math.abs(z+16)<7 || Math.abs(z-74)<6) continue
    const x = -644.7 + z*.007
    if (z > -290 && z < -45 || z > 87 && z < 124)
      tree(x, z, 6 + rnd()*3, 3.2 + rnd())
    for (const side of [-1,1]) {
      const height = 5.7 + rnd()*4
      const purple = rnd() < .12
      tree(x + side*12.4, z, height, 2.7 + rnd()*1.25, purple)
    }
  }
  for (let z = -394; z<192; z+=10 + rnd()*8) {
    // Hudson's narrow verge ends at the raised parking structure.
    if (Math.abs(z+302)>12 && (z < -198 || z > -73))
      tree(-778 + .007*z, z, 7 + rnd()*6, 3.7 + rnd())
    if (z<-28 && Math.abs(z+355)>12) {
      const row = Math.abs(z+136.5)<4 ? -128 : z
      tree(-516 + .005*row, row, 7 + rnd()*4, 3.1 + rnd())
    }
  }
  for (let i=1;i<aisles.length;i++) {
    if (aisles[i] - aisles[i-1] > 24) continue
    tree(-536,(aisles[i]+aisles[i-1])/2,4.5 + rnd()*2,2.2 + rnd())
  }
  for (const z of [57,98,157])
    for (let x = -764; x < -710; x += 16) tree(x,z,5 + rnd()*3,3)
}

// Paint onto the shared terrain texture at its native scale. The lot stripe
// groups match the existing aisles west of Mentor. Parking occupancy is art.
export function lakePaving(ctx, line, disk) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(-793,-546,296,757)
  ctx.clip()
  ctx.fillStyle = '#c4b9a5'
  ctx.fillRect(-793,-546,296,757)
  // A cool grey keeps the lot out of the soil shader's grass/curb blend.
  ctx.fillStyle = '#808489'
  ctx.fillRect(-583,-531,68,127)
  for (let z=-520; z<-416; z+=19) {
    ctx.fillStyle = '#bfc0b3'
    for (let x=-563; x<-522; x+=2.95) ctx.fillRect(x,z,.19,9.9)
    ctx.fillStyle = '#4e6748'
    ctx.fillRect(-566,z,2.6,9.9)
  }
  ctx.fillStyle = '#808489'
  for (const lot of [[-576,-405,58,380],[-781,-402,110,565],[-646,102,123,87],[-603,-17,38,110]])
    ctx.fillRect(...lot)
  shopperBays((x,z,paint)=>{
    ctx.fillStyle = '#c5bfa9'
    ctx.fillRect(x-1.4,z-2.42,.26,4.84)
    if (!paint) return
    ctx.fillStyle = '#353b3b90'
    ctx.fillRect(x-1.1,z-2.29,2.28,4.7)
    if (x<=-529) {
      ctx.fillStyle = paint
      ctx.fillRect(x-.93,z-2.06,1.86,4.12)
      ctx.fillStyle = '#33404b'
      ctx.fillRect(x-.85,z-1.36,1.7,.74)
      ctx.fillRect(x-.85,z+.85,1.7,.6)
    }
  })
  for (const [p,w] of lakeRoads) line(p,'#ddd0b8',w+5.5)
  for (const [p,w] of lakeRoads) line(p,'#777e85',w)
  for (const [z1,z2] of [[-293,-49],[87,124]]) {
    const p = [[-644.7 + z1*.007,z1],[-644.7 + z2*.007,z2]]
    line(p,'#c3b596',4.6)
    line(p,'#738955',3.8)
  }
  for (const [x,z] of [[-649,-538],[-646,-331],[-645,-16],[-643,201]]) {
    for (const side of [-1,1])
      for(let u=-9;u<10;u+=1.68) {
        ctx.fillStyle = '#d7d4bf'
        ctx.fillRect(x+u,z+side*12-1.6,.82,3.2)
        ctx.fillRect(x+side*13-1.6,z+u,3.2,.82)
      }
  }
  allees((x,z,h,r) => {
    disk(x,z,r*1.26,'#29342730')
    disk(x,z,r*.85,'#29382742')
    disk(x,z,1.25,'#718051')
  })
  ctx.restore()
}
