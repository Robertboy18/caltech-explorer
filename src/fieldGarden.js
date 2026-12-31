import { Color, IcosahedronGeometry } from 'three'
import { hedge } from './screenHedge'
import { tube } from './tennisCrossing'
import { tennisVerge } from './tennisVerge'

// Tennis approach in A98, then the west turn beside Brown in A99.
// LA B23 low returns locate the stems. Fork angles and species are estimates.
export function plantTennisWalk(trees, shade) {
  for (const stem of [
    [-39.45, 365.83, 0, 11.86, 0.037, 0.014, 'olive', 0.79],
    [-39.57, 382.04, 0, 8.66, -0.089, -0.018, 'olive', 1.17],
    [-39.46, 393.11, 0, 9.86, 0.053, 0.014, 'olive', 1.04],
    [-25.36, 379.93, 0, 11.84, -0.05, 0.009, 'olive', 1.05],
  ]) {
    trees.push(stem)
    shade(stem[0], stem[1], stem[3] * 0.48, '#33271581', '#32261731')
  }
}

// The four tall trunks in front of Brown lean in different directions.
// B23 slices give the axes above the garden. Crown spread and the lowest
// couple of metres, where the stems overlap the shrubs, are estimates.
export function plantBrownFront(trees,shade) {
  for (const stem of [
    [-60.22,415.32,1,21.51, .218, .102,false,.45],
    [-55.55,415.33,1,21.84,-.034, .009,false,.39],
    [-42.09,415.32,1,21.19, .091,-.039,false,.42],
    [-40.54,417.45,1,22.42,-.074,-.059,false,.4],
  ]) {
    trees.push(stem)
    shade(stem[0],stem[1],1.33,'#281d1768','#2f241900')
  }
}

export function fieldSprig(x, z, h) {
  if (x>=-64.78 && x< -40 && z>413.54 && z<418.49)
    return z<414.36 ? Math.min(.42,h) : Math.min(.26,h)
  if (x>=-99.6 && x<=-51.36 && z>395.24 && z<410.48) return 0
  if (x>=-59 && x<=-51 && z>389 && z<=395.24) return Math.min(.45,h)
  if (z > 408.98 && z < 411.45) {
    if (x > -110.7 && x < -99.1) return 0
    if (x >= -99.1 && x < -51) return z > 410.48 ? Math.min(0.46, h) : 0
  }
  if (z > 365 && z < 369.86 && x > -33.34 && x < -30.54) return Math.min(0.48, h)
  return h
}

// Tall blades beneath the recessed bays. Reuse the existing rosette mesh.
export function fieldAgaves(ground) {
  const plants = []
  for (let i = 0; i < 39; i++) {
    const x = -105.2 + i * 0.61 + 0.073 * Math.sin(17 * i)
    if ([-83.07, -85.99, -99.4].some((p) => Math.abs(p - x) < 0.39)) continue
    const z = 414.5 + 0.075 * Math.cos(5 * i)
    const tall = [-102.6, -98.4, -84.8].some((p) => Math.abs(p - x) < 0.65)
    const k = 0.07 * Math.sin(i * 4.7),
      tint = new Color(0.44 + k, 0.67 + k, 0.38)
    plants.push([x, ground(x, z), z, 0.74 + k, (tall ? 1.82 : 1.08) + k, tint])
  }
  return plants
}

export function pavilionPlants(ground) {
  const plants = fieldAgaves(ground)
  // Upright blades in the entrance cylinder, rooted just below its soil.
  const [x, z] = planter
  plants.push([x, ground(x, z) + 0.81, z, 0.435, 0.78, new Color(0.44, 0.67, 0.38)])
  return plants
}

const planter = [-81.08, 414.83]

// Charcoal mat between the jambs, short of the slider. Small cells follow the slope.
function entranceMat(b, ground) {
  const columns = 2,
    rows = 2
  const at = (i, j) => {
    const x = -79.934 + (2.5 * i) / columns,
      z = 415.08 + (0.94 * j) / rows
    return [x, ground(x, z) + 0.016, z]
  }
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++)
      b.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), '#2b2d2c')
}

const racks = [-75.93, -75.17, -74.41],
  line = 414.56
function hoops(b, ground) {
  for (const x of racks) {
    const y = ground(x, line),
      arc = []
    for (let i = 0; i <= 10; i++) {
      const a = (Math.PI * i) / 10
      arc.push([line - 0.319 * Math.cos(a), y + 0.5 + 0.319 * Math.sin(a)])
    }
    tube(b, x, [[line - 0.319, y - 0.1], ...arc, [line + 0.319, y - 0.1]], '#da4526')
    b.contacts?.box(x, line, 0.052, 0.69, 0, y - 0.1, y + 0.844)
  }
  const [x, z] = planter,
    y = ground(x, z)
  b.cyl(x, y + 0.39, z, 0.317, 0.83, '#b8b5ac')
  b.cyl(x, y + 0.811, z, 0.323, 0.044, '#848482')
  b.cyl(x, y + 0.833, z, 0.214, 0.011, '#343635')
  b.contacts?.circle(x, z, 0.322, y - 0.04, y + 0.84)
}

const crown = new IcosahedronGeometry(1,0)
const globe = new IcosahedronGeometry(1,1)

// Strap leaves along the pavement edge. Keep the grass low and in the
// close batch. The flower border behind it carries the distant silhouette.
function leafBorder(b, g) {
  const colors = ['#87ac53', '#73a44d', '#9fba61']
  for (let i=0; i<43; i++) {
    const x=-64+.55*i, z=414.24+.12*Math.sin(i*17), y=g(x,z)-.054
    for(let j=0; j<9; j++) {
      const angle=i+2.4*j, c=Math.cos(angle), s=Math.sin(angle)
      const point = (r,h,w)=>[x+c*r-s*w,y+h,z+s*r+c*w]
      const reach=.12+j*.024, h=.51-.025*j+.058*Math.sin(j*5+i)
      const color=colors[(j+i)%3]
      const left=point(.54*reach,.75*h,-.049), right=point(.54*reach,.75*h,.049)
      b.quad(point(0,0,-.023),point(0,0,.023),right,left,color,.44)
      b.vertex(...left,color)
      b.vertex(...right,color)
      b.vertex(...point(reach,h,0),color,1.32)
    }
  }
}

// The September walk shows clipped shrubs on short stems in front of
// the vent screens. B23 separates the clusters at the east and west ends.
function gymBorder(b,g) {
  for(const [x,z,h,w] of [
    [-63.12,416.83,1.52,1.04],[-61.67,416.82,1.44,.91],
    [-60.11,416.86,1.63,1.13],[-58.81,416.85,2.08,1.47],
    [-57.71,416.78,1.74,1.05],[-53.14,416.72,1.29,1.01],
    [-52.33,416.68,1.61,1.02],[-49.77,416.88,1.43,.9],
    [-48.84,416.75,2.09,1.47],[-47.92,416.81,2.11,1.32],
    [-46.37,416.89,1.87,1.21],[-45.06,416.91,1.52,1.16],
    [-43.39,416.69,1.34,1.02],[-41.17,415.92,1.62,1.04],
  ]) {
    const y=g(x,z)
    // Below the visible outer leaves but wide enough to include the low forks.
    b.contacts?.circle(x,z,w*.4,y-.1,y+h)
    if (!b.shape) continue
    b.beam?.(x,y+h*.29-.035,z,.112,h*.61+.14,.114,'#635641')
    b.shape(globe,x,y+h*.69,z,w*.49,h*.32,w*.48,'#355939',x)
    b.steps?.shrubs?.push([x,y+h*.38,z,h*.63,w*.855])
  }
  if (!b.shape) return
  if (b.vertex) b.fine?.(()=>leafBorder(b,g))
  for(let i=0;i<25;i++) {
    const x=-63.82+.944*i, z=415.62+.15*Math.cos(i)
    if(Math.abs(x+55.55)<.4 || Math.abs(x+42.09)<.4) continue
    const h=.65+.213*Math.sin(2.36*i), y=g(x,z)
    b.steps?.shrubs?.push([x,y-.04,z,h,.79+.12*Math.sin(5.8*i)])
    if (i%4===1) b.fine?.(()=>{
      for(let j=0;j<5;j++) {
        const a=2.4*j
        b.shape(crown,x+.22*Math.cos(a),y+.86*h+.117*Math.sin(a),z-.23+.14*Math.sin(a),
          .065,.077,.059,'#faf6e3',a)
      }
    })
  }
}

export function fieldVerge(b, ground) {
  gymBorder(b,ground)
  tennisVerge(b, ground)
  hoops(b, ground)
  entranceMat(b, ground)
  hedge(b, ground, -31.95, 366.99, 2.65, 3.84, -2.04)
  // The wheeled path runs along the leaves, outside the woody core.
  hedge(b, ground, -88.2, 409.89, 21.8, 1.18, -2.81)
  hedge(b, ground, -64.4, 409.66, 25.8, 1.25, -2.92)
  hedge(b, ground, -54.19, 408.69, 5.42, .75, -3.28)
  const lights = [-102.6, -98.4, -84.8]
  for (let i = 0; i < 41; i++) {
    const x = -105.23 + 0.577 * i,
      z = 414.67 + 0.068 * Math.cos(3.1 * i)
    if ([-83.07, -85.99, -99.4].some((u) => Math.abs(u - x) < 0.39)) continue
    const h = lights.some((u) => Math.abs(u - x) < 0.47) ? 1.37 : 0.71 + 0.18 * Math.sin(i * 1.7)
    const y = ground(x, z)
    b.steps?.shrubs?.push([x, y, z, h, 0.94])
    if (i % 5 === 2)
      b.fine?.(() => {
        for (let j = 0; j < 4; j++)
          b.box(
            x + 0.14 * Math.sin(j * 4),
            y + 0.78 * h + j * 0.024,
            z - 0.3 + 0.08 * Math.sin(j),
            0.071,
            0.069,
            0.06,
            j % 2 ? '#cb5e6e' : '#a03347',
            j,
          )
      })
  }
}
