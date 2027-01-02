import { middleStep, spaldingDeck, spaldingEntry } from '../spalding/spaldingPlan'
import { armsDeck, armsPeak } from '../arms/armsRoof'
import { northScreen, serviceDoors } from '../other/synchrotronWing'
import { mooreDeck, moorePeak } from '../moore/mooreRoof'
import { towerTop } from '../bridge/bridgePlan'
import { residencePeak, residenceEquipment } from '../bechtel/bechtelRoofPlan'
import { engineeringRoof, westDeck as shopDeck } from '../engineering/engineeringPlan'
import { flightLabPlan } from '../galcit/flightLabPlan'
import { labNorth, northRoof } from '../north/northRoofs'
import { northWilsonPlan } from '../wilson/northWilson'
import { truss, westDeck, solarTop, panels } from '../holliston/hollistonDeck'
import { shopPlan } from '../shops/shopPlan'
import { muddPeak } from '../mudd/muddRoof'
import { utility } from '../wilson/utilityPlan'
import { halls, mallDeck } from '../baxter/mallDecks'
import { hall } from '../hall/hallPlan'
import { ramoFront, ramoStart } from '../baxter/ramoPlan'
import { institutePeak } from '../beckman/instituteRoof'
import { powellPeak, powellRim } from '../wilson/powellPlan'
import { downsPeak, surveyRows } from '../other/downsLevels'
import { highDeck, servicePeak } from '../chemistry/noyesLevels'
import { libraryPeak } from '../fairchild/fairchildRoof'
import { lowDeck, portal, porchX, signPier } from '../browne/brownePlan'
import { cahillEntry, cahillDeck } from '../cahill/cahillPlan'
import { groundPlan } from './covered'
import { drum, auditoriumTop } from '../beckman/auditoriumPlan'
import { openWatson } from '../watson/watson'
import { openAvery } from '../avery/avery'
import { catsNumber } from '../../map/housing'
import { wingPlan, deck as apartmentDeck, eave, fall, rim } from '../catalina/catalinaPlan'
import { bounds } from '../../gameplay/geo'
import { connectorPeak } from '../houses/blackerRoof'
import { fitzhughMain } from '../wilson/fitzhughGables'
import { hallDeck, hallPeak } from '../dabney/dabneyPlan'
import { services } from '../athenaeum/studentServicesPlan'
import { peak as firePeak } from '../north/fireRoof'
import contextRoofs from '../city/contextRoofs.json'

// Rounded roof-plane estimates, metres above each model's entrance datum.
// LA B23 returns are absolute heights. Subtract 231.98 m and the model base,
// and exclude known plant, PV and tree peaks (scripts/roof_survey.py).
const roofPlanes = {
  '021': 15.7, '022': 8.9, '026': 6.5, '030': 14.3,
  '031': 12.4, '033E': 13.2, '033W': 13.2, '037': 12.3, '075': 16.9,
  '088': 5.3, '089': 5.5, '273': 3.4, '276': 2.3, '375': 10.9, '400': 3,
}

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
  // The low California Blvd grade cuts through a third level at Dabney.
  // Its shared north wall should meet Fleming at about +6.3 m, rather
  // than dropping a full storey. Heights here stop at the eaves.
  if (o.code==='058') o.h=11.05
  if (o.code==='060') o.h=8.52
  if (['053','054','055'].includes(o.code)) o.h=6.85
  if(o.code==='027A')o.h=.75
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
  if (o.code === '052' && o.p.length === 32)
    o.p = [...o.p.slice(0,16), [185.99,-6.7],[signPier.right,-6.7],[signPier.right,-7.31],
      [porchX,-7.31],[porchX,-3.3],[160.5,-3.3],[160.5,-7.31],
      [158.65,-7.31],[158.65,.75],...o.p.slice(30)]
  if (o.code === '051') o.p = [[121.92,25.55],[113.67,25.55],...o.p.slice(2)]
  // Estimated shallower north bow, keeping the tie-ins to the long wall.
  if (o.code === '044') o.p = [...o.p.slice(0,4),
    [74.1,58.9],[72.4,57.8],[70.4,57.3],[66.5,57.3],
    [64.6,57.8],[63.5,58.9],...o.p.slice(10)]
  if (o.code === '099') openAvery(o)
  // Wilson South's mapped parcel includes the low driveway. LA B23
  // returns drop from the canopy to grade just south of z = -57.
  if (o.code === '124' && o.p.length === 6)
    o.p = [o.p[0], [-304.94, -57], [-266.84, -57], o.p[5]]
  if (o.code === '077' && o.p.length === 85)
    o.p = [...o.p.slice(0,ramoStart), ...ramoFront, ...o.p.slice(54)]
  // At 315 S Wilson the east projection is an open porch. Stop the
  // occupied footprint at the door so the four treads and landing work.
  if (o.code === '122' && o.p.length === 10)
    o.p = [...o.p.slice(2, 9), [-275.24, -290.69]]
  // The AWS rear wall stands short of the mapped outline. Move both rear
  // corners onto it, so the strip behind is open to walkers and flight.
  if (o.code === '143' && o.p.length === 10)
    o.p = [...o.p.slice(0, 4), [290.11, labNorth], [244.4, labNorth], ...o.p.slice(6)]
  let [l, t, r, d] = (o.bounds = bounds(o.p)),
    x = (l + r) / 2,
    z = (t + d) / 2
  o.base = ground(x, z)
  if (o.code === '052') {
    // Match the measured west terrace. The upper decks are separate.
    o.base = 0
    o.h = lowDeck
  }
  if (o.code === '008') {
    o.name = 'Young Health Center'
    o.h = 3.55
    o.base = ground(26,244) + .22
  }
  if (o.code === '308') {
    o.name = 'Student Wellness North'
    o.h = 4.35
  }
  // Keep the historic shared datum for the two buildings. The drawing
  // and flight code resolve the individual decks and parapets from survey.
  const downsHeight = 18.4
  if (o.code === '047') {
    o.h = downsHeight
    o.windowRows = surveyRows
  }
  if (o.code === '049') {
    o.serviceDoors = serviceDoors(ground)
    const downsBase = ground(78.82, 167.935) // centre of the 047 bounds
    o.h = downsBase + downsHeight + .07 - o.base - .452
  }
  if (o.code === '093') o.h = mooreDeck - o.base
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
  if (o.cat) {
    o.catalina = wingPlan(o)
    o.h = o.catalina.bays ? apartmentDeck : 2.74
  }
  if (o.code === '091') o.base = drum.deck - .11
  // Street-level estimates from the two rows of dorm windows and the single HR entrance.
  if(o.code==='088'||o.code==='089'){
    o.base=o.code==='088'?ground(268,-28.9)+.64:ground(298.8,-36.6)
  }
  // One-story Bridge Annex shares the north arcade floor datum.
  if(o.code==='034'){o.base=.9;o.h=4.6}
  if(o.code==='094'){o.base=ground(195,-221)+.48;o.h=6.36}
  if(o.code==='085'){o.base=ground(204,-194);o.h=shopDeck-o.base}
  if(o.code==='082')o.h=3.25
  if(o.code==='084'){
    o.base=ground(213.1,-117.75)
    o.h=5.05
  }
  if (o.code === '086') o.base = ground(246, -93)
  if (o.code === '061') o.base = ground(321, 121)
  if (o.code === '006') o.base = ground(spaldingEntry.x,spaldingEntry.z)
  if (o.code === '018') o.base = ground(-160, -271) - 0.09
  // Align the two portal thresholds with Olive Walk.
  if (o.code === '057') o.base = ground(199.14, 104.06)
  if (o.code === '059') o.base = ground(235.1, 104.25)
  if (o.code === '032') {
    o.base = ground(...hall.terrace)
    o.poolBase = ground(-45,92)
    o.h = hall.peak
  }
  // Set Cahill from the lobby slab, not the bottom of the sunken garden.
  if (o.code === '017') {
    o.base = cahillEntry.floor
    o.h = cahillDeck - o.base
  }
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
  if (roofPlanes[o.code]) o.h = roofPlanes[o.code]
  if (o.name === 'Caltech Postdoc Housing') o.h = 8.8
  // Ancillary structures sharing a code with the main house or workshop.
  if (o.code === '121' && l < -300) o.h = 2.9
  if (o.code === '065' && l < -300) o.h = t < 120 ? 2.7 : 3.6
  // One-storey office and consultation annex in the Facilities photos.
  if (o.code === '042') o.h = 3.74
  if (o.code === '071A') o.h = 3.35
  if (o.code === '063') o.h = 6.2
  if (o.code === '064') o.h = 6.48
  if (o.code === '065' && l > -300) {
    o.h = 7.34
    o.fitzhugh = fitzhughMain(o)
  }
  if (o.code === '135' && l < -300) o.h = 2.9
  if (o.code === '220' && t > -74 && r < 310) o.h = 2.6
  if (o.code === '304' && l < 60) o.h = 3
  if (o.code === '305' && l < 60) o.h = 2.9
  if (o.code === '067' && r < 315 && l > 304) o.h = 4.5
  // B23 medians above the common campus datum. The six Bungalow Court
  // cottages sit on two distinct terraces below the taller north end.
  if (o.code === '139' || o.code === '377' || (o.code === '434' && r < -290)) {
    const level = o.code === '377' ? 8.27 : o.code === '434' ? 6.84 :
      t < -57 ? 8.96 : t < -41 ? 6.22 : 5.91
    o.h = level - o.base
    // The Del Mar top is in shade in the 2024 aerial. Keep it subdued.
    o.membrane = o.code === '377' ? '#afa797' : '#d5d1c5'
  }
  // Flat outbuilding returns don't support the default cottage gable.
  o.flatRoof = !!o.membrane || ['042', '052', '375'].includes(o.code) || o.h <= 3 || (o.code === '067' && o.h === 4.5)
  // At Steele the south edge includes returns from the neighboring lab.
  // Use the height of the screens facing the alley.
  if (o.code === '274') o.h = 3
  if (o.code === '051') o.h = 10.6
  // Brown's low wing and Braun's flat roof, before the barrel and PV.
  if (o.code === '001') o.h = 3.36
  if (o.code === '003') o.h = 9.1
  // Roof returns here include the raised solar structures. Estimate
  // the deck datum separately, about 2.9 m below the median panel.
  if (o.code === '066') o.h = westDeck - o.base
  if (o.code === '123') o.h = 11.8
  if (o.code === '124') o.h = 10
  o.groundPlan = groundPlan(o)
  // Neighbouring lots can share a corner. Key by the whole bounding box.
  if (!o.code && !o.cat && !o.groundPlan) {
    const deck = contextRoofs[o.bounds.join(',')]
    if (deck) {
      o.h = deck
      o.surveyFlat = true
    }
  }
  o.top = o.code==='091' ? auditoriumTop(drum.x,drum.z) : o.base + (o.code === '032' ? hall.peak : o.h + 2)
  if (o.membrane) o.top = o.base + o.h + .09
  const lab = o.code==='085' ? engineeringRoof(o.p) : flightLabPlan(o)
  if (lab) {
    o.lab = lab
    o.top = lab.peak
  }
  if (o.code === '076' || o.code === '077') {
    o.mall = halls[o.code]
    o.h = mallDeck - o.base
    o.top = o.mall.peak
  }
  const shop=shopPlan(o)
  if(shop) {
    o.shop=shop
    o.h=shop.floor-o.base
    o.top=shop.peak
  }
  if (o.code === '006') {
    o.h = spaldingDeck-o.base
    o.top = middleStep.top
  }
  if (o.code === '005') {
    o.utility = utility
    o.h = utility.deck - o.base
    o.top = utility.peak
  }
  if (o.catalina) o.top = o.base + (o.catalina.bays ? eave + rim * fall : o.catalina.stack?.top ?? 5.64)
  if (o.code === '014') {
    // The survey footprint by itself describes the bare decks. Register
    // equipment and the flight ceiling together at the placed roof datum.
    o.equipment = residenceEquipment
    o.top = o.base + residencePeak
  }
  if (o.code === '025') {
    o.h = armsDeck - o.base
    o.top = armsPeak
  }
  if (o.code === '060') o.top = connectorPeak
  if (o.code === '086') o.top = services.peak
  if (o.code === '290') o.top = firePeak
  // Dabney's upper hall stands well above its mapped eaves. Walls and the
  // parapet follow the survey.
  if (o.code === '040') {
    o.h = hallDeck - o.base
    o.top = hallPeak
  }
  if (o.code === '021') o.top = muddPeak
  if (o.code === '033E') o.top = towerTop
  if (o.code === '049') o.top = northScreen
  if (o.code === '093') o.top = moorePeak
  if (o.code === '017') o.top = 15.1
  if (o.code === '052') o.top = portal
  if (o.code === '074') o.top = institutePeak
  if (o.code === '047') o.top = downsPeak
  // The tall block carries its surveyed deck on the same entrance datum.
  if (o.code === '072') {
    o.h = highDeck - o.base
    o.top = servicePeak
  }
  // Walls end at the raised frame around a sunken deck.
  if (o.code === '079') {
    o.h = powellRim - o.base
    o.top = powellPeak
  }
  if (o.code === '043') o.top = libraryPeak
  if (o.code === '001') o.top = o.base + 12.4
  if(o.code==='066'){
    o.truss=truss
    o.top=solarTop(panels.right)
  }
  if (['123', '124'].includes(o.code)) o.top = o.base + o.h + 3.4
  northWilsonPlan(o, ground)
  const roof = northRoof(o, ground)
  if (roof) {
    o.northRoof = roof
    o.top = roof.peak
    if (roof.bank) o.h = roof.bank.deck - o.base
  }
  return [x, z]
}
