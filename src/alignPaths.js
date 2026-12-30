import { hallSteps, courtStairs, courtFoot } from './hallSteps'
import { stairAxis, stairHead, stairFoot } from './world/associatesPlan'

// Fit imported centerlines to the modeled walkable surfaces. Shared endpoints
// move together. These offsets are estimates, not surveyed coordinates.
const offsets = new Map()
function shift(x, z, u, v) {
  offsets.set(x + ',' + z, [u, v])
}

// Keep the descent to 076 between the handrails on the pond wall
// and the low court. Both landings share their endpoints with the steps.
shift(-47.78,-31.94,-51.54,-31.19)
shift(-64.18,-31.88,-60.33,-31.19)

// Carry the full bike lane beyond the northeast corner of the lily pond.
shift(31.28, -31.15, 32.53, -31.15)

// The imported line crossed the retaining wall west of the opening.
shift(10.12,14.75,stairAxis,stairHead)
shift(10.15,16.6,stairAxis,stairFoot)

// Use the south lane past both Broad center rails.
shift(-205.19,-206.57,-205.19,-205.32)
shift(-218.86,-206.66,-218.86,-205.32)
// Clear the Bridge pier at x -84.22 while staying on the paved crosswalk.
shift(-84.14,121.63,-83,121.63)
shift(-84.13,125.09,-83,125.09)
for(const s of courtStairs){
  shift(s.source,s.start,s.x,s.start)
  shift(s.end,130.88,s.x,courtFoot)
}
shift(-3.87,81.88,-2.5,82)
shift(-1.89,83.9,-2,84.02)
shift(-1.27,86,-1.06,87.82)

// Del Mar sidewalk past the raised Chen garden wall.
shift(-233.07, -349.25, -233.07, -350.15)

// Pool fence, reflecting pool coping and Kerckhoff's covered gallery.
shift(-170.49, 412.99, -170.49, 412.1)
shift(-32.93, 100.55, -32.5, 101.8)
shift(-55.8, 100.43, -55.8, 101.8)
shift(-65.08, 100.58, -65.08, 101.2)
shift(-65.49, 82.65, -65.49, 83)
// Enter the gallery to the east of the stair pier, then turn.
shift(-131.42, 75.39, -130.04, 75.85)
shift(-177.39, 75.15, -177.39, 75.85)
shift(-214.34, 74.95, -214.34, 75.85)
shift(-131.98, 87.28, -131.98, 89.1)
shift(-148.38, 87.47, -148.38, 89.1)
// Walk south of North Mudd, Spalding and east of Ginsburg.

shift(-183.49, 127.77, -183.49, 129.25)
shift(55.47, 20.1, 55.47, 21)
shift(70.85, 20.22, 70.85, 21)
shift(31.86, 151.9, 33.8, 151.9)
shift(32.63, 187.95, 33.8, 187.95)
// South Houses motor court, Athenaeum loop and Lot 11 north aisle.
shift(226.65, 171.63, 226.65, 173.6)
shift(208.44, 171.59, 208.44, 173.6)
shift(334.73, 154.31, 336.6, 154.31)
shift(335.71, 182.01, 336.6, 182.01)
shift(348.16, 182.9, 345.5, 182.9)
shift(347.98, 158.54, 345.5, 158.54)
shift(347.45, 156.56, 345.2, 156.56)
shift(346.26, 155.06, 345, 155.06)
shift(2.22, -257.03, 2.22, -258.5)
shift(-43.81, -256.79, -43.81, -258.5)
// Center both Institute walks between the pool coping and bench fronts.
shift(-57.92, -159.89, -57.92, -160.95)
shift(-101.72, -159.71, -101.72, -160.95)
shift(-101.59, -172.66, -101.59, -171.65)
shift(-57.83, -172.17, -57.83, -171.65)
// Throop Garden footbridge and two openings in the Browne terrace rail.
shift(14.59, 93.75, 15.5, 93.12)
shift(13.7, 92.59, 14.63, 91.92)
shift(12.93, 90.55, 13.4, 90.24)
shift(12.93, 88.83, 12.5, 89)
// Keep the shared Browne junction between the two rows of chairs.
shift(141.2, 14.83, 141.6, 12.97)
shift(144.48, 22.08, 141.6, 21.24)
shift(155.77, 23.37, 157.6, 21.24)
shift(143.49, 4.66, 141.5, 4.66)

shift(-84.26, 100.56, -84.26, 102.1)
shift(-89.38, 100.56, -89.38, 101.22)
shift(154.91, -7.7, 157.4, -7.7)
// Meet the cycleway south of the planted nose beside Hameetman.
shift(105.61, 38.72, 105.32, 41.73)
// Stop the spur facing the double doors, clear of the stair enclosure.
shift(113.46, 51.47, 112.5, 52.15)
// Leave space around the gym planter and the library light well.
shift(-186.32, 390.15, -191, 390.15)
shift(72.77, 47.86, 72.77, 52.6)
// Stay on the auditorium apron inside the four circular pads.
for (const [x, z] of [
  [-40.64, -182.61],
  [-42.2, -151.61],
  [-38.3, -147.07],
  [-7.87, -145.88],
  [-2.61, -151.06],
  [-3.59, -182.44],
]) {
  const scale = 23.4 / Math.hypot(x + 22, z + 165.6)
  shift(x, z, -22 + (x + 22) * scale, -165.6 + (z + 165.6) * scale)
}

// Follow the south edges of Watson and Resnick, the Fleming arcade
// and the west edge of the Athenaeum terrace.
shift(81.76, -129.26, 81.76, -128.2)
shift(-204.99, -79.36, -204.99, -77.4)
shift(-178, -79.37, -177, -77.4)
shift(166.95, 106.5, 166.95, 106.95)
shift(179.05, 106.35, 179.05, 106.95)
// Carry the public path through the openings in both vestibules.
shift(193.16, 106.64, 193.16, 107.19)
shift(241.04, 105.92, 241.04, 107.19)
shift(277.05, 46.68, 277.05, 43.8)
shift(297.58, 47.05, 280, 43.8)

shift(268.89, 7.32, 271.9, 7.32)
shift(270.5, 13.87, 272, 13.87)
shift(6.99, 152.19, 6.1, 152.19)
// South approach to the pavilion and the central mall arches.
const dabney = hallSteps.find(s => s.sourceZ !== undefined)
for (const x of [6.07, 12.58]) shift(x, dabney.sourceZ, x, dabney.z)
shift(-9.8, 59.42, -9.8, 61.9)
shift(-20.5, 59.56, -20.92, 61.9)
shift(-22.7, 54.95, -20.92, 55)
// The west stair arrives one bay in. The east–west path then runs just
// south of the piers, leaving enough of the landing for a bike to turn.
const galleryWalk = 57.55
shift(-40.24, 54.91, -40.22, galleryWalk)
shift(-44.26, 58.27, -44.26, galleryWalk)
shift(-55.93, 58.29, -55.93, galleryWalk)
shift(-97.72, 58.34, -97.72, galleryWalk)
// Leave the handlebars room to swing around both end piers.
shift(-102.81, 58.35, -102, 57.3)
shift(-102.73, 74.45, -102, 74.45)

// Follow the west bank around the upper pond.
shift(17.96, 79.34, 17.2, 79.34)
shift(18.03, 76.93, 16.45, 76.93)
shift(18.33, 74.93, 16.25, 74.93)
shift(19.12, 72.45, 16.9, 72.45)
shift(20.23, 70.87, 18.4, 70.87)
shift(21.33, 70.23, 20.7, 69.55)
shift(23.35, 69.82, 23.35, 69.2)
shift(24.9, 70.03, 25.3, 69.3)
shift(26.56, 70.75, 27, 70.2)
shift(27.64, 72.26, 28.45, 71.65)
// Terminate the two entrance spurs outside the garage and Gates Annex.
shift(248.32, -196.26, 245.7, -196.26)
shift(-74.59, 42.14, -76.47, 39.42)
// Through Ricketts, take the southern half of the paired arches to the lawn.
shift(254.87, 105.71, 254.87, 107.19)
shift(268.7, 105.5, 268.7, 107.62)
// The entrance to the return lies between the two columns southwest
// of the lawn tree. Rejoin the original east path through the opening.
shift(268.68, 133.32, 267.14, 133.32)
shift(268.68, 136.38, 267.14, 136.56)
// Sidewalk setbacks along the perimeter blocks.
shift(-304.95, -200.14, -304.95, -201.55)
shift(-259.8, -200.55, -259.8, -201.85)
shift(354.99, -467.88, 354.99, -466.5)
shift(304.43, -452.94, 304.43, -451.55)
shift(236.01, -433.06, 236.01, -431.7)
shift(233.93, -408.36, 233.93, -409.8)
shift(352.4, -443.34, 352.4, -444.8)

export function alignPaths(paths) {
  return paths.map(([line, ...meta]) => {
    const points = line.map((p) => offsets.get(p.join(',')) ?? p)
    if (line[0][0]===10.12 && line[0][1]===14.75 && line[1]?.[1]===3.47)
      points.splice(1,0,[stairAxis,6.9])
    // Follow each flight through the two rails, then turn into the
    // portico. Keep the southern stair spur ending at its own riser.
    if (line[3]?.[0] === -65.49 && line[3][1] === 82.65)
      points.splice(3, 0, [-58, 83])
    if (line[3]?.[0] === -65.08 && line[3][1] === 100.58)
      points.splice(3, 0, [-62.5, 101.7])
    if (line.length === 3 && line[1][0] === -84.26 && line[1][1] === 100.56)
      points[1] = [-84.26, 101.25]
    // Keep the cycleway junction. Let the walker turn on concrete
    // a metre before the west edge of the Gates Annex planting.
    if (line.length === 2 && line[0][0] === -74.7 && line[0][1] === 9.78 &&
        line[1][0] === -112.48 && line[1][1] === 9.76) {
      const [[x,z],[u,v]] = points
      points.splice(1, 0, [-80.5, z + (v-z)*(-80.5-x)/(u-x)])
    }
    // Use the short concrete link through the Wilson median. The two
    // road junctions are south of the opening between the agaves.
    if (line[0][0] === -234.03 && line[0][1] === 91.32 && line[1]?.[0] === -249.79)
      points.splice(1, 0, [-238.16,90.21], [-246.24,90.21])
    // Take the paved turn north of the two Moore Walk planters.
    if (line[1]?.[0] === 61.75 && line[1][1] === -276.46)
      points.splice(1, 1, [61.24, -276.36], [70.1, -276.36])
    if (line[0][0] === -36.74 && line[0][1] === -31.97)
      points.splice(1,0,[-44.03,-31.19])
    if (line[0][0] === -64.18 && line[0][1] === -31.88)
      points.splice(1,0,[-67.1,-31.19])
    if (line[0][0] === 254.87 && line[0][1] === 105.71)
      points.splice(1,0,[261,107.19],[263,107.62])
    // The pool-to-field line cut through the raised circular bed. Follow
    // the public aisle between the door mats and its inner brick apron.
    if (line[3]?.[0] === -170.49 && line[4]?.[0] === -186.32) {
      points.splice(
        4,
        0,
        [-176.53, 410.73],
        [-178.99, 408.73],
        [-181.33, 405.48],
        [-183.14, 401.89],
        [-184.3, 397.9],
        [-185.78, 394.11],
      )
    }
    // Two lanes on Wilson descend to the closed gate. Leave room for a
    // bike's front wheel when used as an internal path endpoint.
    if (line[0][0] === -245.62 && line[0][1] === 349.72) {
      meta[0] = 8.7
      points[points.length - 1] = [-276.23, 350.1]
    }
    if (line.at(-1)[0] === -74.59 && line.at(-1)[1] === 42.14)
      points.splice(2, 0, [-76.47, 33.4])
    // Pass outside the straight return of the dining court planter.
    if (line[0][0] === 112.29 && line[1][0] === 141.2)
      points.splice(1, 0, [135.6, 11.02], [137.5, 12.97])
    if (line[0][0] === 105.61 && line[0][1] === 38.72 && line[1]?.[0] === 76.54) {
      points.splice(1, 0, [102.18,42.05], [100.72,41.96], [99.55,41.34],
        [98.5,40.67], [97.38,39.64], [96.25,39.19], [94.2,38.91], [86,39.08])
    }
    // The west end of the Hameetman walk skirts the upper landing.
    if (line[0][0] === 144.48 && line[1][0] === 106.97)
      points.splice(1, 0, [116.32, 21.08])
    // The path into Avery turns between the patio tables.
    if (line[0][0] === 156.44 && line[0][1] === -261.03)
      points.splice(2, 0, [156.46, -278.72], [153.45, -281.42])
    if (line.length === 6 && line[0][0] === -146.04 && line[0][1] === 124.23) {
      points.splice(4,0,[-170,129.25])
      points.splice(1,0,[-146.1,126]) // Turn on the landing before climbing Linde's ramp.
    }
    if (line.length === 10 && line[0][0] === -44.46 && line[0][1] === 199.01) points.splice(9,0,[-59,399.7])
    if (line[0][0] === 297.58 && line[0][1] === 47.05)
      points.splice(1, 0, [280, 72])
    if (line[0][0] === 277.05 && line[0][1] === 46.68)
      points.splice(2, 0, [310, 43.8])
    // Stay on the through walk past the Parsons-Gates terrace before
    // turning toward the covered passage at the south end.
    if (line[0][0] === -40.99 && line[0][1] === 1 && line[1][0] === -40.24)
      points.splice(1, 0, [-40.5, 45])
    if (line[0][0] === -22.7 && line[0][1] === 54.95 && line[1]?.[0] === -40.24)
      points.splice(1, 0, [-20.92, galleryWalk])
    // The raised walk at Jorgensen must clear the ends of both parapets.
    if (line[0][0] === 150.17 && line[0][1] === -19.34)
      points.splice(2, 0, [151, -75.5], [154, -75.5])
    return [points, ...meta]
  })
}

// Keep imported sidewalk and driveway centerlines off adjacent eaves.
// The narrow walkways at the west edge sit between paired buildings.
shift(-453.16,74.13,-453.16,75.14)
shift(-474.24,74.59,-474.24,75.14)
shift(-448.43,56.28,-448.43,57.1)
shift(-425.08,56.02,-425.08,57.1)
shift(-448.62,38.32,-448.62,38.88)
shift(-425.16,38.26,-425.16,38.88)
shift(-448.54,73.95,-448.54,75.1)
shift(-425.1,74.23,-425.1,75.1)
shift(-439.08,92.08,-437.8,93.4)
shift(-439.17,111.48,-437.8,111.48)
shift(-439.2,114.45,-437.8,113.1)
shift(-430.17,114.68,-431.6,113.1)
shift(-430.21,92.09,-431.6,93.4)
shift(-431.24,92.09,-432.1,93.4)
shift(-432.44,92.09,-433,93.4)
shift(81.18,-451.73,81.18,-450.7)
shift(143.4,-452.74,143.4,-451.3)
shift(80.87,-483.27,80.87,-482.4)
shift(95.56,-483.44,95.56,-482.4)
shift(112.36,-483.51,112.36,-482.4)
shift(-446.52,-144.59,-446.52,-143.2)
shift(-499.55,-143.55,-499.55,-143.2)
shift(-239.92,-568.6,-239.92,-569.8)
shift(-180.45,-568.36,-180.45,-569.8)

// Approach the two recessed lab corners and the north lane at P3.
shift(-156.13,125.99,-156.13,126)
shift(-156.2,126.84,-156.2,126.65)
shift(-166.91,127.89,-166.91,126.7)
shift(-107.87,58.23,-107.87,57.6)
shift(-99.07,403.02,-99.07,399.7)
