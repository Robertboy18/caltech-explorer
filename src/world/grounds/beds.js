import { studyBedHeight, studyGroundCover, studySoil } from '../bechtel/moorePlanting'
import { gardenFloor } from './associatesPlan'
import { inChenBed } from '../wilson/wilsonMarkers'
import { inSchlingerSign } from '../chemistry/schlingerWalk'
import { lindeBed, lindeMat } from '../linde/lindeSigns'
import { bedMesh, cobblePatch, grassTuft, groundMat, matMaterial } from './bedTypes'
import { braunBed, braunFrontage } from './braunFrontage'
import { diamondCobbles, paleStones } from '../athletics/diamondBeds'
import { broadBedHeight, broadGroundCover } from './broadWalk'
import { gateBeds } from '../bechtel/pavilionPlan'
import { courtPlanter } from '../catalina/catalinaCourt'
import { pondLawn } from './lilyEntry'
import { olivePlanter, plantOlive } from './oliveWalk'
import { planterLevel, raisedCorner } from './pondWalk'
import { oliveTrees, planterTree } from './campusTrees'
import { courtStairs } from '../hall/hallSteps'
import { palmCourt, seedFrontage, roadWalks } from './roadFronts'
import { westLawn } from './westLawn'
import { southLawn } from '../houses/southHouses'
import { courtPlanting } from '../other/labCourt'
import { athenaeumWalk, entrySurfaces } from './surfaces'
import * as T from 'three'
import { uvFinish } from '../../materials/finishMaps'
import { bounds } from '../../gameplay/geo'
import { poolHerbs } from './poolSteps'
import { bedClearance, plantingRing, gardenTile } from './planting'
import { clipped } from '../../engine/distance'
import { haze, inSchlingerBorder } from '../../materials/detail'
import { lampGlow } from '../../engine/lighting'
import { inStrip } from '../bechtel/northCourt'
import { oakWalk } from '../linde/lindeOak'
import { powellBank } from './powellLawn'
import { pavilionPlants, fieldSprig } from '../athletics/fieldGarden'
import { rosettes } from './rosettes'
import { diamondHerbs, diamondAgaves } from '../athletics/diamondGarden'
import { porchHerbs } from '../athletics/fieldPorch'
import { plantLook, plantMarket } from '../hameetman/marketGarden'

// Small perennials in the Facilities planting polygons. Their boundaries
// come from the survey, while species, density and bloom are illustrative.
export function* gardenBeds(scene, data, ground, ctx, paved, rasterScale = 1) {
  let seed = 742782
  function rand() {
    return (seed = (seed * 48271) % 2147483647) / 2147483647
  }
  const a = document.createElement('canvas')
  a.width = 512
  a.height = 256
  const g = a.getContext('2d')
  for (let m = 0; m < 2; m++)
    for (let j = 0; j < 570; j++) {
      const t = rand() * 2 - 1,
        h = rand() ** 0.5
      let x = 127 + 256 * m + rand() * 64 - 32,
        y = 264
      const U = 128 + m * 256 + h * 110 * t,
        V = 235 - (1 - 0.58 * Math.abs(t)) * h * 212
      g.strokeStyle = [
        '#53633d',
        '#797d38',
        '#3a512d',
        '#84994a',
        '#60732a',
        '#c0b469',
      ][Math.floor(rand() * 6)]
      g.lineWidth = m ? 3 : 1.9
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x, y - (y - V) * 0.79 - 41, U, V)
      g.stroke()
      if (m)
        for (let i = 0; i < 6; i++) {
          g.fillStyle = ['#6a8442', '#464f27', '#55692b', '#9bad5a', '#7a8845'][
            Math.floor(rand() * 5)
          ]
          g.beginPath()
          g.ellipse(
            U + rand() * 18 - 9,
            V + rand() * 29 - 9,
            3.5,
            6.4,
            t + rand() * 2 - 1,
            0,
            6.29,
          )
          g.fill()
        }
      if (m && j % 9 === 0)
        for (let i = 0; i < 9; i++) {
          g.fillStyle = i % 3 === 1 ? '#e0d2bb' : '#fff4e8'
          g.beginPath()
          g.arc(U + rand() * 16 - 8, V - 6 + rand() * 18 - 9, 2.6, 0, 6.29)
          g.fill()
        }
    }
  const map = new T.CanvasTexture(a)
  map.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshPhongMaterial({
    ...uvFinish('leaf', .00085),
    specular: 0x323529, shininess: 21,
    map,
    side: T.DoubleSide,
    alphaTest: 0.32,
    vertexColors: true,
  })
  mat.onBeforeCompile = (s) => {
    haze(s)
    lampGlow(s)
    s.fragmentShader = s.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\n normal=normalize(mat3(viewMatrix)*vec3(0.,1.,0.)+.46*normal);',
    )
  }
  const p = [],
    uv = [],
    color = []
  for (let i = 0; i < 4; i++) {
    const t = i * 2.4
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [0, 1],
      [0, 0],
    ]) {
      const dx = (u - 0.5) * 1.58,
        dz = v * 0.23
      p.push(
        dx * Math.cos(t) + dz * Math.sin(t),
        v - 0.12,
        dx * Math.sin(t) - dz * Math.cos(t),
      )
      uv.push((u + (i === 3 ? 1 : 0)) * 0.5, v)
      const k = v * 0.77 + 0.38
      color.push(k, k, k)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.computeVertexNormals()
  const tiles = {}
  // A planting bed can contain tens of thousands of samples. Avoid
  // rescanning every arrival point for each blade of grass.
  const approach = bedClearance(roadWalks, data.visits)
  const pixels = ctx.getImageData(1024*rasterScale, 976*rasterScale, 2048*rasterScale, 2332*rasterScale).data
  // Lay the Athenaeum brick only now, so it leaves the random sequence alone.
  athenaeumWalk(ctx)
  entrySurfaces(ctx,false,data)
  function add(x, z, h, designed=false, soil) {
    if(x>37.4 && x<74 && z> -213.5 && z< -209.5)return
    if(x> -80 && x< -57.28 && z>215.23 && z<217.31)return
    if(x> -69 && x< -51 && z>225.6 && z<231.55)return
    if(x>339.7 && x<361 && Math.abs(z+303.57)<1.28)return
    if(x>-238.3 && x<-233.3 && z>-115.3 && z<-104.5)return
    if(x>355 && x<359 && Math.abs(z+122.8)<1.28)return
    if(x>336 && x<341 && Math.abs(z+361.98)<1.48)return
    if(x>338 && x<341 && Math.abs(z+390.23)<1.84)return
    if(x>-3.4 && x<.75 && z>28.8 && z<34.8)return
    if(Math.hypot(x-planterTree[0],z-planterTree[1])<1.15)return
    if(z>-208.4 && z<-200 && (Math.abs(x+148.045)<2.15 || Math.abs(x+114.345)<2.15))return
    if(x>61&&x<71.5&&z>-121.2&&z<-111.9)return
    if(x>66.15&&x<71.23&&z>-6.4&&z<2)return
    if(x>127.45 && x<135.5 && z> -34 && z< -16)return
    if(x>135 && x<147 && Math.abs(z+30.13-(x-135.68)*.527)<1.6)return
    if(x>235 && x<252 && z>-132 && z< -30)return
    if(x>249 && x<331 && z>-37 && z< -18)return
    if(x>204 && x<217 && z>-59 && z< -48)return
    if(x> -212 && x< -183.13 && z>28.14 && z<55.86)return // Raised Alles courtyard
    if(Math.abs(x+131)<13.4 && Math.abs(z+166.1)<13.2)return
    if(x>132.4 && x<136.2 && z>-218 && z<-207)return
    if(x>57 && x<91.6 && z>-279 && z<-266.2)return
    if(x>-234 && x<-229.45 && z>130 && z<161)return
    if(x>-218 && x<-216 && z>118 && z<127)return
    if(x>52.4 && x<58 && z>-283 && z<-266)return
    if(x>17 && x<95 && z>-249 && z<-243)return
    if(x>-222 && x<-215 && z>-296 && z<-277)return
    if(x>-224 && x<-215 && z>-113.4 && z<-107)return
    if (seedFrontage(x,z)) return
    // Preserve the San Pasqual hedge bed's two exclusion strips, formerly
    // part of the wall. Extra samples here would turn every later plant.
    if (x>288 && x<293 && z> -4 && z<6) {
      const t=Math.min(1,Math.max(0,(3*(292-x)-2*(z+1))/13))
      if ((x-292)**2+Math.max(0,-1-z,z-5)**2<.74**2 ||
          (x-292+3*t)**2+(z+1+2*t)**2<.74**2) return
    }
    if (!designed && x>-235 && x<-217 && z>-245 && z<-230) return
    if (x>-84.9 && x<-61 && z>-253.6 && z<-205) return
    if (x>-94 && x<-84 && z>-208 && z<-201) return
    if(x>25 && x<29.4 && z>32 && z<56.8)return // Alumni Garden gates and ramp
    if (palmCourt(x,z)) return
    if (approach(x, z)) return
    if (entrance(x,z)) return
    if (x > 152 && x < 161 && z > -249 && z < -241) return
    if (x > -60 && x < -52 && Math.abs(z-361.5)<2.2) return
    if (westLawn(x, z)) return
    if (x>-102 && x<-94 && Math.abs(z-101)<2.55) return
    if (z>126.8 && z<132.5 && courtStairs.some(s=>Math.abs(x-s.x)<1.75)) return
    if (x > -108 && x < 26 && (Math.abs(z - 58) < 3 || Math.abs(z - 125) < 3)) return
    if (southLawn(x, z)) return
    if ((Math.abs(x+175.58)<7.7 && z>4.3 && z<8.2) ||
        (Math.abs(x+147.39)<2.5 && z< -40 && z> -47.3)) return
    if (courtPlanting(x,z) || (x>-105 && x<-59 && Math.abs(z+166.3)<10)) return
    // The 2013 photographs show the sidewalk wrapping the light well.
    if (x > -57.49 && x < -52.4 && z > 216.4 && z < 226.44) return
    if (!designed && paved(x,z,.18)) return
    // Center the Wilson shrubs between the Beckman lawn walk and curb.
    if (x > -242.7 && x < -239.6 && z > -206.62 && z < -126.23) {
      const curb = -242.65 + .58*(z+206.62)/80.39
      x = curb + 1.25 + .25*(x-curb-1)
    }
    // Tuck the sprigs behind the stone marker under Baxter's olive.
    // Keeping the count also preserves later plants' random rotations.
    if (Math.abs(x + 6.196) < .84 && Math.abs(z + 89.23) < 1.53) x = -5.06 + .28 * (x + 6.196)
    if (Math.abs(x + 38.68) < .91 && Math.abs(z + 89.12) < 1.53) x = -39.78 + .26 * (x + 38.68)
    // The Ramo display case is the end of the wall. Keep the last
    // sprigs inside it without changing placement on subsequent beds.
    if (soil !== undefined && x > -.37 && x < 4 && z > -40 && z < -36) x = -.652 - .34 * x
    const list = (tiles[gardenTile(x,z)] ??= [])
    // Facilities classifies the entire east lawn as one planting bed.
    // Olive Walk also has lawn between its measured beds and low palms.
    // Keep the samples in sequence to preserve the other beds' rotations.
    // The shared Catalina courts also include lawns and sitting areas.
    if (powellBank(x,z) || oakWalk(x,z) || lindeBed(x,z) || braunBed(x,z) ||
        (x>274.05 && x<276.87 && z>68.62 && z<71.45) || // Slatted benches either side of the Lloyd bend
        (x>275.72 && x<278.3 && z>74.25 && z<76.29) ||
        (x>268.33 && x<270.25 && z>83.16 && z<85.89) ||
        (x>158.91 && x<160.87 && z>22.37 && z<36.12) || // Gravel under the Page ivy
        (x>156.96 && x<158.21 && z>38.48 && z<56.84) ||
        (x> -88 && x< -64.6 && z>3.1 && z<30) || // Gates Annex mulch and walks
        (x> -237 && x< -234 && z>469 && z<473.92) ||
        (x> -113.4 && x< -111.18 && z>151 && z<164.4) ||
        (x> -129.9 && x< -124.97 && z>142.13 && z<144.63) || // Arms screen
        (x> -136.19 && x< -131.45 && z>144.22 && z<147.83) ||
        (x> -123.35 && x< -117.23 && z>143.99 && z<154.2) || // West Bridge furniture
        // Bare banks and the raised bridge at Schlinger.
        (x> -87.96 && x< -75.65 && z> -26.42 && z< -19.53) ||
        (x> -86.5 && x< -81.47 && z> -38 && z<= -26.42) ||
        // Keep the rock border and its pale edge clear below the glass.
        inSchlingerBorder(x,z,.4) ||
        (x> -233 && x< -217 && z>13 && z<34) || // Church lawn
        (!designed && x> -361 && x< -313 && z> -343 && z< -71) ||
        (x>25.1 && x<30.35 && ((z>26.53 && z<35.88) || (z>42.56 && z<46.73))) ||
        // Clear the full door width, plus the radius of the bordering shrubs.
        (Math.abs(x - 69.455) < 2.05 && z >= 103.8 && z < 109.7) ||
        (x>=269.5 && x<297.1 && z>99.62 && z<135) ||
        (x>148.36 && x<265.7 && z>84.05 && z<103.97) ||
        // Grass between Bridge and Linde, with separate clipped rose borders.
        (x> -42.72 && x< -22.81 && ((z>148.73 && z<161.76) || (z>163.42 && z<166.98))) ||
        // Turf on both sides of the diagonal from the store to the library.
        (x>116.85 && x<141.63 && z>74.42 && z<85.57) ||
        // The arc west of the fork at Page is lawn around a spreading tree.
        (x>146 && x<175.5 && z>66.67 && z<85.66) ||
        // The walkthrough shows concrete strips and exposed soil on
        // the north approach to Annenberg. Keep plants out of the aisles.
        (x>137.35 && x<161.25 && z> -259.03 && z< -242.72) ||
        // Keep the two lines on the low courtyard marker visible.
        (Math.abs(x+100.38)<1.12 && z> -210.57 && z< -208.82) ||
        // Keep the central lawn and paved rack apron clear at Bechtel.
        (x>42 && x<55.7 && z> -310 && z< -288.5) ||
        // Keep the glazed return at the end of the planted strip clear.
        (x>35.6 && x<42.16 && z> -318.9 && z< -315.16) ||
        // Keep the red steps inside the two Wilson gatehouses clear,
        // including the north/south treads beyond the central landing.
        (Math.abs(x+218.3)<2.32 && (Math.abs(z-75.32)<3.54 || Math.abs(z-107.73)<3.54)) ||
        (x> -217.89 && x< -215.2 && z>110.54 && z<126.95) ||
        // The Keck glazing and the two chairs sit on a pale, clear apron.
        (x > -111.71 && x < -100.7 && z > -223.18 &&
          z < -218.00 - .19*(x+110.71)) ||
        // The western approach climbs through the planted island to Jorgensen.
        (x>117.53 && x<121.85 && z> -28.4 && z< -22.15) ||
        (x>121.8 && x<128.65 && z> -28.42 && z< -25.2) ||
        (x>126.27 && x<128.2 && z> -31.8 && z< -27.8) ||
        (x>121.2 && x<126.03 && Math.abs(z+18.7)<.34) ||
        // Trim the ferns under Tolman's shuttered windows and beside the tables.
        (x > -97.6 && x < -90.1 && z > -229.6 && z < -222.27) ||
        (x > 275 && x < 301 && z > .45 && z < 18) ||
        (x > 283 && x < 292 && z > -2.8 && z <= .45) ||
        // Nothing grows through the walk below the Athenaeum's arcade.
        (x>=296.3 && x<299.1 && z>=75 && z<116.5)) {
      list.push(null)
      return
    }
    if(x>120.95 && x<126.45 && z> -19.45 && z< -15.55)h=Math.min(h,.19)
    h=fieldSprig(x,z,studyBedHeight(x,z,broadBedHeight(x,z,h)))
    if (!h) {
      list.push(null)
      return
    }
    // Low succulents under the courtyard windows leave the grey sills visible.
    if (x> -43.12 && x< -37.45 && Math.abs(z+94.525)<11) {
      // Suppress sprigs on top of the stone caps and tuck the bordering
      // plants under the olive trees, as in the Mall walk at 264.53 s.
      if (Math.abs(z+94.525)<3.42) {
        list.push(null)
        return
      }
      h*=.54
    }
    if (Math.abs(x+4.85)<1.33 && Math.abs(z+89.23)<1.64) h*=.59
    if (inStrip(x,z)) h *= .68
    if (x> -88 && x< -74 && z> -39 && z<= -26.42) h *= .44
    if (x > -238 && x < -230 && z > 355.6 && z < 385.7) h *= .75
    list.push([x, soil ?? ground(x, z), z, h])
    ctx.beginPath()
    ctx.arc(x, z, h * 0.61, 0, Math.PI * 2)
    ctx.fillStyle = '#2a260f4a'
    ctx.fill()
  }
  for(let i=0;i<7;i++)for(let j=0;j<5;j++){
    const x=-269+i*1.59+.38*Math.cos(i*7+j*11), z=69.19+j*3.15+.55*Math.sin(i+j*4)
    if (Math.abs(z-76.69)>1.36)add(x,z,.36+.14*Math.sin(i*8+j*5),true)
  }
  for(let i=0;i<5;i++)for(const z of [6.9,8])
    add(-17.5+i*.96,z,.75+.14*Math.sin(i*7+z),true)
  // Stagger low shrubs through the grove between the two Olive Walk paths.
  for(let i=0;i<24;i++)for(let j=0;j<9;j++){
    const x=59.5+i*1.88+.45*Math.sin(i+7*j), z=83.3+j*1.7+.48*Math.cos(j+3*i)
    if(x>99 && z<85 || x<74 && z>92+(x-59)*.28)continue
    if(oliveTrees.some(([u,v])=>Math.hypot(x-u,z-v)<1.35))continue
    add(x,z,.54+.18*Math.sin(i*3+j*8))
  }
  for(const z of [66,70,77,81,85,95,100,104,112,116]){
    const x=-242.6-.0016*(z-90)**2
    for(const side of [-1,1]) add(x+side*1.1,z,.55+.11*side,true)
  }
  // Low clusters below the Wilson trees, clear of both crosswalks.
  for(const [x,z] of [[-232,29],[-224,32],[-230,37],[-223,46],[-229,48],[-223,55],[-229,65],[-227,69]])
    for(let i=0;i<7;i++)add(x+1.24*Math.sin(i*2.4),z+1.1*Math.cos(i*2.4),.65+.15*Math.sin(i),true)
  // Broad's low hedge leaves the Wilson windows visible above it.
  for(let i=0;i<16;i++)
    for(let j=0;j<3;j++)
      add(-231+j*1.1,-245+i*1.1+.24*Math.sin(j+i),1.65+.45*Math.cos(i*4+j),true)
  for (const [k, ring, ...holes] of data.surfaces) {
    yield
    if (!['Raised planters', 'Planting beds', 'Shrub borders'].includes(k))
      continue
    const [l, t, r, d] = bounds(ring)
    // Dry gravel beside Broad's north walk. Use the planting boundaries
    // after sampling so the colour does not alter the seeded distribution.
    if (l> -214 && r< -172 && t< -260 && t> -260.5 && d< -250 && d> -250.2) {
      ctx.beginPath()
      for (const loop of [ring,...holes]) {
        ctx.moveTo(...loop[0])
        for(const [x,z] of loop)ctx.lineTo(x,z)
        ctx.closePath()
      }
      ctx.fillStyle='#917860eb'
      ctx.fill('evenodd')
    }
    const step = k === 'Planting beds' ? 1.38 : 0.95
    const contains = plantingRing(ring), exclusions = holes.map(plantingRing)
    const soil = k === 'Raised planters' ? planterLevel(ring) : undefined
    for (let i = l + 0.27; i < r; i += step)
      for (let j = t + 0.28; j < d; j += step) {
        const x = i + rand() * 0.75,
          z = j + rand() * 0.73
        if (!contains(x, z) || exclusions.some(hit => hit(x, z))) continue
        const index =
          4 *
          (Math.round((1024 + x * 2.048)*rasterScale) + Math.round((1072 + z * 2.048)*rasterScale) * 2048*rasterScale)
        const R = pixels[index],
          G = pixels[index + 1],
          B = pixels[index + 2]
        if(x>-184 && x<-121 && z>-351 && z<-307){
          if(G-R>10 && !(x>-165.3 && x<-160.3 && z>-321))
            add(x,z,.91+.32*Math.cos(x*7+z),true)
          continue
        }
        if (G - R < 10 || B > G - 11) continue
        add(x, z, 0.33 + rand() * 0.46 + (k === 'Shrub borders' ? 0.39 : 0),false,soil)
      }
  }
  for (const [x, z, w, d, n] of [
    [-201, -118, 16, 2.5, 91],
    [-188, -118, 8.9, 1.68, 43],
    [-143, -271.7, 14, 1.2, 47],
    [-197, -272, 30, 1.48, 95],
    [49.65, -298.7, 0.86, 12.8, 33],
    [51, -272, 6.6, 1.7, 29],
    [90, -270, 10, 2, 40],
    [129, -34, 1.4, 5, 20],
    [26, 88, 4, 3, 22],
    [-5, 93, 4, 3, 25],
  ]) {
    for (let i = 0; i < n; i++)
      add(x + (rand() - 0.5) * w, z + (rand() - 0.5) * d, 0.29 + rand() * 0.45)
  }
  for(let i=0;i<13;i++) for(let j=0;j<11;j++){
    const x=115.4+.91*i+.18*Math.sin(j*7+i), z=-32.8+.94*j+.14*Math.cos(i*5+j)
    if(Math.hypot(x-120.6,z+28.8)>1)
      add(x,z,(j>8?.44:.72)+.13*Math.cos(i*3+j*8),true)
  }
  // Low, staggered planting beneath the two crowns and beside the east glass.
  for(let i=0;i<45;i++)for(let j=0;j<4;j++){
    const x=-78.68+i*.464+.076*Math.sin(i*j*19),z=217.4+j*.54+.21*Math.sin(3*i+21*j)
    add(x,z,.692+.185*Math.cos(i+7*j),true)
  }
  for(let i=0;i<9;i++)for(let j=0;j<3;j++)
    add(-55.34+j*.539+.063*Math.sin(i),231.6+i*.43,.7+.195*Math.cos(i+5*j),true)
  yield
  rosettes(scene,tiles,ground,[...pavilionPlants(ground),...diamondAgaves(ground)])
  const planted = plantMarket(tiles, data.surfaces, ground, ctx,
    (x,z) => paved(x,z,.18) || approach(x,z))
  broadGroundCover(planted,ground)
  studySoil(ctx)
  studyGroundCover(planted,ground)
  diamondHerbs(planted,ground)
  porchHerbs(planted,ground)
  siteBeds(scene,ground)
  // Fill the raised beds with the same instanced grass as the rest of
  // campus. Append the batch last, preserving the other tiles' seed.
  const south = []
  for (const [x,z,w,d] of [...gateBeds,[54.17,-273.75,6.85,6.36]]) {
    const top = x > 60 ? ground(x,z)+.23 : undefined
    for (let i=.26; i<w-.16; i+=.415) for (let j=.26; j<d-.16; j+=.418) {
      const u=x+i-w/2+.094*Math.sin(j*4+i), v=z+j-d/2+.105*Math.cos(j+i*6)
      const h=(x > 60 ? .421 : .643)+.149*Math.sin(2*u+4*v)
      south.push([u,top ?? ground(u,v),v,h])
    }
  }
  const obj = new T.Object3D()
  // Two short beds of groundcover on either side of the stair. Reuse
  // the existing sprites and keep the lettering and the benches clear.
  const biology=[]
  for(const s of [-1,1])for(let j=0;j<17;j++)for(let k=0;k<5;k++){
    const x=-41.31+k*.569+.188*Math.sin(j*7+k*1.99+s)
    const z=-94.525+s*(3.69+j*.383+.147*Math.sin(2.23*j+5*k+s))
    if((Math.abs(x+38.68)<.47 && Math.abs(z+89.12)<1.25) ||
       (x> -39.3 && z> -85.03)) continue
    const h=.291+.092*Math.sin(x*9+z*11)
    biology.push([x,ground(x,z),z,h])
  }
  // The film shows a staggered band of low green planting beyond the
  // mulched bank. Keep the gap below the bridge and the bypass open.
  const bank=[]
  for(let i=0;i<16;i++)for(let j=0;j<8;j++) {
    const x=-81.72+i*.377+.093*Math.sin(4*i+13*j)
    const z=-27.88+.386*(x+81.72)-j*.42+.128*Math.cos(i+4*j)
    const h=.315+.11*Math.sin(i*2+j*5)+.18*j/7
    bank.push([x,ground(x,z),z,h])
  }
  for (const tile of [...Object.values(planted),south,biology,bank,poolHerbs(ground)]) {
    yield
    const instance = new T.InstancedMesh(geo, mat, tile.length)
    let count=0
    for (const sample of tile) {
      const { turn, tint, rise } = plantLook(sample, rand)
      obj.rotation.y = turn
      const color = new T.Color(...tint)
      if (!sample) continue
      const [x, y, z, h] = sample
      // Keep the random stream unchanged beyond the garden terrace.
      if (gardenFloor(x,z) || inChenBed(x,z) || inSchlingerSign(x,z)) continue
      obj.position.set(x, y, z)
      const spread=h*(1.47+.24*Math.sin(x*4+z*11))
      obj.scale.set(spread, h * rise, spread)
      obj.updateMatrix()
      instance.setMatrixAt(count, obj.matrix)
      instance.setColorAt(count++,color)
    }
    instance.count=count
    if(!count)continue
    instance.receiveShadow = true
    scene.add(clipped(instance, 66, 29, true))
  }
}

// The shared bed types which need no batch of their own.
function siteBeds(scene, ground) {
  bedMesh(scene, groundMat(), matMaterial(65), lindeMat(ground), 84, 45)
  const { cobbles, tufts, mats } = braunFrontage(ground)
  bedMesh(scene, cobblePatch(), undefined, cobbles, 60, 30)
  bedMesh(scene, cobblePatch(paleStones), undefined, diamondCobbles(ground), 60, 30)
  bedMesh(scene, grassTuft(), undefined, tufts, 60, 30)
  bedMesh(scene, groundMat(), matMaterial(0), mats, 60, 30)
}

// A narrow concrete lip follows the edge of in-ground lawns. Sample both
// sides of the survey lines so the coping sits on the sloped surface.
export function borders(b, ground, data) {
  for (const [k, source] of data.surfaces) {
    const ring = k === 'Lawn areas' ? pondLawn(source) : source
    if (k !== 'Lawn areas' && k !== 'Raised planters') continue
    if(k==='Raised planters' && [30.19,31.41].includes(ring[0][0]) && ring[0][1]>153 && ring[0][1]<156)continue
    if(k==='Lawn areas' && ring[0][0]===-223.6 && ring[0][1]===116.28)continue
    const raised = k === 'Raised planters'
    if(raised && ring[0][0]===41.16 && ring[0][1]===-213.34)continue // Moore hedge
    if(raised && ring[0][0]===-348.59 && ring[0][1]===-107.32){
      courtPlanter(b,ground,ring)
      continue
    }
    if(raised && olivePlanter(ring)) {
      plantOlive(b,ring)
      continue
    }
    const soil = raised && planterLevel(ring)
    if (soil) {
      raisedCorner(b, ring, soil)
      continue
    }
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [X, Z] = ring[(i + 1) % ring.length]
      // The Wilson name wall replaces this portion of the low lip.
      if(raised && ring[0][0]===-229.73 && (z+Z)/2<-110)continue
      if ([x,X].some(a=>a>53 && a<74) && z>23 && z<56) continue
      if(x>-166 && x<-129 && z>-248 && z<-222) continue
      if (westLawn(x, z) || westLawn(X, Z)) continue
      if (southLawn(x, z) || southLawn(X, Z)) continue
      if (courtPlanting(x,z) || courtPlanting(X,Z)) continue
      const w = Math.hypot(X - x, Z - z),
        n = Math.ceil(w / 1.14)
      if (w < 0.01) continue
      const off = (raised ? 0.087 : 0.061) / w
      const point = (j, s, h) => {
        const u = x + ((X - x) * j) / n + (Z - z) * off * s,
          v = z + ((Z - z) * j) / n - (X - x) * off * s
        return [u, ground(u, v, false) + h, v]
      }
      const top = raised ? 0.165 : 0.028
      for (let j = 0; j < n; j++) {
        const a = point(j, -1, top),
          c = point(j, 1, top),
          A = point(j + 1, -1, top),
          C = point(j + 1, 1, top)
        if(!raised && ring[0][0]===-220.21 && [42,64.5].some(z=>Math.abs((a[2]+A[2])/2-z)<1.85))continue
        if(!raised && ring[0][0]===-220.21 && a[2]>41 && a[2]<65 && a[0]<-223)continue
        if(raised && ring[0][0]===-216.11 && i<2)continue
        if (entrance(a[0],a[2])) continue
        // Break the low border only at the Guggenheim threshold.
        if (Math.abs((a[0]+A[0])/2 - 69.455) < 2.1 && a[2] >= 103.8 && a[2] < 109.7) continue
        if (a[0] > 152 && a[0] < 161 && a[2] > -249 && a[2] < -241) continue
        b.quad(a, c, C, A, '#c0b8a7')
        for (let side of [-1, 1])
          b.quad(
            point(j, side, -0.096),
            point(j + 1, side, -0.096),
            side === 1 ? C : A,
            side === 1 ? c : a,
            '#8b8275',
          )
      }
    }
  }
}

function entrance(x,z) {
  // Young clinic driveway landing, ramp and the return to the side door.
  if (x>23.9 && x<27.8 && z>241 && z<245) return true
  if (z>240 && z<271 && Math.abs(x-35.57-.087*(z-241))<1.52) return true
  if (x>34 && x<40.8 && z>267 && z<271.5) return true
  if(x>-231 && x<-219 && Math.abs(z-182.18)<2.08)return true
  if(x>-166 && x<-129 && z>-249 && z<-222) return true
  if(x>274 && x<284 && Math.abs(z-63.2)<1.6) return true
  if(x>53 && x<74 && z>23 && z<56) return true
  if(x>135 && x<204 && z>-300 && z<-272) return true
  return (x>299 && x<330 && z>87 && z<104) || (x>258 && x<267 && z>0 && z<15) ||
    (x>188 && x<223 && z>76 && z<89) ||
    (x>-222 && x<-212 && z>109 && z<117) ||
    (x>105.7 && x<114.3 && z>-220 && z<-212) ||
    (x>132.6 && x<136 && z>-217 && z<-207) ||
    (x>154 && x<161 && z>36 && z<39) ||
    (x>250.9 && x<260.6 && z>60.3 && z<71) ||
    (x>234.8 && x<248.3 && z>45.2 && z<49.6) ||
    (x>140.6 && x<150.6 && z>-44.6 && z<-36.6) ||
    (x>158 && x<166 && z>-12 && z<-3)
}
