import { groundPlan } from './covered'
import { deck as auditoriumDeck } from './beckman'
import { openWatson } from './watson'
import { openAvery } from './avery'
import { catsNumber, rooms as recRooms } from './housing'
import { bounds } from './geo'

// Use the entrance datum for buildings that straddle two grades.
export function placeBuilding(o, ground) {
  // Estimated roof and enclosure heights from the service drive doorways.
  // Two window bands and the tall screened level beneath the Braun eaves.
  if(o.code==='030A')o.h=3.45
  if(o.code==='096R')o.h=4.63
  if(o.code==='127'){
    o.house=o.name.includes('Tolman')
    o.h=o.house?4.56:7.35
  }
  if(o.code==='078')o.h=12.5
  if(o.code==='028')o.h=12.7
  if(o.code==='027A')o.h=.75
  if (o.code === '075') o.h = 13.15
  if (o.code === '069') o.h = 3.35
  if (o.code === '270') {
    const x = o.p[0][0]
    o.h = x === 130.76 ? 2.25 : 2.85
    // Leave the covered cart bay open between the wall and screen.
    if (x === 130.76 && o.p.length === 8) o.p = [
      [130.76,-161],o.p[1],o.p[2],o.p[3],...o.p.slice(4),[127.43,-157.07],[127.43,-161],
    ]
  }
  if (o.code === "095") {
    openWatson(o)
    o.h=9.65 // Two laboratory floors and a parapet, estimated from the courtyard.
  }
  if (o.code === '006') {
    o.p = [...o.p.slice(0,9), [-160.2,228.63], [-162,228.63], [-162,225.97],
      [-160.2,225.97], [-160.2,222.63]]
  }
  if (o.code === '052' && o.p.length === 32)
    o.p = [...o.p.slice(0,16), [185.99,-6.7],[166,-6.7],[166,-7.31],
      [163.9,-7.31],[163.9,-3.3],[160.5,-3.3],[160.5,-7.31],
      [158.65,-7.31],[158.65,.75],...o.p.slice(30)]
  if (o.code === '051') o.p = [[121.92,25.55],[113.67,25.55],...o.p.slice(2)]
  // Estimated shallower north bow, keeping the tie-ins to the long wall.
  if (o.code === '044') o.p = [...o.p.slice(0,4),
    [74.1,58.9],[72.4,57.8],[70.4,57.3],[66.5,57.3],
    [64.6,57.8],[63.5,58.9],...o.p.slice(10)]
  if (o.code === '099') openAvery(o)
  let [l, t, r, d] = (o.bounds = bounds(o.p)),
    x = (l + r) / 2,
    z = (t + d) / 2
  o.base = ground(x, z)
  if (o.code === '008') {
    o.name = 'Young Health Center'
    o.h = 3.55
    o.base = ground(26,244) + .22
  }
  if (o.code === '308') {
    o.name = 'Student Wellness North'
    o.h = 4.35
  }
  // Align the visible roof edges despite the slope between the labs.
  // Downs has a 7 cm cap above its roof and Synchrotron a 45.2 cm parapet.
  const downsHeight = 18.4
  if (o.code === '047') o.h = downsHeight
  if (o.code === '049') {
    const downsBase = ground(78.82, 167.935) // centre of the 047 bounds
    o.h = downsBase + downsHeight + .07 - o.base - .452
  }
  if(o.code==='127' && o.house)o.base=ground(-84,-247)+.62
  if(o.code==='078')o.base=ground(56.38,-71.31)
  if(o.code==='044')o.base=ground(57.11,75.85)
  // Kármán shares Guggenheim's three-storey roof datum on the pond side.
  if(o.code==='045'||o.code==='046'){
    o.base=ground(69.45,109.27)
    o.h=11.55
  }
  if(o.code==='050')o.base=ground(115.49,109.26)
  if(o.code==='041')o.base=ground(68.7,1.68)
  if (o.code === "096") o.stairBase = ground(-155.5,-222)
  // Chen spans a nearly six-metre drop from the plaza to the low side.
  o.foundationDepth = o.code === '018' ? 6.5 : 4
  o.cat = catsNumber(o.bounds)
  if (recRooms.includes(o.cat)) o.h = 4.28
  if (o.code === '091') o.base = auditoriumDeck - .11
  // Street-level estimates from the two rows of dorm windows and the single HR entrance.
  if(o.code==='088'||o.code==='089'){
    o.base=o.code==='088'?ground(268,-28.9)+.64:ground(298.8,-36.6)
    o.h=6.42
  }
  // One-story Bridge Annex shares the north arcade floor datum.
  if(o.code==='034'){o.base=.9;o.h=4.6}
  if(o.code==='094'){o.base=ground(195,-221)+.48;o.h=6.36}
  if(o.code==='085'){o.base=ground(204,-194);o.h=9.9}
  if(o.code==='082')o.h=4.54
  if(o.code==='084'){
    o.base=ground(213.1,-117.75)
    o.h=5.05
  }
  if (o.code === '086') o.base = ground(246, -93)
  if (o.code === '061') o.base = ground(321, 121)
  if (o.code === '006') o.base = ground(-160,227.3)
  if (o.code === '018') o.base = ground(-160, -271) - 0.09
  // Align the two portal thresholds with Olive Walk.
  if (o.code === '057') o.base = ground(199.14, 104.06)
  if (o.code === '059') o.base = ground(235.1, 104.25)
  if (o.code === '032') o.base = ground(-45, 92)
  if (o.code === '003') o.base = ground(-185, 407)
  if (o.code === '051') o.base = ground(118, 24)
  if (o.code === '019') o.base = 3.68
  if (o.code === '080') o.base = 0.015
  if (o.code === '038') {
    o.base = -.6
    o.h = 13.4 // Estimated from the east portal and cornice.
  }
  if (o.code === '383') o.base = ground(-88.66,-344.32)
  if (o.code === '037') o.base = 0.5
  if (o.code === '043') o.base = -1.93
  if (o.code === '029') o.base = ground(-175.58,8.07)
  if (o.code === '020') {
    o.base = ground(-104, -28)
    // Close Schlinger's southeast recess along the marked diagonal. Keep the
    // facet numbering used for the adjacent window and west entrance bays.
    o.p=[...o.p.slice(0,3),[-84.89,-39.67],[-84.035,-38.94],...o.p.slice(5)]
  }
  if (o.code === '016') o.base = ground(133, -217)
  if (o.code === '036') o.base = ground(9, 185)
  if (o.code === '031') o.h = 9.7
  if (o.code === '051') o.h = 10.6
  o.groundPlan = groundPlan(o)
  o.top =
    o.base +
    (/Beckman Auditorium/.test(o.name)
      ? 20.25
      : o.name === 'Caltech Hall'
        ? 40
        : o.h + 2)
  return [x, z]
}
