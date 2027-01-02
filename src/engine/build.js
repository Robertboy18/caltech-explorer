import { crownView } from './crownView'
import { pasadenaBays } from '../world/city/pasadenaBays'
import { lakeAvenue, lakeCrowns } from '../world/city/lakeAvenue'
import { lakePaving } from '../world/city/lakePaving'
import { officeCourt } from '../world/city/officeCourt'
import { synchrotron } from '../world/other/synchrotronWing'
import { gradeMap, look } from '../materials/materialPreview'
import { groundTiles } from './groundTiles'
import { pondGrove, mallTreeHeight, oliveMulch, walkPlanting } from '../world/grounds/pondWalk'
import { gardenCanopy, gardenShade, gardenDetails } from '../world/throop/throopGarden'
import { fieldPlanting } from '../world/athletics/southField'
import { parkGrove, parkSoil, tournamentGate } from '../world/athletics/tournament'
import { diamondSeats } from '../world/athletics/diamondSeats'
import { fieldPorch } from '../world/athletics/fieldPorch'
import { diamondGarden, plantDiamond } from '../world/athletics/diamondGarden'
import { diamondGravel } from '../world/athletics/diamondBeds'
import { mallHall } from '../world/baxter/mallHalls'
import { finishShader, finishTable } from '../materials/finishTable'
import { cornerBatches, cylinderLOD, packBatch, shareCorners } from './packedGeometry'
import { isBulb, windowGlow, openingMemory, lightMap, poolShader, poolUniforms, lamps } from './lighting'
import { youngClinic, wellnessHouse, ardenTrees } from '../world/other/wellness'
import { downs, labTrees } from '../world/other/downs'
import { cahill } from '../world/cahill/cahill'
import { satelliteFans } from '../world/other/satelliteFans'
import { quantumLab } from '../world/quantum/quantumLab'
import { campusTrees } from '../world/grounds/campusTrees'
import { engineeringCourt } from '../world/keck/keckEngineering'
import { chemStorage, dabneyGarden } from '../world/grounds/gardenWalls'
import { chester, chesterPlant, fireStation } from '../world/north/chester'
import { hillHouse, carriageGarage } from '../world/houses/hillHouses'
import { admissions } from '../world/other/admissions'
import { delMar } from '../world/delmar/delMar'
import { keckBuilding, keckCourt, receivingWall } from '../world/keck/keck'
import { northHolliston, industrialCourt } from '../world/north/northHolliston'
import { hollistonGarage } from '../world/holliston/hollistonGarage'
import { shopRoofs } from '../world/shops/shopRoofs'
import { hollistonFace, hollistonCourt, hollistonTrees } from '../world/holliston/holliston'
import { chemistryFace } from '../world/chemistry/chemistryCourt'
import { noyesRoof } from '../world/chemistry/noyesNorth'
import { joint, centerDeck } from '../world/engineering/engineeringPlan'
import { flightRoofs } from '../world/galcit/flightRoofs'
import { oliveLabFace, oliveEntries } from '../world/galcit/oliveLabs'
import { churchTrees } from '../world/wilson/wilsonFlights'
import { streetFace, streetGardens, streetTrees, steppedLabs } from '../world/wilson/wilsonLabs'
import { powellRoof } from '../world/wilson/powellRoof'
import { braun, noyes, schlingerSides, schlingerWest, churchFront } from '../world/chemistry/chemistry'
import { plantTennisWalk, plantBrownFront, fieldVerge } from '../world/athletics/fieldGarden'
import { onBarn } from '../world/athletics/barnPlan'
import { onFieldStair } from '../world/athletics/fieldStairPlan'
import { plantCourtVerge, athleticsWalk, courtCanopy } from '../world/athletics/athleticsWalk'
import { trackBarn } from '../world/athletics/trackBarn'
import { brownBays } from '../world/athletics/brownBays'
import { alumniWall, orangePanel } from '../world/athletics/alumniWall'
import { brownName } from '../world/athletics/brownName'
import { powellTree, displacedTree } from '../world/grounds/powellLawn'
import { westCanopy, plantWestWalk, plantStoreWalk, storeOpening } from '../world/hameetman/hameetmanWalk'
import { laneCanopy, plantMooreLane } from '../world/moore/mooreLane'
import { plantMooreWalk } from '../world/moore/mooreWalk'
import { cloisterTrees, plantCloister } from '../world/houses/cloister'
import { spineGarden, lindeTrees, roseBeds } from '../world/grounds/spineGarden'
import { lindeBenches } from '../world/linde/lindeBenches'
import { merkinGarden, merkinSeat, merkinShade, merkinWest, merkinReturn } from '../world/kerckhoff/merkinGarden'
import { southMoore } from '../world/moore/moorePortals'
import { mooreOutline } from '../world/moore/mooreSouthPlan'
import { mooreCourt, mooreWall } from '../world/moore/moore'
import { historicFront } from '../world/dabney/historicFronts'
import { dabneyRoof } from '../world/dabney/dabneyRoof'
import { loungeEast } from '../world/dabney/dabneyPlan'
import { inFountain } from '../world/beckman/beckman'
import { createContacts } from '../gameplay/contacts'
import { schlingerBeds } from '../world/chemistry/schlingerWalk'
import { morrisroe, morrisroeTree, morrisroeBed, centralPlant } from '../world/kit/plant'
import { groundLevel } from '../world/kit/covered'
import { connector, linkFace } from '../world/grounds/connectors'
import { calderBridge } from '../world/chemistry/calder'
import { spaldingTerrace, spaldingTrees } from '../world/spalding/spalding'
import { watson, watsonTrees, watsonFace, approachTrees } from '../world/watson/watson'
import { heartCourt } from '../world/grounds/heartCourt'
import { palmCourt, roadFacade, roadsideTrees, roadFronts } from '../world/grounds/roadFronts'
import { broadStairs } from '../world/broad/broadStairs'
import { broadRoofEdge } from '../world/broad/broadCenter'
import { bridgeShade, bridgeBank } from '../world/bridge/bridgeShade'
import { annexTrees, annexShoots, annexCanopy } from '../world/grounds/annexGarden'
import { broadCafe, broadLawn } from '../world/broad/broadCafe'
import { gateTree } from '../world/athenaeum/gateVerge'
import { diningShade } from '../world/athenaeum/diningPatio'
import { eastCourts } from '../world/athenaeum/eastCourts'
import { houseCourts, pagePlanting } from '../world/houses/houseCourts'
import { bridgeTower } from '../world/bridge/bridgeEntrance'
import { lindeDeck, lindeWest } from '../world/linde/lindePortal'
import { lindeFront, lindeRoof } from '../world/linde/lindeFront'
import { browneExterior, browneGarden, browneTrees } from '../world/browne/browne'
import { serviceYard, serviceWall } from '../world/other/serviceYard'
import { stairTower } from '../world/annenberg/annenberg'
import { eastFront } from '../world/spalding/spalding'
import { westLawn } from '../world/grounds/westLawn'
import { oliveRow, oliveTreeLevel, oliveFurniture } from '../world/grounds/oliveWalk'
import { porchShade } from '../world/houses/northPorch'
import { carriageShade, flemingCannon } from '../world/fleming/fleming'
import { eastGrove } from '../world/houses/ricketts'
import { galleryEdge } from '../world/houses/houseGalleries'
import { southFront, southLawn } from '../world/houses/southHouses'
import { cornerFront, labFront, labSides, pavilion, muddGate, wells, treeWells, northWell, bracedWell, courtPlanting } from '../world/other/labCourt'
import { galleryOutline } from '../world/beckman/instituteRoof'
import { roofCuts, roofWells } from '../world/beckman/instituteWells'
import { instituteEnd, lawnFront, instituteSigns } from '../world/beckman/institute'
import { promenade, poolTrees } from '../world/grounds/genePool'
import { placeBuilding } from '../world/kit/foundations'
import { surveyNormals, terrainEdge, terrainGrid, terrainRows } from './terrainGrid'
import { valleyFloor, valleyGrid } from '../world/city/valleyJoin'
import { assemble } from './loadSlices'
import { mappedStairs, stepIndex, walkingSurface } from '../gameplay/stairs'
import { wilsonDrive } from '../world/wilson/wilsonDrive'
import { streetObjects, isStreet } from '../world/grounds/streets'
import { gymTrees, gymOutline } from '../world/braun/braunPlan'
import { gymRoof, brownFront } from '../world/athletics/aquatics'
import { flightMaterials } from './flightShading'
import { district, clipped, tileBatches, tileMesh } from './distance'
import { gardenBeds, borders } from '../world/grounds/beds'
import { valleyMaterial } from '../world/city/valley'
import { suburbs } from '../world/city/valleyEdge'
import { keckBeds, keckTrees } from '../world/keck/keckBeds'
import { shelterTrees } from '../world/houses/northShelters'
import { oak, courtOak, lindeCourtGarden } from '../world/linde/lindeOak'
import { lindeBench } from '../world/linde/lindeBench'
import { plantCover } from './hedgeCrowns'
import { bendSeats } from '../world/grounds/bendSeats'
import { keckSeats } from '../world/keck/keckSeats'
import { studyTrees, studyLights } from '../world/bechtel/moorePlanting'
import { broadWalk, broadTree, broadTrees, broadCrossing, crossingTree } from '../world/grounds/broadWalk'
import { wilsonCanopy, wilsonTrees } from '../world/wilson/wilsonGrove'
import { entryTrees as kerckhoffTrees } from '../world/kerckhoff/kerckhoffEntry'
import { associatesLandscape, associatesCourt } from '../world/grounds/associates'
import { gardenTables } from '../world/grounds/gardenTables'
import { karmanWalk } from '../world/galcit/karman'
import { hallTables } from '../world/hall/hallTables'
import { armsGarden } from '../world/arms/armsGarden'
import { armsRoof, armsReturn } from '../world/arms/armsRoof'
import { equipment, parapet } from '../world/kit/roofs'
import { roofDetails } from '../world/kit/roofDetails'
import { courtArcades, courtPlantings } from '../world/houses/residenceArcades'
import { northWilsonWall } from '../world/wilson/northWilson'
import { wilsonFront } from '../world/wilson/wilsonHouses'
import { gableReturn, hipPlanes, houseRoofs, pitchTriangle } from '../world/houses/tileRoofs'
import {
  hasNorthEnd, northFeatures, stepEaves, stepRoof, stepWalls, wallSpans,
} from '../world/houses/northHouseRoofs'
import { fitzhughCasements, fitzhughGables } from '../world/wilson/fitzhughGables'
import { fairchild, kellogg } from '../world/other/quads'
import { jorgensen } from '../world/jorgensen/jorgensen'
import { resnick } from '../world/resnick/resnick'
import { directory } from '../map/directory'
import { bechtel } from '../world/bechtel/bechtel'
import { courtTrees as pavilionTrees, gateTrees } from '../world/bechtel/pavilionPlan'
import { courtFountain, courtFace } from '../world/beckman/beckmanCourt'
import { chen } from '../world/chen/chen'
import { chenCanopy, chenTrees } from '../world/chen/chenCladding'
import { chenBenches } from '../world/chen/chenBenches'
import { tolmanTables } from '../world/tolman/tolmanTables'
import { tolmanShades } from '../world/tolman/tolmanShades'
import { catalinaBuilding } from '../world/catalina/catalina'
import { accessPlan } from '../world/catalina/catalinaAccess'
import { plantCourts, courtyardPaths, courtyardSoil } from '../world/catalina/catalinaCourt'
import { clubPatio } from '../world/catalina/catalinaPatio'
import { courtNumbers } from '../world/catalina/catalinaSigns'
import { drawAccess } from '../world/catalina/catalinaSteps'
import { redwoods, courtEdge, groveInfill, southTrees } from '../world/catalina/catalinaGrove'
import { hameetman } from '../world/hameetman/hameetman'
import { patioTrees, terrace } from '../world/hameetman/terrace'
import { bikes, studentServices, southBalcony, athenaeum, onServiceRoof } from '../world/athenaeum/east'
import { onCourt } from '../world/athletics/tennis'
import { tennis } from '../world/athletics/courtModels'
import { glazing, isWindow, reflects } from '../materials/glazing'
import { profiles } from '../world/kit/profiles'
import { averyTower } from '../world/avery/averyBay'
import { averyWallEdge } from '../world/avery/avery'
import { libraryGlass } from '../world/avery/averyOptics'
import { facadeBay } from '../world/houses/facades'
import { terrainSampler, groundMesh, pools } from '../world/grounds/relief'
import { tree, bark, stemGeometry, leaningTrunk, palmShaft, mallStems, oliveTrunks, treeBatches } from '../world/grounds/grove'
import { shrubbery } from '../world/grounds/shrubs'
import { haze, soil } from '../materials/detail'
import { surfaces, libraryPaving, entrySurfaces } from '../world/grounds/surfaces'
import { landmark, details } from '../world/kit/campus'
import * as T from 'three'
import { canopySpacing, plantingMask } from '../world/grounds/planting'
import { mallPalms, poolOpening, scatterTrees } from '../world/grounds/treeInfill'
import { parkCars } from '../world/grounds/motorcourt'
import { buildingIndex } from '../gameplay/geo'
const tau = Math.PI * 2,
  S = Math.sin,
  C = Math.cos
let seed = 823
function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const pick = (a) => a[Math.floor(rnd() * a.length)]
const mat = new T.MeshLambertMaterial({
  vertexColors: true,
  side: T.DoubleSide,
})
export const nightLight = lamps.night
const poolsMap = lamps.pools
const localGrade = { value: null }
const centerGrade = { value: 0 }
mat.onBeforeCompile = haze
const finishes = { value: null }
const architecture = mat.clone()
architecture.onBeforeCompile = (shader) => {
  haze(shader)
  shader.uniforms.lamps = nightLight
  poolUniforms(shader, poolsMap)
  finishShader(shader, finishes)
  shader.fragmentShader =
    poolShader + `
      #ifdef DRY_DAY_FLIGHT
        const float lamps=0.;
      #else
        uniform float lamps;
      #endif
      varying float glow;
    ` +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'outgoingLight+=lamps*max(0.,glow)*vec3(1.,.58,.235);\n#include <opaque_fragment>',
    )
  if (look) shader.uniforms.localGrade = localGrade
  glazing(shader, centerGrade)
}
flightMaterials(architecture, 106)
const cube = new T.BoxGeometry(),
  round = new T.CylinderGeometry(1, 1, 1, 24),
  pendant = new T.CylinderGeometry(1, 1, 1, 12),
  postLOD = cylinderLOD(round),
  ball = new T.IcosahedronGeometry(1)
const obj = new T.Object3D(),
  col = new T.Color()
// Most vertices share one of a few hundred finishes. Converting CSS colours
// to linear RGB once saves millions of repeated conversions on the first load.
const palette = new Map()
function finish(c) {
  if (typeof c !== 'string' && typeof c !== 'number')
    return { color: col.set(c), pane: 0 }
  let f = palette.get(c)
  if (!f) {
    f = { color: new T.Color(c), pane: reflects(c) }
    palette.set(c, f)
  }
  return f
}
export class Batch {
  constructor(steps, fixtures) {
    this.fixtures = fixtures
    this.steps = steps
    this.contacts = steps?.contacts
    this.bench = steps?.bench
  }
  tread(...args) {
    this.steps.add(...args)
    this.box(...args)
  }
  count = 0
  lamps = []
  openings = openingMemory()
  trim = []
  // For a batch whose positions have no reader left. Sharing corners moves
  // the geometry to new arrays, and these old ones would otherwise stay.
  release() {
    this.p = null
  }
  // Lines narrower than a distant pixel sparkle as the camera moves.
  // Everything drawn here belongs to the close range only.
  fine(draw) {
    const start = this.count,
      mark = this.trim.length
    draw()
    this.trim.length = mark
    this.trim.push(start, this.count)
  }
  p = new Float32Array(3072)
  c = new Float32Array(3072)
  panes = new Uint8Array(1024)
  reserve(n) {
    if (this.count + n <= this.panes.length) return
    const size = Math.max(this.count + n, this.panes.length * 2)
    for (const key of ['p', 'c', 'panes']) {
      const next =
        key === 'panes' ? new Uint8Array(size) : new Float32Array(size * 3)
      next.set(this[key])
      this[key] = next
    }
  }
  vertex(x, y, z, c, m = 1) {
    const { color, pane } = finish(c)
    this.reserve(1)
    let j = this.count * 3
    this.panes[this.count++] = pane
    this.p[j] = x
    this.p[j + 1] = y
    this.p[j + 2] = z
    this.c[j] = color.r * m
    this.c[j + 1] = color.g * m
    this.c[j + 2] = color.b * m
  }
  // The two triangles of a quad, shaded along its near edge. Written in one
  // pass, as walls make millions of these during the first load.
  corners(a, b, c, d, t, m) {
    const { color, pane } = finish(t)
    this.reserve(6)
    const { p, c: rgb } = this,
      { r, g, b: blue } = color
    this.panes.fill(pane, this.count, this.count + 6)
    for (let i = 0, j = this.count * 3; i < 6; i++, j += 3) {
      const v = i === 1 ? b : i === 2 || i === 4 ? c : i === 5 ? d : a
      const shade = v === a || v === b ? m : 1
      p[j] = v[0]
      p[j + 1] = v[1]
      p[j + 2] = v[2]
      rgb[j] = r * shade
      rgb[j + 1] = g * shade
      rgb[j + 2] = blue * shade
    }
    this.count += 6
  }
  shape(g, x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0, room) {
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.set(rx, ry, rz, 'YXZ')
    obj.updateMatrix()
    const e = obj.matrix.elements,
      a = g.attributes.position.array,
      index = g.index?.array
    const { color, pane } = finish(c)
    const n = index?.length ?? a.length / 3
    // Remove only entire small solids at distance. Irregular roof
    // triangulations, wall sheets and custom meshes always stay intact.
    const diameter = g === round ? 2 * w : w
    const depth = g === round ? diameter : d
    // Beyond the close range, draw thin panels as the original pair of
    // broad faces. Keep their exact UV-free glazing, normals and night masks.
    // BoxGeometry emits ±X, ±Y, ±Z in twelve-vertex pairs.
    const area = Math.max(Math.abs(diameter * h), Math.abs(diameter * depth), Math.abs(h * depth))
    if (g === cube || g === round) {
      const small = area <= (this.posts ? 0.24 : 0.9)
      const short = Math.min(Math.abs(w), Math.abs(h), Math.abs(d))
      if (g === cube && (isWindow(pane) || isBulb(c) || (short <= 0.09 && area >= 0.28))) {
        const start = this.count + (short === Math.abs(w) ? 0 : short === Math.abs(h) ? 12 : 24)
        if (start > this.count) this.trim.push(this.count, start)
        if (start + 12 < this.count + n) this.trim.push(start + 12, this.count + n)
      } else if (small && !(this.posts && g === round)) {
        this.trim.push(this.count, this.count + n)
      }
    }
    if (g === round && Math.abs(w) <= .4) this.posts?.push(this.count)
    if (isBulb(c)) {
      this.fixtures?.push([x,y,z])
      this.lamps.push([this.count,n,2.4])
    } else if (isWindow(pane) && g===cube) {
      let glow=room
      if(glow===undefined) {
        // A turned box runs along its longer side.
        const along=w>=d, width=along ? w : d, c=C(ry), s=S(ry)
        glow=this.openings(windowGlow(x,y,z,width,h),x,y,z,along?c:s,along?-s:c,width,h)
      }
      if(glow) this.lamps.push([this.count,n,glow])
    }
    this.reserve(n)
    this.panes.fill(pane, this.count, this.count + n)
    // The three spare high bits carry a rectangular glass corner. Reuse
    // the cube's vertex UVs so rotated walls need no second UV buffer.
    if (g === cube && isWindow(pane) && pane !== 6 && h > .42 && Math.max(w,d) > .34) {
      const uv = g.attributes.uv.array
      for (let i = 0; i < n; i++) {
        const k = index[i] * 2
        this.panes[this.count + i] |= 32 + 64 * uv[k] + 128 * uv[k+1]
      }
    }
    const pos = this.p,
      rgb = this.c
    for (let i = 0, j = this.count * 3; i < n; i++, j += 3) {
      const k = 3 * (index ? index[i] : i),
        u = a[k],
        v = a[k + 1],
        r = a[k + 2]
      pos[j] = e[0] * u + e[4] * v + e[8] * r + x
      pos[j + 1] = e[1] * u + e[5] * v + e[9] * r + y
      pos[j + 2] = e[2] * u + e[6] * v + e[10] * r + z
      rgb[j] = color.r
      rgb[j + 1] = color.g
      rgb[j + 2] = color.b
    }
    this.count += n
  }
  box(...a) {
    this.shape(cube, ...a)
  }
  // Narrow structural supports must survive the same distances as their loads.
  beam(...args) {
    const mark = this.trim.length
    this.box(...args)
    this.trim.length = mark
  }
  rail(x, y, z, r, h, c, yaw, pitch) {
    this.shape(round, x, y, z, r, h, r, c, yaw, pitch)
  }
  cyl(x, y, z, r, h, c) {
    this.shape(round, x, y, z, r, h, r, c)
  }
  quad(a, b, c, d, t, m = 1, room, framed = true) {
    const pane=reflects(t)
    if(isWindow(pane)){
      let glow=room
      if(glow===undefined) {
        const w=Math.hypot(b[0]-a[0],b[2]-a[2]), h=Math.abs(d[1]-a[1])
        glow=this.openings(windowGlow(...a,w,h),
          (a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,(b[0]-a[0])/w,(b[2]-a[2])/w,w,h)
      }
      if(glow) this.lamps.push([this.count,6,glow])
    }
    this.corners(a, b, c, d, t, m)
    // Arch fans, triangular lights and the gradient bands in one
    // large sheet of glass must not get a border on each facet.
    if (framed && isWindow(pane) && pane !== 6 && a[1]===b[1] && c[1]===d[1] &&
        d[1]-a[1]>.42 && Math.hypot(b[0]-a[0],b[2]-a[2])>.34 &&
        a[0]===d[0] && a[2]===d[2] && b[0]===c[0] && b[2]===c[2]) {
      this.panes.set([pane+32,pane+96,pane+224,pane+32,pane+224,pane+160], this.count-6)
    }
  }
  // Bake the loss of open sky into the existing vertex colours. This
  // leaves glass flags and the separately stored night lighting alone.
  shade(start, factor) {
    const {p,c} = this
    for(let j=start*3;j<this.count*3;j+=3) {
      const m=factor(p[j],p[j+1],p[j+2])
      c[j]*=m
      c[j+1]*=m
      c[j+2]*=m
    }
  }
  // Bake falloff on a small range of masonry vertices. Reuse the dusk
  // uniform and preserve any bulbs already authored in that range.
  uplight(start, intensity) {
    ;(this.uplights ??= []).push([start, this.count, intensity])
  }
  mesh(table, g) {
    if (!g) {
      g = packBatch(this, table)
      if (table) shareCorners(g, true)
    }
    const m = new T.Mesh(g, table ? architecture : mat)
    m.receiveShadow = m.castShadow = true
    return m
  }
}
// Five glazed bays on Schlinger's angled south face. The side lights
// sit behind the horizontal screens, with a continuous projecting soffit.
function schlingerSouth(h,len,plane,box) {
  const w=len/5, metal='#767877'
  plane(0,-4,len,h+4,0,'#847360')
  for(let i=0;i<5;i++){
    const u=(i+.5)*w
    plane(i*w+.09,-.5,w-.18,h+.4,.04,'#26383c')
    for(let j=0;j<4;j++){
      const bottom=j*h/4
      for(const side of [-1,1]){
        const x=u+side*w*.19
        plane(x-w*.187,bottom,w*.374,h/4-.08,.085,
          (i+j+side)%3===0?'#526357':'#405b65')
      }
      box(u,bottom,w-.14,.16,.11,.12,metal)
    }
    for(const offset of [-.38,0,.38])
      box(u+w*offset,h/2,.055,h,.21,.41,metal)
    for(let j=0;j<20;j++)
      box(u,.51+j*(h-.95)/20,w*.77,.065,.35,.44,'#686457')
  }
  for(let i=0;i<=5;i++){
    box(i*w,h*.55,.27,h*.9,.63,1.33,'#998b73')
    box(i*w,.85,1.55,3.6,.19,.41,'#9a856a')
  }
  box(len/2,h+.04,len+3.1,.24,.75,3.64,'#70533e')
}

export function structure(b, o, ground, glass, scene, approaches) {
  if (o.mall) return mallHall(b, o)
  if(o.truss){
    hollistonGarage(b,o,ground)
    return equipment(b,o)
  }
  if (o.code === '008') return youngClinic(b,o,ground)
  if (o.code === '308') return wellnessHouse(b,o,ground)
  if (o.code === '006') return eastFront(b,o,glass)
  if(o.code==='047') return downs(b,o,ground)
  if (o.code === '017') return cahill(b,o)
  if (o.code === '143') return quantumLab(b,ground)
  if (o.code === '290') return fireStation(b,ground)
  if (['010','011','015'].includes(o.code) && o.bounds[2]-o.bounds[0]>10) {
    chester(b,o,ground)
    if (o.northRoof?.tile) chesterPlant(b,o.northRoof)
    return
  }
  if (!o.code && Math.abs(o.bounds[2]-341.88)<.02 && Math.abs(o.bounds[1]+280.16)<.02)
    return hillHouse(b,o,ground)
  if (o.bounds[2]>330 && ['007','097','070','071','009','098','067','390'].includes(o.code))
    return hillHouse(b,o,ground)
  // Detached garage on the Einstein driveway has no Facilities code.
  if (!o.code && Math.abs(o.bounds[2]-317.42)<.02 && Math.abs(o.bounds[1]+226.93)<.02)
    return carriageGarage(b,o,ground)
  if (o.code === '090') return admissions(b,ground)
  if (o.code === '383') return delMar(b,o.base,ground)
  if(o.code==='027A')return // Open Merkin courtyard, paved with the exterior steps.
  if(o.code==='030A')return chemStorage(b,o,ground)
  if(o.code==='040'){
    dabneyGarden(b,ground)
    // The low wing occupies the last bay of the mapped east end.
    o={...o,p:o.p.map(([x,z])=>[Math.min(x,loungeEast),z])}
  }
  steppedLabs(b,o)
  if(o.groundPlan){
    groundLevel(b,o)
    if(o.groundPlan.garage)return
    const rise=o.groundPlan.clearance
    o={...o,base:o.base+rise,h:o.h-rise}
  }
  if (o.code === '270' || o.code === '069') {
    serviceYard(b, o, ground)
    if (o.code === '270') return
  }
  if (o.code === "127") return keckBuilding(b,o)

  if (o.code === '096C') return broadCafe(b,o)
  if (o.code === '038') return kellogg(b, o, ground)
  if (o.code === '043') return fairchild(b, o, ground, approaches)
  if (o.code === '049') o = synchrotron(b, o, ground)
  if (o.code === '080') return jorgensen(b, glass, o, ground)
  if (o.code === '019') return resnick(b, glass, o, ground)
  // Fitzhugh's rear wing is one storey under two gables. The main house
  // stops where it begins.
  if (o.fitzhugh) {
    fitzhughGables(b, o.fitzhugh)
    fitzhughCasements(b, o, ground)
    o = { ...o, p: o.fitzhugh.p }
  }
  const {
    p,
    holes,
    h,
    name,
    base: y,
    bounds: [l, t, r, d],
  } = o
  if (o.catalina) return catalinaBuilding(b,o,ground)
  if (o.code === '014') return bechtel(b, glass, o, ground)
  if (o.code === '018') return chen(b, o, ground, glass)
  if (o.code === '051') {
    centerGrade.value = o.base
    return hameetman(b, o, glass, ground)
  }
  if (o.utility) return centralPlant(b)
  if (o.code === '022') {
    morrisroeBed(b, ground)
    return morrisroe(b,o)
  }
  if (o.code === '060') southBalcony(b,o)
  if (o.code === '061') return athenaeum(b, o, ground)
  if (o.code === '086') return studentServices(b, o, ground)
  if (landmark(b, o, approaches)) return
  if (o.code === '001') {
    brownBays(b,o,ground)
    brownName(b,o.base)
    orangePanel(b,o.base)
  }
  if (o.code === '001' || o.code === '003') gymRoof(b, o)
  const core = l > -335 && r < 360 && t > -385 && d < 510
  const profile = profiles[o.code]
  const terra = !(o.code && o.flatRoof) && (profile?.pitched ?? rnd() < 0.38) && !o.surveyFlat
  const wall = profile?.wall ||
      pick(['#c7b69f', '#efdfc5', '#d6cec2', '#e3d1b6', '#b4ae98', '#dac2b3'])
  const roof = o.membrane ?? (o.code === '074' ? '#d3cfc0' : o.code === '052' ? '#b7b2a7' : profile?.roof ||
      (terra
        ? pick(['#8f5240', '#965737', '#77564b'])
        : pick(['#aeabb0', '#b5ad98', '#7e7365'])))
  const trim = profile?.trim || '#dcc7aa'
  const floors = Math.min(6, Math.max(1, Math.round(h / 3.9))),
    fh = h / floors
  if (o.code === '099') averyTower(b,o)
  if (o.code === '052') browneExterior(b)
  if (o.code === '016') stairTower(b,glass,ground)
  if (o.code === '021') connector(b,o)
  if (o.code === '093') {
    mooreCourt(b,ground,scene)
    southMoore(b,o,ground)
  }
  if (o.code === '096') broadStairs(b,glass,o.stairBase,h/3)
  if (o.code === '030') calderBridge(b,o)
  if (o.code === '023') muddGate(b)
  if (o.code === '027') pavilion(b,y)
  // Close the east wall behind the three entrances. Leave the stair and
  // bridge footprint out of the office roof and curtain walls.
  const outline = o.code === '096' ? [...p.slice(0,18),...p.slice(26)]
    : o.code === '027' ? [p[0],[-212.15,77.856],...p.slice(8)] : o.averyWalls ?? p
  // The tiled north slope meets the flat roof behind the glazing.
  const roofEdge = o.code==='074' ? galleryOutline(p)
    : o.code==='040' ? dabneyRoof(b,p,y+h,wall)
    : o.code === '003' ? gymOutline(p)
    : o.code==='059' || o.code==='057' ? galleryEdge(p,o.code)
    : o.code==='037' ? lindeDeck(p)
    : o.code==='093' ? mooreOutline(p)
    : o.code==='024' ? lindeRoof(p)
    : o.code==='072' ? noyesRoof(p)
    : o.code==='094' ? [[195.09,-231.06],[181.7,-231.04],[181.72,-215.27],[195.11,-215.36]]
    : o.code==='036' ? [...p.slice(0,5),[5.73,185.26],...p.slice(11)]
    : o.code==='096' ? broadRoofEdge(outline)
    : o.code === '052'
    ? [...outline.slice(0,16),[185.99,-4.55],[166,-4.55],[166,.75],...outline.slice(24)]
    : o.code === '016'
      ? [[105.88,-244.74],[105.88,-242.07],[108.7,-242.07],[108.7,-216.82],
         [160.04,-216.82],[160.04,-218.93],[156.53,-218.93],[156.53,-237.03],
         [160.04,-237.03],[160.04,-243.05],[137.21,-243.05],[137.21,-244.74]]
      : outline
  // Openings in the roof sheet alone. Only the mapped courts have walls below.
  const cutouts = o.code === '074' ? roofCuts(holes) : holes
  const rings = [outline, ...holes],
    points = [roofEdge, ...cutouts].flat()
  const wilsonEdges = wilsonFront(b,o,ground)
  const hip = terra && !o.lab && !o.shop && o.code !== '094' && !houseRoofs(b,o) ? hipPlanes(roofEdge) : null
  if (o.code === '025') {
    armsRoof(b,o)
    armsReturn(b,o)
  } else if (o.code === '079') powellRoof(b,o)
  else if(o.lab) flightRoofs(b,o)
  else if(o.shop) shopRoofs(b,o)
  else for (let tri of T.ShapeUtils.triangulateShape(
    ...[roofEdge, cutouts].map((s, i) =>
      i
        ? s.map((v) => v.map((a) => new T.Vector2(...a)))
        : s.map((a) => new T.Vector2(...a)),
    ),
  )) {
    if(hip) pitchTriangle(b,tri.map(i=>points[i]),hip,y+h,roof)
    else if(hasNorthEnd(o.code)) stepRoof(b,o,tri.map(i=>points[i]),roof)
    else for (let i of tri) {
      let [x, z] = points[i]
      // Braun's north roof falls about 70 cm toward the service lane.
      const fall = o.code === '003' ? Math.max(0, 422.36 - z) * .0251 : 0
      b.vertex(x, y + h - fall, z, roof)
    }
    if(o.groundPlan)for(const i of [...tri].reverse()){
      const [x,z]=points[i]
      b.vertex(x,y,z,'#e6decd')
    }
  }
  if (o.code === '074') roofWells(b, y + h, roof)
  // Page and Lloyd step down to a flat roof at their north ends.
  if (hasNorthEnd(o.code)) northFeatures(b, o, wall, trim)
  if (o.northRoof?.bank) satelliteFans(b, o.northRoof.bank)
  // Broad draws all of its own faces. Keep the tint samples its generic windows
  // took in the sequence for the rest of campus.
  if (o.code === '096') for (let j = 0; j < 115; j++) rnd()
  for (let ring of rings)
    ring.forEach(([x, z], i) => {
      // The west wing already closes the upper wall at this seam.
      if (o.code === '049' && ring === p && i === 0) return
      if (o.code === '040' && ring === p && i === 5) return // East gable.
      if (o.code === '003' && ring === p && i >= 5 && i < 11) {
        // The service roof replaces six two-storey bays. Keep their
        // tint samples in the sequence for the rest of campus.
        if (i === 5) for (let j = 0; j < 12; j++) rnd()
        return
      }
      if (o.code==='037' && ring===p && i>=8 && i<=27) {
        if (i===8) lindeWest(b,o)
        return
      }
      if (ring === p && linkFace(o,i)) return
      if (o.code === '030' && ring === p && i >= 14 && i <= 16) return
      if (o.code === '052' && ring === p && i >= 14 && i <= 24) return
      if (o.code === '016') return
      // Arms has a low projection at the foot of its east wall.
      const east = o.code==='025' && ring===p
      if (east && i>=6 && i<=9) return
      const [X, Z] = east && i===5 ? p[10] : ring[(i + 1) % ring.length],
        len = Math.hypot(X - x, Z - z)
      if (!len) return
      // Where the low wing joins, the house wall is blank and untrimmed.
      const joined = o.fitzhugh && ring === p && o.fitzhugh.edges[i] === null
      if(hip) gableReturn(b,[x,z],[X,Z],hip,y+h,wall,joined ? undefined : trim)
      const a = (X - x) / len,
        c = (Z - z) / len,
        ang = Math.atan2(-c, a)
      // Outer rings run clockwise in the projected x,z plane.
      const pos = (u, v, s) => [x + u * a - c * s, y + v, z + u * c + a * s]
      function plane(u, v, w, H, s, color, m = 0.83, room) {
        b.quad(
          pos(u, v, s),
          pos(u + w, v, s),
          pos(u + w, v + H, s),
          pos(u, v + H, s),
          color,
          m,
          room,
        )
      }
      function box(u, v, w, H, s, D, color) {
        b.box(...pos(u, v, s), w, H, D, color, ang)
      }
      if (o.code==='033E' && ring===p && i===11)
        return bridgeTower(o,plane,(u,v,w,H,s,D,color,slope,tilt) =>
          b.box(...pos(u,v,s),w,H,D,color,ang,slope,tilt), draw=>b.fine(draw))
      if (o.code==='096R') return receivingWall(i,len,o.h,plane,box)
      if (ring===p && northHolliston(b,o,i,len,plane,box,pos,ground)) return
      if (ring===p && hollistonFace(b,o,i,len,plane,box,pos,ground)) return
      if (o.code==="095" && ring===p) return watsonFace(len,h,plane,box)
      if (ring===outline && chemistryFace(b,o,i,len,plane,box,pos,ground)) return
      if (ring===outline && oliveLabFace(o,i,len,plane,box,hang)) return
      function hang(u,v,w,H,s,color) {
        // Preserve a continuous silhouette of the Gates lamp at a distance.
        // Its short metal bands and caps use the normal detail cutoff.
        if (H > 1) b.shape(pendant,...pos(u,v,s),w/2,H,w/2,color)
        else b.cyl(...pos(u,v,s),w/2,H,color)
      }
      if (ring===outline && streetFace(b,o,i,len,plane,box,pos,ground)) return
      if (o.code === '075' && ring === p) return braun(o,i,len,plane,box,pos,ground)
      if (o.code === '029' && ring === p && [0,1,2,8,9,10,11].includes(i))
        return churchFront(b,o,i,len,plane,box,pos)
      if (o.code === '072' && ring === p) return noyes(b,o,i,len,plane,box,pos,ground)
      if (o.code === '020' && ring === p && i>=24) return schlingerWest(o,i,len,plane,box,pos,ground)
      if (o.code === '020' && ring === p && i === 0)
        return schlingerSouth(h,len,plane,box)
      if (o.code === '020' && ring === p) return schlingerSides(b,o,i,len,plane,box,pos,ground)
      // The north wall continues above LIGO. Keep the exposed ground floor.
      if (o.code === '085' && ring === p && i === 17) {
        const cut=(x-joint)/(x-X)*len
        serviceWall({...o,h:centerDeck-o.base},i,cut,plane,box)
        serviceWall(o,i,len-cut,(u,...args)=>plane(cut+u,...args),(u,...args)=>box(cut+u,...args))
        return facadeBay(b,{...o,h:h/3},len,plane,box,pos,rnd,ground)
      }
      if (o.code === '069' || (o.code === '085' && ring === p && i < 5))
        return serviceWall(o, i, len, plane, box)
      if (ring === p && southFront(b, o, x, z, X, Z, ground)) return
      if (ring === outline && cornerFront(b,o,o.code==='027' && i>=2 ? i+6 : i,len,h,plane,box)) return
      if (labFront(b,o,len,plane,box,pos)) return
      if (o.code === '024' && i === 0) return lindeFront(b,o)
      if (ring===outline && labSides(o,i,len,plane,box,pos,ground)) return
      if (o.code === '074' && ring===p && (i===1||i===3))
        return instituteEnd(b,o,i===1,len,plane,box,pos,ground)
      if (o.code === '074' && Math.abs(Z-z)>69) return lawnFront(b,o,len,plane,box,pos)
      if (o.code === '074' && ring !== p)
        return courtFace(b,o,i,len,plane,box,pos,ground)
      if (o.code==='093' && ring===p && mooreWall(o,i,len,plane,box))return
      if (ring === p && historicFront(b,o,x,z,X,Z,ground)) return
      const skirt=o.groundPlan?0:4
      if(o.code==='027' && ring===outline && i===0){
        plane(0,4.22,len,h-4.22,0,wall)
        plane(0,-4,len-3.55,8.22,0,wall)
        return facadeBay(b,o,len,plane,box,pos,rnd,ground)
      }
      if(ring===outline && o.code==='027' && i===2){
        // Keep the east entrance and upper windows above the open gallery end.
        plane(0,4.22,len,h-4.22,0,wall)
        plane(3.55,-4,len-3.55,8.22,0,wall)
        return facadeBay(b,o,len,plane,box,pos,rnd,ground)
      }
      // Stop at the back of the solid pier built by browneExterior.
      if (o.code === '052' && ring === p && i === 13) {
        plane(0, -skirt, z + 4.4, h + skirt, 0, wall, 0.52)
        return
      }
      // Browne shares the north edges of the Page patio and basketball court.
      const houseCourt = o.code === '052' && ring === p && i <= 4
      const spans = hasNorthEnd(o.code) && wallSpans(o, [x,z], [X,Z], len)
      if (spans) stepWalls(b, o, spans, skirt, plane, wall)
      else plane(0, -skirt, len, h + skirt, 0, houseCourt ? profiles['053'].wall : wall, 0.52)
      if (joined) return
      if (o.wilson) return northWilsonWall(b, o, i, len, box)
      if (ring===p && wilsonEdges?.includes(i)) return
      if (o.code === '001' && ring === p && i === 9)
        return alumniWall(b,len,plane,box,pos)
      if (o.code === '001' && x < -114 && X < -114 && len > 30)
        return brownFront(len, plane, box)
      if (o.code === '003' && x > -181 && X < -189 && Z < 400) return
      if (len < 1.1) return
      if (o.code === '049' && roadFacade(o,len,box,pos,ground,plane,b)) return
      if (o.code === '052' && i >= 25) return
      if (o.northRoof?.bank) {
        // Keep the low lip on the equipment deck inside its footprint.
        box(len/2, h-.08, len-.02, .28, -.13, .25, trim)
      } else if (o.membrane) {
        // Inset the rim into the same footprint as the flight surface.
        box(len / 2, h - .035, len - .012, .25, -.125, .24, '#cec7b6')
      } else if (core && !o.shop && !hip && !(o.code === '099' && (i === 12 || i === 13))) {
        if (spans) stepEaves(o, spans, len, box, trim)
        else box(len / 2, h - 0.1, len + 0.14, 0.42, 0, 0.54, trim)
        if (!terra && o.code !== '001') parapet(b, x, z, X, Z, y + h)
      }
      // Browne's stepped north elevation is solid stucco below the tile.
      if (o.code === '052' && ring === p && i >= 8 && i <= 12) return
      const edge = ring === o.averyWalls ? averyWallEdge(i,rnd) : i
      if (facadeBay(b, o, len, plane, box, pos, rnd, ground, edge, houseCourt) || len < 3) return
      // Keep all named campus and satellite buildings on their existing plans.
      if (!core && !o.code && !name && fh >= 2.6)
        return pasadenaBays(plane, len, floors, fh, l, t, i)
      // Surrounding Pasadena blocks use simpler geometry at street scale.
      const n = Math.max(1, Math.floor(len / 3.75)),
        w = len / n
      for (let j = 0; j < floors; j++)
        for (let i = 0; i < n; i++) {
          plane(
            w * (i + 0.2),
            j * fh + fh * 0.24,
            w * 0.58,
            fh * 0.52,
            0.08,
            '#415c6b',
          )
          plane(i * w + 0.14, j * fh + 0.3, w - 0.25, 0.16, 0.1, trim)
        }
    })
  if (core && !terra && !o.membrane && !o.wilson && !o.shop && !o.lab && !['025','040','069','085','066B','082','094','034','096R','273','274','276'].includes(o.code)) equipment(b, o)
}
async function landscape(scene, data, ground, g, grid, steps, poolsMap, compact, fields, pause, prepare) {
  const buildingAt = buildingIndex(data.buildings)
  const canvas = document.createElement('canvas')
  // Scale the backing store before allocating the planting mask and readbacks.
  const scale = compact ? 0.5 : 1
  canvas.width = canvas.height = 4096 * scale
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.scale(2.048 * scale, 2.048 * scale)
  ctx.translate(1000, 1000)
  ctx.fillStyle = '#aec476'
  ctx.fillRect(-1000, -1000, 2000, 2000)
  function disk(x, z, r, c) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x, z, r, 0, tau)
    ctx.fill()
  }
  function line(p, c, w) {
    ctx.beginPath()
    p.forEach(([x, z]) => ctx.lineTo(x, z))
    ctx.strokeStyle = ctx.fillStyle = c
    if (w) {
      ctx.lineWidth = w
      ctx.stroke()
    } else ctx.fill()
  }
  for (let i = 0; i < 50000; i++)
    disk(rnd() * 1600 - 800, rnd() * 1500 - 800, rnd() * 4, '#507e4220')
  await pause()
  for (let [p, k] of data.areas)
    line(p, k === 'water' ? '#42acbf' : k === 'grass' ? '#91bb60' : '#929490')
  ctx.lineCap = ctx.lineJoin = 'round'
  for (const [p,w,k] of data.paths) if (!isStreet(k)) line(p, '#e1d1bb', w+1)
  // Low-detail surrounding blocks fade into the regional terrain.
  for (let x = -1000; x < 1000; x += 26)
    for (let z = -1000; z < 1000; z += 25) {
      if (Math.abs(x) < 478 && Math.abs(z) < 561) continue
      ctx.fillStyle = pick(['#4e6748', '#657456', '#647054', '#727f5b'])
      ctx.fillRect(x, z, 26.3, 25.2)
      const w = 9 + rnd() * 8,
        d = 9 + rnd() * 8
      ctx.fillStyle = '#3e4942'
      ctx.fillRect(x + 7, z + 2, w + 1, d + 1)
      ctx.fillStyle = pick([
        '#a1a19a',
        '#c0aa93',
        '#aa8466',
        '#918b85',
        '#cac5ab',
      ])
      ctx.fillRect(x + 5, z + 4, w, d)
      for (let j = 0; j < 4; j++)
        disk(x + 22 * rnd(), z + 25 * rnd(), rnd() * 5 + 2, '#3e513ec5')
    }
  lakePaving(ctx, line, disk)
  // Continue streets through the distant blocks. Leave the verge green.
  for (const [p,w,k] of data.paths) if (isStreet(k)) line(p, '#777e85', w)
  await pause()
  surfaces(ctx, data)
  steps.pave(ctx)
  // Paint the paths into the grass distance field, retaining the raw
  // surfaces for the deterministic campus planting passes below.
  const housing = data.buildings.filter(o=>o.catalina)
  await pause()
  const boundary = ctx.getImageData(1280*scale,1312*scale,Math.ceil(167*scale),624*scale)
  // This small patch covers the Fairchild bike racks in the same
  // 4096-pixel grid. Sample the original planting polygon until the
  // beds are placed so the seed stays in sync everywhere else.
  // The two small gate/door patches are also repainted below. Keep
  // unmodified samples for deterministic plant placement on other blocks.
  const patches = [
    [1556, 1332, 24, 12], // Wilson return under the Chen inscription
    [1612, 2822, 42, 26], // Diagonal seating and cobble beds at North Field
    [2566, 2036, 24, 16], // Diagonal drive through Venerable bed 1144
    [2318, 1982, 32, 32], // Jorgensen landing, diagonal bed and lower turn
    [2098, 2100, 16, 48],
    [2184, 2259, 14, 16],
    [2164, 1478, 20, 27],
    [1766, 2336, 56, 34], // Bridge tree beds and table
    [1866, 2052, 54, 62], // Gates Annex garden
    [2120, 1402, 52, 60], // Bechtel west court
    [2131, 1380, 130, 36], // Keep green seed pixels beneath the north mulch
    [1910, 2250, 80, 14], // Caltech Hall south pond walk
    [1952, 2322, 54, 72], // Bridge lawn and square tile walk
    [2378, 2168, 40, 28], // Page island, steps and bollard
    [1710, 1556, 34, 12], // Lawn in front of Broad Café
    [1784, 2210, 24, 18], // Merkin tree apron
    [1808, 2210, 32, 58], // East Merkin return, clear of the old brick crossing
    [1778, 2228, 30, 40],
    [1720, 2270, 36, 36], // Preserve planting samples at Linde Laboratory's north court
    [2274, 2182, 66, 44], // Both lawns on the diagonal near the store
    [2348, 2222, 102, 42], // Olive Walk verges, including the west Fleming lawn
  ].map(([x, y, w, h]) => [
    ctx.getImageData(x * scale, y * scale, w * scale, h * scale), x * scale, y * scale,
  ])
  courtyardPaths(housing,line)
  libraryPaving(ctx)
  entrySurfaces(ctx,false,data)
  const planting = fields.planting(ctx)
  for (const [image, x, y] of patches) ctx.putImageData(image, x, y)
  ctx.putImageData(boundary,1280*scale,1312*scale)
  await pause('Planting the gardens…')
  for (let i = 0; i < 42000; i++)
    disk(rnd() * 620 - 295, rnd() * 950 - 370, rnd() * 0.74, '#4f422610')
  // Building shadows come from the lighting pass. Footprint strokes
  // leave dark lines through recessed doors and open colonnades.
  const paved = plantingMask(data)
  const trees = []
  const crowded = canopySpacing(trees)
  function plant(x, z, k, size, designed = false) {
    if(x>-270 && x<-258 && z>68.6 && z<83.8)return
    if(x>-96 && x<-85 && z>-349 && z<-339)return
    if(x>-79 && x<-76 && z>-245 && z<-223)x=-74
    if(x>62&&x<76&&z> -9&&z<1)return
    // Move the shade tree across the path to the west planting bed.
    if (Math.hypot(x + 155.5, z + 25.5) < 6.5) {
      x = -165.5
      z = -27.8
    }
    if (x>17 && x<95 && z>-250 && z<-243) return
    if (x > 42 && x < 70 && z > -243.7 && z < -227.3) return
    if (x > 36.5 && x < 75.5 && z > -214 && z < -204) return
    if (x>-238 && x<-217 && z>-347 && z<-337) return
    if (x>-185 && x<-119 && z>-354 && z<-308) return
    if (x>-235 && x<-217 && z>-245 && z<-230) return
    if (x>-239 && x<-216 && z>-119 && z<-90) return
    if (x>-213 && x<-176 && z>-279 && z<-266) return
    if (palmCourt(x,z) || inFountain(x, z, .65)) return
    if (x>-165 && x<-129 && z>-247 && z<-222) return
    if (x>114 && x<128 && z> -34 && z< -22) return
    if (westLawn(x, z)) return
    if (x > -108 && x < 26 && (Math.abs(z - 58) < 3 || Math.abs(z - 125) < 3)) return
    if (southLawn(x, z) || (x > 150 && x < 160 && z > 107 && z < 183)) return
    if (x>135 && x<204 && z>-300 && z<-272) return
    if (courtPlanting(x,z) || (x > -105 && x < -59 && Math.abs(z+166.3)<10)) return
    // Keep trunks away from the start of each view and its sightline.
    if (
      !designed &&
      data.visits.some(({ walk: [a, c], x: X, z: Z }) => {
        if (Math.abs(x - a) > 13 || Math.abs(z - c) > 13) return false
        const u = X - a,
          v = Z - c,
          len = Math.hypot(u, v) || 1
        const d = Math.min(
          0.74,
          10 / len,
          Math.max(0, ((x - a) * u + (z - c) * v) / (len * len)),
        )
        return (x - a - u * d) ** 2 + (z - c - v * d) ** 2 < 1.48
      })
    )
      return
    if (
      !designed &&
      ((x > 30 && x < 101 && z > -323 && z < -258) ||
        (x > 112 && x < 152 && z > -47 && z < -12) ||
        (x > -217 && x < -159 && z > -135 && z < -70))
    )
      return
    if (
      onCourt(x, z, Math.max(1.2, size * 0.27)) ||
      paved(x, z, Math.max(0.55, Math.min(1.45, size * 0.088))) ||
      (x > -175 && x < -114 && z > 412 && z < 451) ||
      (x > 53 && x < 80 && z > 18 && z < 60) ||
      (x > 8 && x < 23 && z > 107 && z < 128) ||
      (x > 218 && x < 250 && z > -102 && z < -85) ||
      (x > 302 && x < 331 && z > 113 && z < 151 && k !== 1)
    )
      return
    if (size > 5 && crowded(x, z)) return
    const phase = Math.abs(Math.sin(x * 9.7 + z * 7.6))
    if (k === 0 && size > 6 && phase < 0.145) k = 4
    const gate = gateTree(x,z,k)
    if(gate) [x,z,k,size] = gate
    if (courtOak(x,z)) [x,z] = [oak.x,oak.z]
    // Reuse the existing two Wilson instances and their seeded variants.
    if(x>-223 && x< -221 && z>17 && z<18.5)[x,z,k,size]=churchTrees[0]
    // In the walk-through the trunk clears the rack on the garden
    // side of the wall. B23 puts the high crown over the walk.
    if (x > 25 && x < 29.82 && z > 26.52 && z < 30) {
      x = 23.94
      z = 28.8
      size = 22.85
      trees.push([x, z, k, size, -.185, .034])
    } else trees.push([x, z, k, size])
    if (broadTree(x,z) || storeOpening(x,z) || displacedTree(x,z) || onBarn(x,z) || onFieldStair(x,z)) return
    const shade = ctx.createRadialGradient(x, z, 0, x, z, size * 0.68)
    shade.addColorStop(0, '#1e2015a5')
    shade.addColorStop(0.15, '#1e20154a')
    shade.addColorStop(0.55, '#1e201523')
    shade.addColorStop(1, '#18201100')
    disk(x, z, size * 0.68, shade)
  }
  for (const [x, z, size] of [
    [40, -311, 8],
    [67, -310, 8],
    [75, -305, 6],
    [92, -309, 9],
    [116, -25, 7],
    [145, -26, 8],
    [-215, -123, 8],
    [-163, -121, 7],
  ])
    plant(x, z, 0, size, true)
  // Frame the Moore Walk approach from the planting beds, clear of the ramp.
  for (const [i, [x,z,h]] of gateTrees.entries())
    trees.push(i ? [x, z, 0, h, 0, 0, 'olive', i === 1 ? .93 : .81] : [x, z, 0, h])
  // Street trees along Catalina and shade inside its three graduate courts.
  for (let z = -337; z < -80; z += 12) {
    // Retain the gap on Catalina Ave at 370. It used to depend on the
    // directory pointing to the back of the building.
    if(z===-181)continue
    const x = z < -295 ? -365 : z < -160 ? -364 : -363
    plant(x, z, 0, 9.8 + 1.6 * Math.cos(z))
  }
  function courtTrees(tall,spread) {
    for (const [x,z,h] of tall) {
      trees.push([x,z,0,h,0,0,'redwood',spread])
      const size=h*.207
      const shade=ctx.createRadialGradient(x,z,.19,x,z,size)
      shade.addColorStop(0,'#20191090')
      shade.addColorStop(.19,'#251e1754')
      shade.addColorStop(1,'#28201400')
      disk(x,z,size,shade)
    }
  }
  courtTrees(redwoods)
  for (const [x, z] of [
    [-363, -107],
    [-48, -290],
    [-33, -274],
    [-16, -278],
    [-55, -222],
    [-9, -209],
    [-37, -209],
  ])
    plant(x, z, 0, 9 + Math.sin(z) * 2.7)
  // Trees on the planted islands in the lots north of Beckman.
  for (const [x, z, h] of [
    [-150, 405, 8],
    [-143, 405, 7],
    [-135, 405, 8],
    [-40.45, -230, 8],
    [-3.9, -233, 8],
    [-2, -251, 9],
    [-15, -325, 8],
    [-33, -298, 9],
    [-112, -290, 9],
    [-77, -291, 9],
    [-28, -308, 9],
  ])
    plant(x, z, 0, h)
  courtTrees([southTrees[0]])
  for (let [x, z, palm] of data.trees)
    if (!(x > -118 && x < -58 && z > 199 && z < 222))
      plant(x, z, palm ? 1 : 0, 7 + rnd() * 8)
  await pause()
  seed = scatterTrees((x, z, kind, height) => {
    if (!buildingAt(x, z)) plant(x, z, kind, height)
  })
  courtTrees(courtEdge)
  plant(-362, -154, 0, 7 + Math.sin(-362) * 2)
  courtTrees([southTrees[1]])
  for (const [x, z] of [
    [-309, -310],
    [-311, -273],
    [-366, -275],
    [-365, -302],
    [-365, -206],
    [-364, -91],
    [-366, -119],
    [-308, -174],
    [-280, -158],
    [-287, -154],
    [-286, -143],
    [184, -387],
    [197, -383],
    [173, -377],
    [145, 29],
    [137, 43],
    [151, 49],
    [354, 41],
    [343, 45],
    [305, 45],
    [337, 53],
    [301, 60],
    [343, 66],
    [240, -110],
    [244, -78],
  ])
    plant(x, z, 0, 7 + Math.sin(x) * 2)
  for (let [x, z, h] of [
    [311.25, 117, 13],
    [328.88, 115, 10],
    [299, 111, 12],
    [317, 43, 11],
    [352, 43, 13],
    [360, 13, 10],
    [301, -6, 13],
    [339, -6, 16],
  ])
    plant(x, z, 1, h)
  for (let x = 122; x < 298; x += 10)
    for (let z of [87, 99]) plant(x, z, 3, 7.6 + rnd() * 2.7)
  for (let z = -130; z <= -28; z += 11)
    for (let x of [-37, -7]) plant(x, z, 0, 11 + rnd() * 4)
  // Keep the spacing and transform slot. The second allée would otherwise
  // replace the missing palm on the lawn. No ground shadow at this site.
  mallPalms(plant, rnd, (...site) => trees.push(site))
  for (let [x, z] of [
    [-6, 80],
    [26, 96],
    [18, 112],
    [-48, 114],
    [-90, 113],
    [-112, 81],
    [39, 84],
    [-26, 66],
  ])
    plant(x, z, 2, 9)
  for (let x = 42; x < 144; x += 14)
    for (let z of [83, 102]) {
      const height=13+rnd()*6
      if(z!==102 || (x!==84 && x!==98)) plant(x,z,1,height)
    }
  for (let x = -103; x < 22; x += 7)
    for (let z of [118, 64]) plant(x, z, 0, 4 + rnd() * 5)
  // Shade the perimeter of the athletic district and the pool deck.
  for (let x = -222; x < 30; x += 7)
    plant(x, 570 + Math.sin(x) * 3, 0, 9 + Math.abs(Math.cos(x)) * 7)

  for (let z = -125; z < -32; z += 3.5)
    for (let x of [-39, -6]) plant(x, z, 0, .49)
  for (let x of [108, 119, 125, 143, 150, 154])
    plant(x, -211, 0, 2.6 + Math.abs(S(x)) * 2.4)
  for (let x = -209; x < -140; x += 3)
    if (x < -177 || x > -148) plant(x, -272, 0, 2.1 + Math.abs(S(x)) * 1.6)
  for (let z of [81, 104])
    for (let x = -99; x < -9; x += 2.8)
      if (Math.abs(x + 32) > 5 && (x < -51 || (z === 81 && x < -39)))
        plant(x, z, 3, 1.45 + 0.42 * Math.cos(x))
  // Long allées either side of Beckman Mall and across Olive Walk.
  for (const side of [-1, 1]) {
    for (let z = -140; z <= 55; z += 12) {
      const x = -22 + side * 15.6 + S(z) * 1.4
      if (!buildingAt(x, z) && z > -28) plant(x, z, 0, 10 + S(z) * 2)
    }
    for (let x = -93; x < 23; x += 13)
      plant(x, 92 + side * 16, 3, 9 + C(x) * 2.1)
  }
  // Uneven back rows of the garden, mature canopy along building margins.
  for (const [x, z, h] of [
    [-62, 79, 13],
    [-13, 109, 10],
    [-32, 115, 8],
    [5, 81, 13],
    [13, 83, 10],
    [23, 100, 13],
    [30, 105, 14],
    [32, 84, 10],
    [51, -299, 8],
    [49, -293, 7],
    [81, -306, 8],
    [43, -308, 8],
    [101, -144, 12],
    [124, -24, 7],
    [-205, -126, 10],
    [-151, -127, 12],
  ])
    plant(x, z, 0, h)
  trees.push([248,51,3,8.4])
  // Shade the Alumni Garden without obstructing either gate.
  for(const [x,z,h] of [[1,7,9],[14,8,8],[21,9,10],[6,-3,8],[18,-3,9],[22,42,9]])
    trees.push([x,z,3,h])
  trees.push([-154,-229,0,13.5])
  trees.push([120.6,-28.8,3,11.2])
  trees.push(...browneTrees)
  disk(150.4, 7.8, 3.6, '#27342135')
  // Shade trees beside the two long walks, outside the clear lawn.
  for (const side of [-1, 1]) {
    const row = [-124.16,-115.72,-109.11,-104.41,-99.43,-89.12,-78.72,-73.1,-66.02,-60.94,-53.38,-47.96,-43.22,-37.49]
    for (const [i, z] of row.entries()) {
      const x = (side > 0 ? -4.915 : -40.65) + .31 * Math.sin(i * 7.8 + side)
      // The last olive sits on soil a metre above the walk. Its crown
      // reaches about 8.8 m above datum beneath the Ramo overhang.
      const h = side > 0 && z === -37.49 ? 6.77
        : (side > 0 ? 8.514 : 7.75) + .583 * Math.sin(i * 7.8 + side)
      trees.push([x, z, 3, h, 0, 0, true])
      disk(x, z, 2.6, '#27342135')
    }
  }
  trees.push(...poolTrees)
  for (const [x,z] of poolTrees) disk(x,z,3.62,'#251e192b')
  trees.push(...cloisterTrees, ...oliveRow)
  for(const [x,z,,h] of oliveRow) {
    const r=h*.468, ao=ctx.createRadialGradient(x,z,.26,x,z,r)
    ao.addColorStop(0,'#3124179c')
    ao.addColorStop(.43,'#301d1339')
    ao.addColorStop(1,'#32241600')
    disk(x,z,r,ao)
  }
  for (const [x,z,h] of [[-180,-320,7.8],[-175,-342,8.4],[-151,-344,8],[-139,-314,6.6],[-168,-312,6.3],[-155,-312,7.1]])
    trees.push([x,z,3,h])
  for (const [x,z] of watsonTrees) trees.push([x,z,3,8.7])
  trees.push(...approachTrees)
  for (const [x,z,,h] of approachTrees) {
    const halo=ctx.createRadialGradient(x,z,.09,x,z,h*.37)
    halo.addColorStop(0,'#261808aa')
    halo.addColorStop(.4,'#23160344')
    halo.addColorStop(1,'#23160300')
    disk(x,z,h*.37,halo)
  }
  for(const [x,z,type,height] of streetTrees) {
    trees.push([x,z,type,height])
    disk(x,z,1.85,'#27342145')
  }
  for(const well of treeWells) {
    const [x,z] = well
    // Lower crown and northward lean of the braced tree in bed 504.
    if(well===bracedWell)trees.push([x,z,3,8.83,0,-.14])
    else if(well===northWell)trees.push([x,z,3,8.01,0,-.123])
    else trees.push([x,z,3,11.35+1.55*Math.sin(x)])
    disk(x,z,2,'#27342145')
  }
  // This corner is paved in the eastward return and has no high returns.
  // Keep the old slot at zero scale to preserve subsequent seeded trees.
  trees.push([-110,84,3,0])
  // Keep the mapped side paths and driveway crossings clear.
  for (const x of [151.86, 157.84])
    for (const z of [110, 116, 124, 130, 136, 142, 151, 162, 169, 176]) {
      if (paved(x, z, .45)) continue
      trees.push([x, z, 5, 4.3 + .35 * Math.sin(x + z)])
      disk(x, z, 1.55, '#20321a37')
    }
  // Keep the random slot for the young tree on the south of the Wilson island.
  trees.push([-227,-87,0,3.79])
  for(const [x,z,h] of [[-132,-330,4.9],[-145,-316,5.6],[-156,-315,4.5],[-173,-323,5.2],[-171,-335,5.4],[-137,-344,5],[-20,30,4],[-20,44,4.4]])
    trees.push([x,z,3,h])
  for(const x of [47.8,63.96])for(const z of [-241.68,-233.12])
    trees.push([x,z,3,5.05])
  for(const [x,z,h] of [[-154,-43,9],[-141,-43,8],[-134,-52,10],[-131,-46,8],[-131,-35,9],[-117,-24,9],[-97,-29,9]])
    if(!paved(x,z,.4))trees.push([x,z,3,h])
  for(const [x,z,h] of [[-222,-55,10],[-225,-46,7],[-220,-33,10],[-223,-28,6],[-177,-57,6],[-177,-27,5]])
    if(!paved(x,z,.45))trees.push([x,z,3,h])
  trees.push(...hollistonTrees)
  // Broad crowns from the LA B23 survey and the Facilities frontage photos.
  // Fixed spreads keep the rest of the campus on the same random sequence.
  for(const [x,z,h,w,lean] of [
    [159.38,-26.23,7.77,1.22,.089],[163.46,-25.77,5.34,1.39,-.103],
    [175.6,-25.75,5.72,1.225,-.09],[185.82,-23.38,7.58,1.196,.119],
    [244.24,-235.34,19.98,.827,-.118],[243.28,-203.32,7.75,1.21,.059],
    [244.16,-187.11,12.96,.967,-.084],[243.65,-177.62,10.66,1.172,-.021],
    [244.24,-166.98,9.44,1.159,.12],[242.22,-155.55,17.81,.996,-.072],
  ]){
    if(!paved(x,z,.39) && !trees.some(([X,Z])=>Math.hypot(x-X,z-Z)<2.34)){
      trees.push([x,z,0,h,lean,-.031,false,w])
      const shadow=ctx.createRadialGradient(x,z,.11,x,z,h*.38)
      shadow.addColorStop(0,'#3421189e')
      shadow.addColorStop(.28,'#30251b42')
      shadow.addColorStop(1,'#24190000')
      disk(x,z,h*.38,shadow)
    }
  }
  trees.push([-115,-215,0,12],[-96,-222,0,8],[-72,-230,0,10],[-76,-218,1,16],[-109,-253,3,5])
  trees.push([-115,-324,0,10],[-114.6,-335.8,0,11],[-118,-327.4,3,5],
    [-101,-315.6,3,8],[-84.2,-315.5,0,10],[-96,-348,1,14])
  roadsideTrees(trees)
  trees.push(...campusTrees,...spaldingTrees,...labTrees,...ardenTrees)
  trees.push(...gymTrees)
  // Trees set in the terrace pavement, visible along the window wall
  // in the 2024 guide and the northbound walk through Hameetman.
  for(const tree of patioTrees){
    const [x,z]=tree
    trees.push(tree)
    disk(x,z,1.22,'#45362765')
  }
  oliveMulch(ctx)
  carriageShade(ctx)
  porchShade(ctx)
  for (const [x,z,type,h,spread] of [...pondGrove,...eastGrove]) {
    trees.push([x,z,type,h,0,0,type===3,spread])
    const ao = ctx.createRadialGradient(x,z,.27,x,z,h*.43)
    ao.addColorStop(0,'#2b2119ab')
    ao.addColorStop(.36,'#312c2140')
    ao.addColorStop(1,'#312c2100')
    disk(x,z,h*.43,ao)
  }
  // Reuse the furniture layout for contact shade in the paving texture.
  // The directional shadow pass still follows the sun.
  function patioShade(x, z, radius, center, edge) {
    const ao = ctx.createRadialGradient(x, z, radius * .15, x, z, radius)
    ao.addColorStop(0, center)
    ao.addColorStop(.57, edge)
    ao.addColorStop(1, '#38271900')
    disk(x, z, radius, ao)
  }
  terrace({
    table: (x, z) => patioShade(x, z, 1.58, '#38271978', '#38271941'),
    chair: (x, z) => patioShade(x, z, .44, '#3525197a', '#35251938'),
    shade: (x, z) => patioShade(x, z, 2.35, '#31241f39', '#31241f31'),
  })
  merkinShade(patioShade)
  courtTrees(groveInfill,.85)
  // Smaller crowns beneath B23's taller conifers. A fixed width keeps
  // their transforms independent of the older campus tree sequence.
  for(const [x,z,h] of [[-336.82,-320.05,9.15],[-334.46,-186.48,8.78],
       [-344.06,-213.66,8.4],[-333.94,-290.41,9.02]])
     trees.push([x,z,3,h,0,0,true,1.116])
  trees.push([-331.39,-144.13,0,7.72,-.208,-.003,false,.789])
  // USGS returns and the 2024 aerial show broad crowns on Wilson.
  // Keep trunks in the mapped beds, out of the curb walk and gym door.
  for (const [x, z, h, spread] of [
    [-235.38, 340.12, 13.78, 1.014],
    [-235.67, 348.12, 10.61, 0.98],
    [-235.13, 403.54, 7.83, 1.018],
    [-235.88, 420.53, 12.93, 1.076],
    [-235.68, 430.08, 14.38, 0.998],
  ]) {
    if (!paved(x, z, 0.48) && !trees.some(([u, v]) => Math.hypot(x - u, z - v) < 3.2))
      trees.push([x, z, 0, h, -0.039, 0.024, false, spread])
  }
  await pause()
  await assemble(gardenBeds(scene, data, ground, ctx, paved, scale), pause)
  diamondGravel(ctx,false)
  // At the Wilson crossing the two broad crowns shade the median.
  // LA-B23 has low branching returns by z=72 and z=104. Widths are
  // estimates, especially where the north crown joins the next tree.
  for (const [x,z,h,lean,pitch,width] of [
    [-242.57,71.92,21.46,.08,.055,.88],[-241.32,104.15,12.93,-.054,-.128,1.53],
  ]) {
    trees.push([x,z,0,h,lean,pitch,'olive',width])
    patioShade(x,z,8.58,'#34291393','#31261a39')
  }
  // Taller, narrow trees behind the walk.
  for(const [x,z,k,h,spread] of [
    [-264,85.1,0,12.58,.79],[-262.7,96.86,0,8.35,.75],[-263.1,143.7,0,11.5,.63],
    [-264.56,157.4,2,8.9,.81],[-266.85,132.77,2,7.6,.74]]){
    if (!trees.some(([u,v])=>Math.hypot(x-u,z-v)<2.75))trees.push([x,z,k,h,0,0,false,spread])
  }
  // November 2026. Two palms against the apartment windows and a narrow
  // cypress screen between 297 and 307, behind the Wilson parkway palms.
  for (const [x,z,k,h,spread] of [
    [-258,-339,1,14.9,.88],[-258,-319.4,1,15.3,.82],[-258,-315.3,1,14.6,.84],
    [-262.9,-315.1,1,9.8,.86],[-262.8,-313.9,1,9.2,.84],
    [-262.7,-309.1,3,6.8,.63],[-263,-318.2,3,6.35,.64],
    [-266.1,-278.3,0,10.8,.76],[-265,-259,0,11,.81],[-258,-248.8,0,10.6,.92],
    [-265.5,-235,0,11.1,.85],[-266,-220.9,0,10.2,.79],
  ]) trees.push([x,z,k,h,0,0,false,spread])
  for (let i = 0; i < 6; i++)
    trees.push([-264.8 - i * 1.46,-324.16,3,9.51 + .37 * Math.sin(i),0,0,'cypress',1.28])
  for(const tree of courtPlantings){
    trees.push(tree)
    patioShade(tree[0],tree[1],tree[3]*.53,'#3429139c','#31261a39')
  }
  for (const tree of gardenCanopy)
    if (!trees.some(([x,z]) => Math.hypot(tree[0]-x,tree[1]-z) < 1.48)) trees.push(tree)
  for (const [x,z,h,spread] of pavilionTrees) {
    if (trees.some(([u,v]) => Math.hypot(u-x,v-z)<1.34)) continue
    trees.push([x,z,0,h,0,0,spread ? false : 'olive',spread ?? .94])
    patioShade(x,z,h*(spread ? spread*.48 : .48),'#34291384','#31261a38')
  }
  for (const tree of broadLawn) {
    trees.push(tree)
    patioShade(tree[0],tree[1],tree[3]*tree[7]*.43,'#34291384','#31261a38')
  }
  // B23 picks out the broad crown shading the West Bridge table.
  trees.push([-120,146.65,3,12.68,.058,-.031,false,1.18],
    [-133.8,146,3,8.4,-.036,.022,false,.94])
  patioShade(-120,146.65,5.9,'#34291389','#31261a38')
  patioShade(-133.8,146,3.1,'#34291381','#31261a38')
  for (const tree of annexTrees) {
    trees.push(tree)
    patioShade(tree[0],tree[1],tree[3]*tree[7]*.38,'#34291384','#31261a38')
  }
  gardenShade(patioShade)
  fieldPlanting(trees,patioShade)
  parkSoil(line)
  parkGrove(trees,patioShade)
  plantMooreWalk(trees,patioShade)
  plantMooreLane(trees,patioShade)
  plantWestWalk(trees,patioShade)
  plantStoreWalk(trees,patioShade,disk)
  courtTrees([[powellTree.x,powellTree.z,powellTree.height]],powellTree.spread)
  // Small branching crown behind the Powell-Booth marker. The B23
  // cluster tops out near 5 m. Use a local seed for this specimen.
  trees.push([89.71,-34.36,3,5.68,0,0,true,1.16])
  patioShade(89.71,-34.36,2.85,'#34291376','#31261a35')
  plantCloister(trees,patioShade)
  pagePlanting(trees,patioShade)
  lindeTrees(trees,patioShade)
  morrisroeTree(trees,patioShade)
  schlingerBeds(trees,patioShade,line)
  // A second crown immediately north of South Mudd's west entrance.
  trees.push([-227.64,167.85,3,7.91,0,0,false,1.14])
  disk(-227.64,167.85,2.3,'#27342145')
  wilsonTrees(trees,patioShade)
  associatesLandscape(ctx,trees,patioShade)
  broadTrees(trees,patioShade)
  chenTrees(trees,patioShade)
  studyTrees(trees,patioShade)
  crossingTree(trees,patioShade,ctx)
  plantTennisWalk(trees,patioShade)
  plantBrownFront(trees,patioShade)
  plantCourtVerge(trees,patioShade)
  plantDiamond(trees,patioShade)
  keckTrees(trees,patioShade)
  shelterTrees(trees,patioShade)
  diningShade(trees,patioShade)
  kerckhoffTrees(trees,patioShade,disk)
  // Packed-earth aprons between the slatted seats and the brick path.
  line([[275.45,69.27],[275.45,70.79]],'#a99676',1.26)
  line([[276.13,75.13],[277.89,75.13]],'#a99676',1.03)
  line([[269.16,83.71],[269.16,85.24]],'#a99676',1.01)
  courtyardPaths(housing,line)
  libraryPaving(ctx)
  courtyardSoil(ctx,line,disk)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 8
  await pause()
  parkCars(scene, Batch, grid, poolsMap, nightLight)
  const m = new T.Mesh(g, soil(texture, fields.roads, planting, poolsMap, nightLight))
  m.receiveShadow = true
  await pause()
  prepare(m)
  await pause()
  groundTiles(scene, m, grid)
  // Only the stem mesh is opaque. Both forks and leaves cast real shadows.
  await pause()
  const crowns = crownView()
  const stemContacts = steps.contacts
  const trunk = mat.clone()
  trunk.onBeforeCompile = bark
  const species = new T.Color()
  // Wilson fan palms use a heavier trunk and a skirt of old fronds.
  for (let k = 0; k <= 6; k++) {
    if (k === 3) await pause()
    const fan = k===6
    let b = new Batch()
    const foliage = tree(b, fan ? 1 : k, rnd, fan)
    if (k === 0) scene.add(lakeCrowns(foliage, ground))
    const standard = stemGeometry(b)
    const variants = new Map([[false,{ geometry: standard, canopy: foliage }]])
    // Olive trunk shapes share one crown, so its sprays draw together.
    let oliveCanopy
    const matches = (x,z,type) => (type===1 && palmCourt(x,z) ? 6 : type) === k
    for (const { list, forked, variant } of treeBatches(trees, matches)) {
      const shape = forked + ':' + variant
      if (forked && !variants.has(shape)) {
        // The extra leaf atlas should not reshuffle the rest of the campus.
        const keep = seed, batch = new Batch()
        // Keep the ray-baked olive spray positions stable if earlier batches change.
        if (forked === "olive" && k === 3) seed = 1596389523
        let canopy = tree(batch, k, rnd, false, forked, variant)
        if (forked === 'olive') canopy = oliveCanopy ??= canopy
        variants.set(shape, { geometry: stemGeometry(batch), canopy })
        seed = keep
      }
      const { geometry, canopy } = variants.get(forked ? shape : false)
      const inst = new T.InstancedMesh(geometry, trunk, list.length)
      list.forEach(([x, z, h, lean = 0, pitch = 0, spread], i) => {
        // Extra courtyard specimens shouldn't reshuffle every later species.
        const court = k === 3 && x > 130 && x < 193 && z > -15 && z < 20 &&
          browneTrees.some(([u,v])=>x===u && z===v)
        const terrace = k === 3 && x > 135 && x < 148 && z > 24 && z < 51 &&
          patioTrees.some(([u,v])=>x===u && z===v)
        const keep=seed
        if (spread) seed = Math.floor(Math.abs(x * 313323 + z * 65317)) + 1
        const base = forked ? oliveTreeLevel(x,z) ?? mallTreeHeight(x,z,ground) : ground(x,z)
        obj.position.set(x, base - 0.12, z)
        let radius = h * (spread ?? (fan ? 1.04 : k === 1 ? 0.89 : court ? 1.073 :
          terrace ? .78 : forked ? .927 + rnd() * .141 : .88 + rnd() * .45))
        if (x===churchTrees[0][0] && (z===churchTrees[0][1]||z===churchTrees[1][1])) radius = h*.64
        // The upper crown beside the low Church wing stops at the coping.
        if (Math.abs(x+191.2)<.15 && Math.abs(z-8.9)<.15) radius = h*.48
        const trunkRadius = radius * (fan ? .04 : k === 1 ? .018 : .024)
        obj.scale.set(radius, h, radius * (0.91 + 0.17 * rnd()))
        // Break up repeated crown silhouettes along the Gene Pool and
        // Olive Walk. Keep the original survey height and seeded rotation.
        if (forked === 'olive' || (k === 0 && Math.abs(x + 80) < 48 && Math.abs(z + 166) < 30)) {
          const aspect = 1 + .135 * Math.sin(x * 2.87 + z * .49)
          obj.scale.x *= aspect
          obj.scale.z /= aspect
        }
        obj.rotation.set(pitch, rnd() * tau, lean, 'ZXY')
        // Preserve the transform sequence even for omitted instances.
        const omitted = onServiceRoof(x, z) || poolOpening(x,z) || storeOpening(x,z) ||
          displacedTree(x,z) || onBarn(x,z) || onFieldStair(x,z)
        if (omitted) obj.scale.setScalar(0)
        obj.updateMatrix()
        if (omitted) {
          // No trunk to walk into.
        } else if (forked === 'redwood') stemContacts.circle(x,z,.0189*radius,base-.24,base+h*.84)
        else if (forked === 'cypress') stemContacts.circle(x,z,.032*radius,base-.12,base+h*.79)
        else if (forked) leaningTrunk(stemContacts, obj, forked === 'olive' ? oliveTrunks[variant] : mallStems)
        else if (lean || pitch || (spread && k !== 1)) leaningTrunk(stemContacts, obj, k===1 ? palmShaft : undefined)
        else if (h > .5) stemContacts.circle(x, z, trunkRadius, obj.position.y - .3, obj.position.y + h * .75)
        inst.setMatrixAt(i, obj.matrix)
        species.setRGB(
          0.82 + rnd() * 0.35,
          0.88 + rnd() * 0.18,
          0.86 + rnd() * 0.26,
        )
        inst.setColorAt(i, species.multiplyScalar(0.73 + rnd() * 0.51))
        if (forked) inst.setColorAt(i,species.lerp(col.setRGB(1.24,1.18,1.12),.46))
        if (forked && spread) inst.setColorAt(i, species.multiplyScalar(1.19))
        if (court || terrace || spread) seed=keep
      })
      inst.castShadow = inst.receiveShadow = true
      scene.add(clipped(inst, 515, 314))
      if (canopy) {
        const leaves = new T.InstancedMesh(
          canopy.geometry,
          canopy.material,
          list.length,
        )
        leaves.instanceMatrix = inst.instanceMatrix
        leaves.instanceColor = inst.instanceColor
        // Silver olives on the Mall and lighter green leaves at the lab staircase.
        // Shape just the crowns. Their dark forked trunks keep the same
        // transform, color and contact axes as before.
        if(k===3 && !forked)list.forEach(([x,z],i)=>{
          const crown=laneCanopy(x,z) ?? westCanopy(x,z) ?? annexCanopy(x,z) ?? wilsonCanopy(x,z) ?? courtCanopy(x,z) ?? chenCanopy(x,z)
          if(!crown)return
          if(leaves.instanceMatrix===inst.instanceMatrix){
            leaves.instanceMatrix=inst.instanceMatrix.clone()
            inst.instanceColor=leaves.instanceColor.clone()
          }
          inst.getMatrixAt(i,obj.matrix)
          obj.matrix.multiply(new T.Matrix4().makeScale(crown.width,crown.height,crown.width).setPosition(0,crown.offset,0))
          leaves.setMatrixAt(i,obj.matrix)
          inst.setColorAt(i,col.setRGB(...(crown.bark ?? [2.88,3.5,4.03])))
          leaves.setColorAt(i,col.setRGB(...(crown.leaf ?? [1.22,1.35,1.25])))
        })
        if(k===3 && forked===true)list.forEach(([x,z],i)=>{
          const shadeTree = x > -81 && x < -76 && z > -28 && z < -20
          if (!shadeTree && (z < -125 || z > -37 || (Math.abs(x+40.65)>.35 && Math.abs(x+4.915)>.35))) return
          if (leaves.instanceColor===inst.instanceColor) leaves.instanceColor=inst.instanceColor.clone()
          inst.getColorAt(i,species)
          leaves.setColorAt(i,species.multiply(shadeTree ? col.setRGB(2.05,2.58,1.55) : col.setRGB(2.12,1.96,2.43)))
        })
        if(k===4)list.forEach(([x,z],i)=>{
          if(!campusTrees.some(([u,v])=>u===x&&v===z))return
          if(inst.instanceColor===leaves.instanceColor)inst.instanceColor=inst.instanceColor.clone()
          inst.setColorAt(i,species.setRGB(2.7,3.5,4.8))
        })
        if (k!==1 && !fan && forked!=='cypress' && forked!=='redwood')
          crowns.include(leaves.instanceMatrix.array)
        leaves.receiveShadow = true
        leaves.castShadow = true
        scene.add(clipped(leaves, 515, 314))
      }
    }
  }
  return crowns.limit
}
export async function build(scene, data, terrain, points, wet, compact, fields, pause, prepare) {
  const survey = terrainSampler(terrain, data)
  const g = await assemble(groundMesh(survey, terrainRows), pause),
    grid = terrainGrid(g),
    steps = stepIndex()
  const contacts = createContacts(), benches = []
  steps.contacts = contacts
  steps.shrubs = []
  steps.blooms = []
  steps.chairs = []
  steps.bench = (x,z,y,w,d,yaw,chair=false,lip=.05) => {
    const seat = {x,z,y,w,d,yaw}
    if (chair) steps.chairs.push(seat)
    else benches.push(seat)
    contacts.box(x,z,w,d,yaw,y-.65,y+lip,seat)
  }
  const ground = grid.elevation
  if (look) localGrade.value = gradeMap(ground)
  const fixtures = []
  await pause('Building the campus…')
  const table = finishTable()
  scene.add(lakeAvenue(new Batch(), ground, table))
  scene.add(officeCourt(new Batch(), ground, table))
  const chunks = {},
    housing = new Map(),
    glass = new Batch(null, fixtures),
    loungeGlass = { '016': new Batch(null, fixtures), '019': new Batch(null, fixtures) }
  let slice = performance.now()
  for (let o of data.buildings) {
    if (performance.now() - slice > 32) {
      await pause()
      slice = performance.now()
    }
    const [x, z] = placeBuilding(o, ground)
    // Separate occupied rooms from the scenery visible through their glass.
    const districtKey = Math.floor(x / 90) + ',' + Math.floor(z / 90)
    const key = o.code === '032' ? 'tower' : o.code === '052' ? 'browne' :
      loungeGlass[o.code] || o.code === '043' ? o.code : districtKey
    const b = (chunks[key] ??= new Batch(steps, fixtures))
    if (o.catalina) housing.set(o,b)
    // Through the library glass, keep Fairchild's steps and Caltech Hall's
    // arcade in the surrounding district when the opaque shell is hidden.
    const approaches = o.code === '043' || o.code === '032'
      ? (chunks[districtKey] ??= new Batch(steps, fixtures)) : undefined
    structure(b, o, ground, loungeGlass[o.code] ?? glass, scene, approaches)
    if (o.averyWalls) scene.add(libraryGlass(o,ground,nightLight))
    roofDetails(b,o)
    if (o.code === '018') equipment(b, o)
  }
  const galleries = accessPlan(housing.keys(),ground)
  drawAccess(galleries,o=>housing.get(o))
  courtNumbers(scene,housing.keys(),ground)
  for(const [o,b] of housing)if (!o.catalina.bays) clubPatio(b,o,ground)
  // One opaque block and one glass sheet warm the two finish programs.
  let prepared = false
  for (const b of Object.values(chunks)) {
    if (performance.now() - slice > 32) {
      await pause()
      slice = performance.now()
    }
    const block = district(b.mesh(table), architecture)
    if (!prepared) {
      block.userData.prepareShader = true
      prepared = true
    }
    if (b === chunks['043']) block.name = '043 exterior'
    if (b === chunks.tower) block.name = 'Caltech Hall exterior'
    if (b === chunks.browne) block.name = 'Browne exterior'
    for (const code of Object.keys(loungeGlass))
      if (b === chunks[code]) block.name = code + ' exterior'
    scene.add(block)
  }
  for (const [code, batch] of Object.entries({ campus: glass, ...loungeGlass })) {
    if (!batch.count) continue
    const panels = batch.mesh(table)
    if (code === 'campus') panels.userData.prepareShader = true
    panels.name = code + ' glass'
    panels.material = architecture.clone()
    panels.material.onBeforeCompile = architecture.onBeforeCompile
    panels.material.transparent = true
    panels.material.opacity = 0.465
    panels.material.depthWrite = false
    panels.material.forceSinglePass = true
    panels.castShadow = false
    scene.add(panels)
  }
  // Pin the pre-cleanup planting sequence independently of scenery count.
  seed = 860194488
  data.visits = directory(points, data.buildings, wet)
  await pause('Laying paths and streets…')
  const decor = new Batch(steps, fixtures),
    deck = new Batch(null, fixtures)
  decor.posts = []
  browneGarden(decor,ground)
  wilsonDrive(decor)
  hollistonCourt(decor,ground)
  industrialCourt(decor,ground)
  keckCourt(decor,ground)
  engineeringCourt(decor,ground)
  eastCourts(decor,ground)
  houseCourts(decor,ground)
  courtArcades(decor,ground)
  mappedStairs(decor, data, survey, ground)
  await pause()
  const crownReach = await landscape(scene, data, ground, g, grid, steps, poolsMap, compact, fields, pause, prepare)
  // Parking and the ground tiles were the last to read the whole index.
  // Heights keep coming from the positions.
  grid.index = null
  await pause('Lighting the campus…')
  streetGardens(decor,ground)
  oliveEntries(decor,ground)
  wells(decor,ground)
  heartCourt(decor,ground)
  instituteSigns(scene)
  promenade(scene,decor,ground)
  const courtyard = courtFountain(scene,decor,ground,nightLight)
  for(const z of [154,164]) bikes(decor,ground,148,z)
  watson(scene,decor,ground,data.surfaces)
  spaldingTerrace(decor,ground)
  await pause()
  borders(decor, ground, data)
  shrubbery(scene,plantCourts(decor,ground),'pink')
  walkPlanting(decor,ground)
  flemingCannon(decor, ground, scene, () => new Batch())
  oliveFurniture(decor, ground)
  await pause()
  details(scene, decor, ground, data, deck)
  await pause()
  scene.add(district(deck.mesh(table), architecture))
  pools(scene, decor, ground, data, courtyard, nightLight)
  await pause()
  gardenDetails(decor, ground)
  tennis(scene, decor, ground)
  trackBarn(decor)
  streetObjects(decor, ground)
  fieldVerge(decor,ground)
  roadFronts(decor,ground)
  for (let x = 126; x < 290; x += 20) {
    for (let z of [89, 97]) {
      // The two surveyed rows have raised planters and separate lanterns.
      if (x >= 166 && x <= 266) continue
      const base = ground(x, z)
      decor.bench(x,z,base+.56,2,.6,z===89 ? 0 : Math.PI)
      decor.box(x, base + 0.48, z, 2, 0.16, 0.6, '#995335')
      for (const i of [-0.75, 0.75])
        decor.box(x + i, base + 0.25, z, 0.12, 0.5, 0.5, '#48464a')
      if (x === 146 && z === 89) continue
      const poleX = x + 3
      contacts.circle(poleX,z,.07,base-.1,base+3.3)
      decor.cyl(poleX, base + 1.6, z, 0.07, 3.2, '#394447')
      decor.cyl(poleX, base + 3.3, z, 0.22, 0.45, '#fff8cf')
    }
  }
  // Append the seat so saved bench numbers anywhere else stay unchanged.
  merkinGarden(decor, ground)
  merkinSeat(decor, ground)
  annexShoots(decor, ground)
  merkinReturn(decor, ground)
  spineGarden(decor, ground)
  lindeBenches(decor, ground)
  roseBeds(decor, ground)
  merkinWest(decor, ground)
  chenBenches(decor, ground)
  tolmanTables(decor, ground)
  tolmanShades(decor, ground)
  armsGarden(decor, ground)
  bridgeShade(decor, ground)
  bridgeBank(decor,ground)
  hallTables(decor,ground)
  broadWalk(decor,ground)
  studyLights(decor,ground)
  broadCrossing(decor,ground)
  keckBeds(decor,ground)
  keckSeats(decor,ground)
  bendSeats(decor,ground)
  lindeCourtGarden(decor, ground)
  lindeBench(decor, ground)
  associatesCourt(decor, ground)
  gardenTables(decor, ground)
  karmanWalk(decor, ground)
  athleticsWalk(decor, ground)
  tournamentGate(decor, ground)
  diamondSeats(decor,ground)
  diamondGarden(decor,ground)
  fieldPorch(decor,ground)
  // Appended last with its own sequence: no planting or seat number moves.
  plantCover(scene, decor, ground, mat, { compact })
  await pause()
  poolsMap.value = lightMap(fixtures, ground, [...Object.values(chunks), decor, deck], compact)
  poolsMap.window.value.copy(poolsMap.value.userData.window)
  // The light map was the last reader of the district survey positions.
  // Catalina's housing keeps those builders reachable through steps.bench.
  for (const b of [...Object.values(chunks), deck]) b.release()
  shrubbery(scene, steps.shrubs)
  steps.shrubs.length = 0
  shrubbery(scene, steps.blooms, true)
  steps.blooms.length = 0
  await pause()
  const fittings = packBatch(decor, table)
  await pause()
  // This batch spans the whole campus and contains over a million faces.
  await assemble(cornerBatches(fittings, true), pause)
  const furniture = decor.mesh(table, fittings)
  await pause()
  await assemble(tileBatches(scene, furniture, 86, decor.posts, postLOD), pause)
  finishes.value = table.texture()
  return Object.assign(walkingSurface(survey, ground, steps), {contacts, benches, galleries, crownReach, chairs:steps.chairs, edge:terrainEdge(grid)})
}
export function mountains(scene, survey, edge) {
  const g = valleyGrid(survey, edge)
  const p = g.attributes.position,
    cols = new Float32Array(p.count * 3),
    stone = new T.Color('#655f59'),
    brush = new T.Color('#61736b')
  for (let i = 0; i < p.count; i++) {
    const h = p.getY(i) + 4
    col.copy(brush).lerp(stone, T.MathUtils.smoothstep(h, 120, 1200)).toArray(cols, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(cols, 3))
  surveyNormals(g)
  const mat = new T.MeshLambertMaterial({ vertexColors: true })
  mat.onBeforeCompile = shader => valleyMaterial(shader, nightLight)
  // The horizon wraps the entire campus. Reject sectors behind the
  // camera and below the view without resampling the mountain profile.
  const horizon = new T.Mesh(g, mat)
  horizon.userData.horizon = true
  // Place the distant profiles before the terrain is split into tiles.
  const ridge = suburbs(survey.near, valleyFloor(g), nightLight)
  tileMesh(scene, horizon, 12000)
  scene.add(ridge)
}
