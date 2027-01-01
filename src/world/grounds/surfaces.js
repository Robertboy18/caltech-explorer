import { terraceStone } from '../athenaeum/diningPatio'
import { diamondGravel } from '../athletics/diamondBeds'
import { apronEdge } from '../jorgensen/jorgensenPlan'
import { annexPaving } from './annexGarden'
import { laneSurface } from '../moore/mooreLane'
import { pondOutline, pondLawn } from './lilyEntry'
import { courtPaving } from '../houses/residenceArcades'
import { planterRing } from './pondWalk'
import { glanville, basinRadius } from '../beckman/glanvillePlan'
import { eastStairGrass } from '../beckman/beckman'
import { hallSteps, courtStairs, courtFoot, courtHead, courtWidth } from '../hall/hallSteps'
import { gardenSeats } from '../chen/chenPlan'
import { drivePaint } from '../avery/averyDrive'
import { roadWalks, wilsonPalms } from './roadFronts'
import { crossingPaint } from './streets'
import { gymPoint, bedDepth } from '../braun/braunPlan'
import { diamond, track, trackColor, wilson, pitchDetails } from '../athletics/athletics'
import { pitches } from '../athletics/fields'
import { fillLots } from './parking'
import { paintTennis } from '../athletics/tennis'
import { northMulch } from '../bechtel/northCourt'
import { westApron, gatePaving } from '../bechtel/pavilionPlan'
import { annenbergPaving } from '../moore/mooreWalk'
import { oliveLawns } from './oliveTerraces'
// One north-up, metre-scale drawing for both the terrain and the atlas.
// The walk-through shows pavement up to the garden wall beneath both
// sets of racks. The north bed ends just before the first one.
export function libraryPaving(c, atlas = false) {
  c.fillStyle = atlas ? '#fff9e9' : '#e1d1bb'
  c.fillRect(25.24, 26.86, 5.11, 8.95)
  c.fillRect(25.24, 42.85, 5.11, 3.74)
}

// At Caltech Hall the south walk is as wide as the stair and runs out
// to the bridge. A separate footing supports the lamp on its lawn side.
export const pondPaving = [
  [-65.62, 100.06, 34.7, 2.70],
  [-61.48, 102.73, .46, .44],
]

// The gate video shows two planted beds to the east and a short paved
// landing at Guggenheim. Keep the central paths and both buildings fixed.
export function entrySurfaces(c, atlas = false, data) {
  labBed(c)
  annexPaving(c, atlas)
  // Concrete across the northeast P3 stair recess and its east approach.
  c.fillStyle=atlas?'#fff9e9':'#e1d1bb'
  c.fillRect(-60.73,276.89,10.56,10.39)
  // At Chen the edge of the return meets the inscription about a sixth
  // of the way along its face. Estimated from the May 2023 corner view.
  c.fillRect(-238.22,-347.47,7.54,1.45)
  // Continue the paved aisle under the front planks to the curb at home
  // plate. Stop short of the triangular bed beside the two cypresses.
  c.fillRect(-205.6,369.82,3.34,9.5)
  diamondGravel(c,atlas)
  // Two shade trees and the tongue of paving beneath the parasol,
  // across the service lane from the West Bridge plaque.
  c.fillStyle=atlas?'#ab835d':'#90684d'
  c.fillRect(-136.04,144.44,4.42,3.22)
  c.fillRect(-115.86,141.95,3.82,3.21)
  c.fillRect(-123.11,144.13,5.68,4.17)
  // The walk bends between the rounded tree island and open stems
  // beside Browne's name. Leave the full north porch mouth unpainted.
  for(const ring of [
    [[164.21,-7.3],[164.32,-8.19],[164.91,-8.73],[166.62,-8.97],
      [169.94,-8.37],[170.35,-6.7],[168.2,-6.7],[168.2,-7.3]],
    [[164.21,-11.42],[164.34,-12.03],[164.86,-12.49],[165.69,-12.67],
      [166.73,-12.55],[167.26,-12.13],[167.43,-11.34],[167.26,-10.26],
      [167.04,-9.77],[166.57,-9.75],[166.09,-10.28],[164.77,-10.59]],
  ]){
    c.beginPath()
    for(const [x,z] of ring)c.lineTo(x,z)
    c.fill()
  }
  c.fillStyle=atlas?'#fff9e9':'#e1d1bb'
  c.fillRect(-122.6,150.84,4.80,2.91)
  for(const rect of pondPaving)c.fillRect(...rect)
  // The laboratory courtyard is paved to the oak bed. The original
  // polygon includes both walks and the apron under the arch.
  // Match by the surveyed corner. The Keck terrace pass removes two
  // polygons and changes the array position before painting the map.
  if (data?.surfaces.some(([kind, ring]) => kind === 'Planting beds' &&
      ring[0][0] === -156.69 && ring[0][1] === 111.67)) {
    c.fillRect(-156.71,111.64,10.31,9.83)
    if(atlas){
      c.fillStyle='#648048'
      c.fillRect(-153.53,115.4,4.51,5.56)
    }
  }
  // The west drive at Venerable crosses a planting polygon on the map.
  // Clip a two-metre strip (estimate from the 2024 aerial) to that bed.
  if(data?.surfaces.some(([kind, ring]) => kind==='Planting beds' &&
      ring[0][0]===228.7 && ring[0][1]===-3.74)){
    c.fillStyle=atlas?'#a4998d':'#e1d1bb'
    c.beginPath()
    for (const [x,z] of [[254.66,-1.32],[254.63,.98],[263.12,-3.67],[263.12,-4.32],[260.1,-4.3]])
      c.lineTo(x,z)
    c.fill()
  }
  // Path 1193 surrounds the Page lawn. Restore its island after sampling
  // the original planting mask, then bridge the last tread to the fork.
  const lawn = data?.surfaces[84]
  if (lawn?.[0]==='Planting beds' && lawn[1][0][0]===169.25) {
    c.fillStyle='#83a755'
    c.beginPath()
    for (const [x,z] of lawn[1]) c.lineTo(x,z)
    c.fill()
    c.fillStyle=atlas?'#fff9e9':'#e1d1bb'
    c.fillRect(174.42,60.38,4.54,3.44)
  }
  c.fillStyle='#83a755'
  // The Broad lawn reaches the shaded tables between the west bypass
  // and café access. As at Page, keep the sampling mask until after planting.
  c.fillRect(-163.6,-239,13.6,3.36)
  c.fillRect(-42.66,153.74,19.78,7.93)
  c.fillStyle=atlas?'#fff9e9':'#ad6852'
  c.fillRect(-42.6,144.06,19.78,2.97)
  oliveLawns(c, atlas)
  westApron(c, atlas)
  // Brick continues from the Merkin stair under the bench as far as
  // the raised court planter. Keep the hedge bed against the gallery.
  c.fillStyle = atlas ? '#fff9e9' : '#b86854'
  c.fillRect(-132.94, 77.76, 4.04, 7.12)
  c.fillRect(-128.99, 80.28, 2.43, 4.6)
  // Pale paving wraps the east and south of the north tree bed, including
  // the round bin beside the walk. Planting continues toward the gallery.
  c.fillStyle = atlas ? '#fff9e9' : '#e1d1bb'
  c.fillRect(-121.6, 80.09, 2.5, 6.5)
  c.fillRect(-127.3, 86, 6.12, .59)
  // The walk wraps the planted notch beside the braced tree (505).
  // Its east edge is set back from the line of the clipped hedge (511).
  c.fillRect(-121.6, 80.47, 14.26, 6.04)
  c.fillRect(-130.16, 86.47, 26.16, 3.61)
  c.fillRect(-110.36, 90.06, 6.36, 6.68)
  c.fillRect(-107.45, 96.66, 3.45, 9.36)
  c.fillStyle = '#83a755'
  c.fillRect(-130.18, 90.07, 16.62, 11.87)
  c.fillRect(-113.58, 90.07, 3.22, 6.6)
  c.fillStyle = atlas ? '#fff9e9' : '#b86854'
  // West slatted benches lead to the large raised planter. The brick
  // turns across the walk at its east corner. Leave the lawn to the west.
  c.fillRect(-149.6, 81.43, 16.86, 3.45)
  c.fillRect(-155.25, 84.21, 9.68, .67)
  c.fillRect(-149.6, 84.88, 6.13, 8.24)
  c.fillStyle = atlas ? '#fff9e9' : '#e1d1bb'
  c.fillRect(-175.84, 84.88, 26.24, 6.32)
  c.fillRect(-143.47, 84.88, 10.53, 6.32)
  // Retain the garden mask until the soil shader has found both edges.
  northMulch(c, atlas ? '#ab835d' : '#648048')
  c.fillStyle = atlas ? '#fff9e9' : '#d7c8b4'
  c.fillRect(67.84, 104.08, 3.23, 5.35)
  gatePaving(c, atlas)
  annenbergPaving(c, atlas)
  laneSurface(c, atlas, data)
}

// Restore the bed after the planting survey so its seed stream is unchanged.
export function labBed(c) {
  c.save()
  c.fillStyle = '#648048'
  c.beginPath()
  c.moveTo(apronEdge(-30.6), -30.6)
  c.lineTo(apronEdge(-26.1), -26.1)
  c.lineTo(apronEdge(-20.1), -20.1)
  c.quadraticCurveTo(133.04,-18.94,134.9,-18.31)
  c.lineTo(145.86, -23.13)
  c.lineTo(146.2, -23.76)
  c.lineTo(146.29, -24.54)
  c.lineTo(145.86, -25.26)
  c.lineTo(135.68, -30.62)
  c.fill()
  c.restore()
}

// Athenaeum: red brick along the foot of the west arcade steps (2010 west-lawn
// photo). Widths and ends are estimates. Keep the reds' linear green under
// 0.145, so the terrain shader never draws a grass edge across them. The
// running bond in detail.js follows these rectangles.
export function athenaeumWalk(c, atlas = false) {
  c.fillStyle = atlas ? '#fff9e9' : '#b86854'
  c.fillRect(296.3, 75, 2.8, 41.5)
  c.fillRect(299.1, 86.6, 2, 13.3)
  c.fillRect(301.1, 87.7, 5.8, 12.2)
}

export function surfaces(c, data, atlas = false) {
  const colors = {
    'Planting beds': '#648048',
    'Raised planters': '#708847',
    'Shrub borders': '#517548',
    'Tree groves:': '#567342',
    'City Green Space': '#709554',
    'Lawn areas': '#83a755',
    Road: '#74777a',
    Driveway: atlas ? '#a4998d' : '#e1d1bb',
    Path: '#e1d1bb',
    'Tennis Court': '#538477',
    'Athletic Field': '#76a34e',
    water: '#378b99',
  }
  c.save()
  c.fillStyle = atlas ? '#e9e4d5' : colors.Path
  c.fillRect(-239, -361, 532, 552)
  c.fillRect(-237, 217, 250, 345)
  for (const [kind, ...rings] of data.surfaces) {
    c.beginPath()
    for (const source of rings) {
      const ring = kind === 'water' ? pondOutline(source)
        : kind === 'Raised planters' ? planterRing(source)
        : kind === 'Lawn areas' ? pondLawn(source) : source
      ring.forEach(([x, z], i) => {
        // Center both planting boundaries on the Spalding entrance at 68.685.
        if(x>66&&x<73&&z>=-7.32&&z<=1.58){
          if(x===67.78||x===67.59)x=66.565
          else if(x===72.02||x===71.97)x=70.805
          else if(x===66.96||x===72.67)x-=.82
        }
        if(i)c.lineTo(x,z)
        else c.moveTo(x,z)
      })
      c.closePath()
    }
    c.fillStyle = atlas && kind === 'Path' ? '#fff9e9' : colors[kind]
    c.fill('evenodd')
    c.lineWidth = kind === 'water' ? 0.65 : 0.16
    c.strokeStyle = kind === 'water' ? '#eee2d0' : '#504c403d'
    c.stroke()
  }
  c.fillStyle=atlas?'#fff9e9':colors.Path
  // Young clinic. Extend the path around the corner to both thresholds.
  c.beginPath()
  for (const [x,z] of [[34.8,267.45],[39.9,267.02],[40.16,269.65],[35.4,271.48]]) c.lineTo(x,z)
  c.closePath()
  c.fill()
  c.fillRect(-68.65,224.35,18.3,6.8)
  c.fillRect(-238.3,-115.3,5,10.8)
  // Communications house. Center the walk on the green door and carry the
  // concrete through the narrow verge to meet the adjacent driveway.
  c.fillStyle=colors['Planting beds']
  c.fillRect(341.45,-305.46,15.89,2.91)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(339.74,-304.42,17.86,1.70)
  c.fillRect(357.36,-305.81,3.62,3.09)
  c.fillRect(358.66,-309.22,2.32,3.9)
  // Carry the grass right up to the Linde stair, tapering into each approach.
  const stair=hallSteps.find(s=>s.z>100)
  const edge=stair.z-stair.width/2
  c.fillStyle=colors['Planting beds']
  c.beginPath()
  c.moveTo(stair.head-2,edge-2)
  c.lineTo(stair.head-.3,edge+.12)
  c.lineTo(stair.foot+.3,edge+.12)
  c.lineTo(stair.foot+2,edge-2)
  c.fill()
  // Dabney's south lawn meets the outer rail, leaving a level brick apron.
  const dabney=hallSteps.find(s=>s.z<100)
  c.fillRect(dabney.head,dabney.z+dabney.width/2-.12,dabney.foot-dabney.head,3.4)
  // Broad's west beds flank the narrow concrete walk.
  c.fillStyle=colors['Lawn areas']
  c.fillRect(-233,-230,15.7,19.92)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(-226,-228,1.9,17.94)
  if(!atlas) c.fillRect(-234,118.1,20,2.2)
  c.fillStyle=colors['Lawn areas']
  c.fillRect(-216,78,110,29)
  c.fillStyle=atlas?'#fff9e9':'#b6a99e'
  c.fillRect(-224,88.1,120,6)
  c.fillRect(-178,86,74,10)
  c.fillStyle=atlas?'#fff9e9':'#b88370'
  for(const x of [-214.45,-177,-148.6,-132]) c.fillRect(x-1.45,77,2.9,34)
  c.fillRect(-178,99.7,30,2.6)
  c.fillRect(-214,106.3,110,4)
  c.fillRect(-212,74,108,4)
  c.fillRect(-213,110,109,4)
  c.fillStyle = '#83a755'
  c.fillRect(-238.5, -203.9, 69.8, 74.9)
  fillLots(c, atlas ? '#959d9e' : '#54585b', data.surfaces)
  c.lineWidth = 0.18
  c.strokeStyle = '#fff7df'
  for (let x of [-156.55, -131.1]) {
    c.fillStyle = '#25a9c7'
    c.fillRect(x - 9, 418, 18, 23)
    for (let n = -3; n <= 3; n++) {
      c.fillStyle = '#11648d'
      c.fillRect(x + n * 2.35 - 0.1, 419, 0.2, 21)
    }
  }
  // Exterior paving under the roofed drive, café terrace and west CSS approach.
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  c.fillRect(-182, -125, 10.2, 52)
  c.fillRect(-196, -129, 27, 9)
  c.fillRect(128, -34, 7, 18)
  c.beginPath()
  c.moveTo(123, -15)
  c.quadraticCurveTo(128, -18, 130, -30)
  c.lineTo(134, -30)
  c.quadraticCurveTo(132, -19, 128, -15)
  c.fill()
  // Trim the hooked remnant of the Jorgensen bed at the path junction.
  c.fillRect(122.9,-15.65,7.4,2.6)
  c.fillRect(106,-219.6,8,7)
  // Return the former south stair approach and its cross path to the planting bed.
  c.save()
  c.fillStyle = colors['Planting beds']
  c.fillRect(135.6,-216.85,22.64,6.12)
  c.fillRect(139.8,-210.74,2.7,1.36)
  c.restore()
  c.fillRect(234,-10,6,12)
  c.fillRect(258,0,9,15)
  c.fillRect(274.8,13,5.5,17)
  c.fillRect(155,36.3,6,2.32)
  c.fillRect(235,45.35,13,4.2)
  c.fillRect(251.2,60.58,9.12,10.22)
  c.fillRect(155,-6.85,6,3.4)
  c.fillRect(159,-11,6,8)
  c.save()
  c.fillStyle = colors["Planting beds"]
  c.fillRect(145.5,-41.55,4.55,4.35)
  c.restore()
  c.fillRect(142.74,-44.4,1.5,5.8)
  c.fillRect(144.24,-40.1,5.76,1.5)
  c.fillRect(149.9,-74.29,2.3,37)
  c.fillRect(315.9, 113, 10.1, 20)
  c.fillRect(309, 119, 23, 8)
  c.fillRect(133, 22, 15.5, 31.1)
  c.fillRect(133, 52, 12, 17)
  c.fillRect(117, 20, 26, 6)
  c.fillRect(232, -94.8, 15, 3.3)
  c.fillRect(239, -98, 5.5, 4.7)
  c.fillRect(53, -295, 5.23, 26)
  c.fillRect(42, -310, 49, 4)
  c.fillRect(50, -307, 8, 18)
  c.fillRect(66, -283, 14, 15)
  c.fillStyle = '#81a251'
  c.fillRect(38, -306, 12, 15.5)
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  c.fillRect(132.5,-218,3.6,10.5)
  c.fillRect(152.5, -248.5, 8, 7.2)
  c.fillRect(-215, -277, 83, 9)
  c.fillRect(-173, -270, 28, 11)
  for (const [x, z, w, d] of [
    [177, 94, 3, 5.19],
    [188, 173, 3, 16],
    [244, 173, 3, 16],
    [246, 94, 3, 12],
    [204.55, 76, 21.7, 12],
    [205.5, 83.5, 35, 6],
    [-217, 110, 10, 6],
    [280, 42, 15, 3],
    [175, -274, 3, 19],
    [74, -283, 4, 19],
    [268, -33, 3, 14.05],
    [298.8, -37, 2.7, 16],
    [-341, -277, 3, 8],
    [-337, -239, 3, 12],
    [-338, -93, 3, 8],
  ])
    c.fillRect(x - w / 2, z, w, d)
  // South Houses lawn, entry aprons and the open breezeway to the court.
  courtPaving(c,atlas)
  c.fillStyle = '#83a755'
  c.fillRect(178, 98, 78, 7.7)
  c.fillRect(204, 111, 26, 22)
  // Quarry tile terrace under the court's twin stairs, edged in stone. It
  // draws back around the hedge planted beside the eastern flight.
  c.fillStyle = atlas ? '#fff9e9' : '#b7a690'
  c.fillRect(203.5, 130.25, 19, 0.15)
  c.fillRect(227.1, 130.25, 3.75, 0.15)
  c.fillStyle = atlas ? '#fff9e9' : '#a67357'
  c.fillRect(203.5, 130.4, 19, 2.9)
  c.fillRect(227.1, 130.4, 3.75, 2.9)
  c.fillRect(222.5, 131.75, 4.6, 1.55)
  c.fillStyle = atlas ? '#fff9e9' : '#b88669'
  // The Fleming apron reaches the planter at the west of the carriage.
  // The opposite side narrows at the southwest corner of bed 64.
  c.beginPath()
  for (const [x,z] of [[194.62,95.76],[203.25,93.81],[200.71,96.43],
    [200.72,99.21],[203.54,102.1],[203.54,109],[194.74,109]]) c.lineTo(x,z)
  c.fill()
  c.fillRect(232.8, 94, 4.6, 15)
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  c.fillRect(178, 105, 78, 4)
  c.fillRect(178.13,104.12,16.62,1)
  c.fillRect(239.37,104.12,16.81,1)
  c.fillRect(203.5, 104.95, 27.35, 6.9)
  c.fillRect(203.5, 111, 2.5, 22.5)
  c.fillRect(228.35, 111, 2.5, 22.5)
  // Continuous paving through the vestibules and into the vaulted arcade.
  c.fillRect(160, 105.34, 18.4, 3.05)
  c.fillRect(194.75, 105.5, 44.62, 3.1)
  // Preserve the original Bechtel pavement for the planting survey.
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  c.fillRect(57.05,-278,26.2,11.7)
  c.fillRect(81,-276.4,10.2,5.6)
  c.fillStyle=colors['Planting beds']
  c.fillRect(114.9,-33.3,12.25,10.7)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  // Path 1412 crosses the planted strip below the trees. Continue the
  // paving to both sides of its three risers and across the upper turn.
  c.fillRect(117.99,-27.95,3.44,5.85)
  c.fillRect(121.38,-27.95,7.25,2.28)
  c.fillRect(126.64,-31.69,1.54,3.98)
  c.fillRect(22,37.19,9,2.52)
  c.fillRect(25.3,32,4.9,25)
  // The Institute arcade tile ends at its columns. Leave the apron concrete.
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(-160,-180,9,27.8)
  c.fillStyle=atlas?'#fff9e9':'#a67357'
  c.fillRect(136,-277.8,67.3,5.6)
  for(const x of [138.9,160.9,200.3]) c.fillRect(x-1.4,-273,2.8,7)
  // Pale scored paving from the inner row of arches to the Avery gallery.
  // Inlay spacing is estimated from the walk up the middle ramp.
  c.fillStyle=atlas?'#fff9e9':'#d6c8b6'
  c.fillRect(146.3,-300.1,26.06,22.45)
  if (!atlas) {
    c.fillStyle='#a2543d'
    for (const x of [153.12,158.36]) for (let i=0; i<4; i++)
      c.fillRect(x-.414,-279.32-i*3.8,.828,.828)
  }
  c.fillStyle=atlas?'#fff9e9':'#dac7a2'
  c.fillRect(282,46,25.7,19)
  c.fillRect(282,65,14,4.8)
  if(!atlas){
    terraceStone(c)
    c.fillStyle='#dac7a2'
  }
  c.fillRect(274,62.2,8,2)
  c.fillStyle=colors['Lawn areas']
  c.fillRect(-165,-248,35,25)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(-166.8,-237,36.8,14)
  c.fillRect(-165,-224,12.2,2)
  c.fillRect(-166.8,-250,3.2,31)
  c.fillRect(-166.9,-239,39,3.3)
  c.fillRect(-143,-243,13,5)
  c.fillRect(-140,-251,2,9)
  c.fillRect(-140,-250,6,2)
  c.fillRect(-150,-250,2.4,13)
  c.fillRect(17.7,-248.84,76.8,5.2)
  c.fillRect(-222,-295.8,8,11.4)
  c.fillRect(-116.2,27.2,7.3,6)
  c.fillRect(-104.5,59,4.1,18.72)
  c.fillRect(-104.6,110.26,4.2,13.74)
  c.fillStyle='#cb9f78'
  c.fillRect(-144.3,-179.1,26.6,26)
  if (atlas) {
    c.fillStyle = colors.water
    c.beginPath()
    for (let i = 0; i < 128; i++) {
      const a = i * Math.PI / 64, r = basinRadius(a)
      c.lineTo(glanville.x + Math.cos(a) * r, glanville.z + Math.sin(a) * r)
    }
    c.closePath()
    c.fill()
  }
  // Chen's south forecourt. Keep a paved aisle between the two rows.
  c.fillStyle=colors['Planting beds']
  c.beginPath()
  c.ellipse(-178.5,-268.53,4.8,1.53,-.12,0,2*Math.PI)
  c.fill()
  c.fillRect(-150.6,-273.55,15.2,3.1)
  c.fillRect(-145.6,-269.65,13.7,3.7)
  // Continuous beds in Chen's north light well. Only the deck crosses it.
  c.fillStyle=colors['Planting beds']
  c.fillRect(-185.6,-347.2,17.66,12.4)
  c.fillRect(-168,-347.2,2.42,7.1)

  c.fillRect(-185.6,-335,2,28.7)
  c.fillRect(-184,-308.2,51,1.9)
  c.fillRect(-169,-319.7,9,12)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  for(const [x,z] of gardenSeats){
    c.beginPath()
    c.arc(x,z,1.59,0,2*Math.PI)
    c.fill()
  }
  c.fillRect(-170.2,-327.5,8.2,7.9)
  if(atlas)c.fillRect(-164.64,-320,3.8,13.6)
  c.fillRect(-218,-278,6,7)
  // Return the Kerckhoff verge to lawn and fill the recessed South Mudd bed.
  c.fillStyle=colors['Lawn areas']
  c.fillRect(-232,60,10,11)
  // Follow the Wilson bend through the south lawn to the gate.
  c.beginPath()
  c.moveTo(-237,42)
  c.bezierCurveTo(-235.9,49,-233.6,51.1,-227,59.4)
  c.quadraticCurveTo(-223.8,63.4,-224,68)
  c.lineTo(-224.13,74.73)
  c.strokeStyle=atlas?'#fff9e9':colors.Path
  c.lineWidth=2.6
  c.stroke()
  // Close the spur into the side of the Noyes landing.
  c.fillStyle=colors['Planting beds']
  c.beginPath()
  c.moveTo(-145.32,-44.4)
  c.lineTo(-136.9,-40.9)
  c.lineTo(-137.9,-38.5)
  c.lineTo(-145.32,-39.7)
  c.fill()
  c.fillStyle=colors['Raised planters']
  c.fillRect(-223.7,157.18,4,4.4)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  for(const rect of roadWalks)c.fillRect(...rect)
  // Dark asphalt between the bungalow and apartment court.
  if (!atlas) {
    c.fillStyle = '#56575b'
    c.fillRect(-289.14, -305.4, 28.37, 3.18)
  }
  // October 2026 west Wilson frontage. Mulch replaces lawn at 515,
  // and a narrow brick path meets the concrete sidewalk.
  if(!atlas){
    c.fillStyle='#ae9272'
    c.fillRect(-269.8,68.6,11.25,15.2)
    c.fillStyle='#9e5d46'
    c.fillRect(-274.4,75.95,16.22,1.47)
    c.fillStyle='#cb9071'
    for(let i=0;i<49;i++)c.fillRect(-274.28+i*.33,75.95,.052,1.47)
  }
  // Ground texture keeps the sand and its stone edging level with the plaza.
  c.fillRect(-236,-279,16,31)
  for(const [x,z] of wilsonPalms){
    c.fillStyle='#f4eee1'
    c.fillRect(x-1.65,z-1.65,3.3,3.3)
    c.fillStyle='#c3aa81'
    c.fillRect(x-1.37,z-1.37,2.74,2.74)
  }
  c.fillRect(-225,-97,9.2,4.4)
  // Expand the Wilson drop-off outside the surveyed planter rim.
  const island=data.surfaces.find(([k,p])=>k==='Raised planters' && p[0][0]===-229.73)
  if(island){
    c.save()
    c.beginPath()
    island[1].forEach(([x,z],i)=>i ? c.lineTo(x,z) : c.moveTo(x,z))
    c.closePath()
    c.lineWidth=8
    c.lineJoin='round'
    c.strokeStyle=atlas?'#fff9e9':colors.Path
    c.stroke()
    c.fillStyle=colors['Raised planters']
    c.fill()
    c.restore()
  }
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(-223.6,-113,8.1,5.7)
  c.fillStyle=colors['Lawn areas']
  for(const x of [-214,-175]) c.fillRect(x-1.7,-269.8,3.4,3.6)
  c.fillRect(-234.7,-244.1,17.5,13.2)
  // Fairchild east lawn. Follow the south rim before turning along the wall.
  c.fillStyle=colors['Lawn areas']
  c.fillRect(53,24,20,31)
  c.save()
  c.strokeStyle=atlas?'#fff9e9':colors.Path
  c.lineWidth=2.8
  c.lineJoin='round'
  c.beginPath()
  c.moveTo(76,39.3)
  c.lineTo(72,39.3)
  c.lineTo(69,51.8)
  c.lineTo(55.9,51.8)
  if(atlas) c.lineTo(55.9,39.27)
  c.moveTo(72,39.3)
  c.lineTo(69,26.65)
  c.lineTo(55.9,26.65)
  if(atlas) c.lineTo(55.9,39.27)
  c.stroke()
  c.restore()
  drivePaint(c)
  // Fill the gaps in the rose verges up to the mapped Holliston asphalt.
  c.fillStyle=colors['Lawn areas']
  for(const [a,b] of [[-89,-54],[-48,-32]]) {
    c.beginPath()
    for(const z of [a,b]) c.lineTo(231.6+(z+34.61)*1.52/213.74,z)
    c.lineTo(233.6,b)
    c.lineTo(233.6,a)
    c.fill()
  }
  // Close the cutouts in the Holliston and San Pasqual grass strips.
  // Keep both crosswalk landings clear across the full sidewalk width.
  c.fillRect(219.62,-28.1,3.15,2.22)
  c.fillRect(231.55,-29.3,2.14,3.42)
  fillRing([[229.94,-10.48],[231,-9.91],[234.6,-9.12],[235,-6.54],
    [232.03,-6.68],[229.91,-7.59]])
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(219.4,-25.88,3.55,3.16)
  c.fillRect(231.5,-25.88,3.55,3.16)

  // Fill the two dead ends beside Braun, leaving the through path open.
  function fillRing(points) {
    c.beginPath()
    for (const [x,z] of points) c.lineTo(x,z)
    c.closePath()
    c.fill()
  }
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  // Join the disconnected curb pads at Hill and San Pasqual.
  c.fillRect(355.5,-21.7,4.1,3.6)
  c.fillRect(359.5,-22.9,4.1,4.8)
  c.fillRect(359.7,-37.35,3.8,14.95)
  c.fillRect(-12.95,7.5,4.2,1.7) // North Dabney stair
  c.fillRect(-3.35,29.1,3.75,5.4) // Alumni Garden entrance landing
  c.fillRect(50.04,-112,2.31,5)
  c.fillRect(66.565,1.45,4.24,.45)
  c.fillRect(39,-98.96,2.45,1.71)
  c.fillRect(-169.4,-47.5,4,9.1)
  c.fillStyle = colors['Planting beds']
  fillRing([[-179,-34],[-174,-35.3],[-171,-36.5],[-169.7,-38],[-169.85,-44.6],[-179,-45]])
  fillRing([[-179,-50],[-168.1,-51.64],[-169.28,-54.17],[-170.45,-55.18],
    [-170.59,-59],[-179,-60]])

  // Carry the Michigan verges up to the curb on both sides.
  c.fillStyle = colors['City Green Space']
  fillRing([[-66,-275],[-64.21,-275],[-64.14,-270],[-66,-270]])
  fillRing([[-53.85,-281],[-52,-281],[-52,-268.6],[-53.74,-268.6]])

  // Wilson gate. Use the surveyed edging itself for each planting boundary.
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  c.fillRect(-224,113,8.9,17)
  c.fillRect(-224,108,4,6)
  c.fillRect(-234,130,14,31)
  for (const [kind,ring] of data.surfaces) {
    const [x,z] = ring[0]
    // Keep the curb and center crossing outside the two mulched beds.
    if (kind==='City Green Space' && (x===-238.16 && z===89.45 || x===-243.55 && z===124.74)) {
      c.fillStyle = atlas ? '#ab835d' : colors['Planting beds']
      fillRing(ring)
    }
    if (kind==='Lawn areas' && x===-229.67 && z===126.99 ||
        kind==='Raised planters' && x===-216.11 && z===162.91 ||
        kind==='Raised planters' && x===-182.07 && z===-74.21) {
      c.fillStyle = colors[kind]
      fillRing(ring)
    }
  }
  // The grass polygon above the basement light well extends east to
  // the roof outline. End it at the rail on the actual corner approach.
  c.fillStyle = atlas ? '#fff9e9' : colors.Path
  c.fillRect(-57.45,216.42,5.04,10.07)
  if (atlas) libraryPaving(c, true)
  if (atlas) crossingPaint(c)
  paintTennis(c, atlas)
  if (atlas) wilson(c, true)
  // The drive between Braun and the track changes to asphalt at
  // the gate. Keep the concrete at the pool crossing and farther west.
  for (const [kind, ring] of data.surfaces) {
    if (kind !== 'Driveway' || ring[0][0] !== -34.35 || ring[0][1] !== 457.59) continue
    c.save()
    c.beginPath()
    c.rect(-192.1, 450.3, 158.1, 10)
    c.clip()
    c.fillStyle = atlas ? colors.Driveway : '#767477'
    fillRing(ring)
    c.fillStyle = atlas ? '#fff9e9' : '#cec9bc'
    c.fillRect(-152.2, 451.6, 4.85, 7.86)
    c.restore()
  }
  // Facilities maps the whole running surface as one path outline. Colour
  // it with the track so no paving shows at the shoulders of each curve.
  c.fillStyle = trackColor
  for (const [kind, ring] of data.surfaces)
    if (kind === 'Path' && ring[0][0] === -37.03 && ring[0][1] === 474.53) fillRing(ring)
  track(c, false)
  if (atlas) track(c, true)
  // The Facilities path reaches the Alumni wall. The planted margin
  // inside its outline opens onto the walk at the two pool gates.
  c.fillStyle=colors['Planting beds']
  c.fillRect(-168.66,413.89,50.39,1.04)
  c.fillRect(-115.84,413.89,6.34,1.13)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  for(const x of [-170.7,-117.04]) c.fillRect(x-.94,413.62,1.88,1.47)
  // The circular bed has a brick apron and a narrow band across the walk.
  if (atlas) {
    c.save()
    const [x, z] = gymPoint(0, bedDepth)
    c.strokeStyle = '#a67357'
    for (const [r, w] of [
      [6.32, 0.46],
      [2.44, 1.31],
    ]) {
      c.lineWidth = w
      c.beginPath()
      c.arc(x, z, r, 0, Math.PI * 2)
      c.stroke()
    }
    c.restore()
  }
  // North Field is uniform turf. South Field's mowing bands come with the track.
  function pitch(x, z, angle, length, wide) {
    c.strokeStyle = '#fffdf0'
    c.lineWidth = 0.26
    c.save()
    c.translate(x, z)
    c.rotate(angle)
    pitchDetails(c, 0.22, length, wide)
    c.restore()
  }
  // Service lane markings between Watson and the 40-metre lab.
  c.fillStyle = '#c9c3b6'
  c.fillRect(136,-198,.72,38)
  c.fillStyle = '#dba749'
  for(let z=-156;z<-135;z+=1.25) {
    c.beginPath()
    c.moveTo(135,z)
    c.lineTo(137,z+1)
    c.strokeStyle = c.fillStyle
    c.lineWidth = .08
    c.stroke()
  }
  // Continuous concrete north of Beckman Institute.
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(-134,-220.6,15.1,12.7)
  c.fillRect(-128.6,-228.8,9.7,10)
  c.fillRect(-138,-222,4.1,10)
  // Keep the planting strip in front of the sign clear of paving.
  c.fillStyle=colors['Planting beds']
  c.fillRect(-102.3,-250.75,39.9,4.35)
  c.fillStyle=colors['Lawn areas']
  c.fillRect(-82.2,-253.5,3.15,10.08)
  c.fillStyle=atlas?'#fff9e9':colors.Path
  c.fillRect(-79.11,-253.5,2.12,4.3)
  c.fillRect(-79.11,-248.26,16.71,1.86)
  eastStairGrass(c, colors['Lawn areas'], colors['Planting beds'])
  // Restore the full planting island across the Avery arcade paving.
  c.fillStyle=colors['Planting beds']
  c.beginPath()
  c.roundRect(158.35,-268.1,10.5,2.95,.72)
  c.fill()
  // Paint just the stair footprints up to the brick, leaving the cross path open.
  for(const {x} of courtStairs){
    c.fillStyle=colors['Planting beds']
    c.fillRect(x-2.9,courtHead,5.8,courtFoot-courtHead)
    c.fillStyle=atlas?'#fff9e9':colors.Path
    c.fillRect(x-courtWidth/2,courtHead,courtWidth,courtFoot-courtHead+.15)
  }
  // Curve into the west Throop bridge along its deck axis.
  c.save()
  c.strokeStyle=atlas?'#fff9e9':colors.Path
  c.lineWidth=2.22
  c.beginPath()
  c.moveTo(-6.2,80.97)
  c.quadraticCurveTo(-2.79,80.83,-2.5,82)
  c.lineTo(-2.4,82.4)
  c.moveTo(-1.14,87.5)
  c.quadraticCurveTo(-.83,88.75,-1.11,91.58)
  c.stroke()
  c.restore()
  // The planting is seeded from this drawing, so the simulator lays the walk
  // afterwards. The atlas has no planting and takes it here.
  if (atlas) {
    athenaeumWalk(c, true)
    entrySurfaces(c, true, data)
  }
  diamond(c, false)
  if (atlas) diamond(c, true)
  for (const args of pitches) pitch(...args)
  c.restore()
}
