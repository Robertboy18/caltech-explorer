import * as T from 'three'
import { dimAtNight } from '../../engine/lighting'
import { lindeFace, lindeSill, lindeAxis } from '../bridge/bridgePlan'
import { datedCorner } from '../hall/hallPlan'
import { keckPlaque } from '../keck/keckApproach'
import { houses } from '../houses/housePortals'
import { dabneyLettering } from '../dabney/dabneyEntrance'
import { kerckhoffEntryZ } from '../kerckhoff/kerckhoffPlan'
import { karmanInscription } from '../galcit/karman'
import { markerTitle } from '../throop/throopMarker'

// Entrance labels share one transparent sheet.
export function entranceLetters(scene, buildings, ground) {
  const map = document.createElement('canvas')
  map.width = 2048
  map.height = 512
  const ctx = map.getContext('2d')
  const vertices = [], uvs = [], indices = []
  function label(rect, point, width, height, yaw, rows, ink, align = 'center',
    font = align === 'center' ? 'serif' : 'sans-serif', weight = '', tilt = 0) {
    const [x, y, z] = point
    const [u, v, w, h] = rect
    const line = h / rows.length
    const offset = align === 'center' ? .5 : align === 'left' ? .03 : .97
    ctx.fillStyle = ink
    ctx.textBaseline = 'middle'
    ctx.textAlign = align
    ctx.font = weight + Math.round(.82 * line) + 'px ' + font
    rows.forEach((row, i) => ctx.fillText(row, u + w * offset, v + line * (i + .54), w * .94))
    const first = vertices.length / 3
    for (const [s, t] of [[0,0], [1,0], [1,1], [0,1]]) {
      const dx = (s - .5) * width, dy = (t - .5) * height
      const c = Math.cos(yaw), a = Math.sin(yaw), inset = dy * Math.sin(tilt)
      vertices.push(x + dx*c - inset*a, y + dy*Math.cos(tilt), z - dx*a - inset*c)
      uvs.push((u + s * w) / map.width, 1 - (v + (1 - t) * h) / map.height)
    }
    indices.push(first, first+1, first+2, first, first+2, first+3)
  }
  const base = (code,x,z) => buildings.find(o => o.code === code)?.base ?? ground(x,z)
  // East Bridge is set out from a fixed sill, independent of the sloping lawn.
  label([1764,112,276,88], [-45.604,4.015,146.22], 2.32,.59,Math.PI/2+.001667,
    ['NORMAN BRIDGE','LABORATORY OF PHYSICS','1920'], '#16130e', 'center', 'serif', 'bold ')
  // The lintels keep the Latin V. The simulation's conventional place
  // names stay unchanged. The three short lines fit beside the long one.
  const fleming = houses['057'], ricketts = houses['059']
  const plaque = (house, code, depth, height) => [house.center,
    base(code, house.center, house.face) + height, house.face - depth]
  for (const [u, w, row, y] of [
    [8, 192, 'FLEMING', 5.17],
    [214, 147, 'HOVSE', 4.93],
    [375, 116, '1931', 4.68],
  ]) label([u,194,w,52], plaque(fleming, '057', .413, y), w * .00352, .184, Math.PI,
    [row], '#483d32')
  label([503,202,224,36], plaque(ricketts, '059', .268, 4.573), 1.645, .255, Math.PI,
    ['RICKETTS HOVSE'], '#493d34')
  // North elevation, directly above Guggenheim's bronze leaves.
  label([8,8,715,176], [69.455,ground(69.45,109.27)+3.314,109.048], 2.413,.593,Math.PI,
    ['DANIEL GUGGENHEIM','GRADUATE SCHOOL','OF AERONAUTICS'], '#544639')
  // C45, 938 s. Cherng also appears on a different sign to the north.
  label([738,102,214,62], [58.005,base('078',56.38,-71.31)+1.51,-75.95], 1.85,.54,Math.PI/2,
    ['ANDREW & PEGGY CHERNG','DEPARTMENT OF','MEDICAL ENGINEERING'], '#eadccd')
  // B95 at 181 s shows a second inscription on the smaller stair.
  const gatesY = base('044',91.405,75.83)
  label([738,178,214,30], [93.925,gatesY+1.652,75.925], 1.64,.23,0,
    ['GATES · THOMAS'], '#584632','center','sans-serif','bold ')
  label([738,216,214,22], [93.925,gatesY+1.439,75.925], 1.64,.168,0,
    ['LABORATORY OF ENGINEERING'], '#584632','center','sans-serif','bold ')
  // South sidelights at Jorgensen. These predate the new Resnick Center.
  const y = base('080',131.78,-33) + 1.91
  label([968,8,386,143], [128.43,y,-33.019], 1.15,.425,0,
    ['RESNICK','SUSTAINABILITY','INSTITUTE'], '#f5f3ed', 'left')
  label([1366,8,386,143], [135.13,y,-33.019], 1.15,.425,0,
    ['LIQUID','SUNLIGHT','ALLIANCE'], '#f5f3ed', 'right')
  karmanInscription(base('046',38.15,141.265),label)
  markerTitle(ground,label)
  // The mall entrance at Kerckhoff is separate from the Wilson sign.
  const mall = base('027',-130,77.75)
  label([8,256,816,76], [-130.036,mall+4.68,77.834], 4.62,.43,.001258,
    ['RICHARD N. MERKIN INSTITUTE'], '#423c38')
  label([8,352,422,40], [-130.036,mall+4.41,77.834], 3.2,.30,.001258,
    ['FOR TRANSLATIONAL RESEARCH'], '#423c38')
  // Over the facing brick landing on Wilson, beneath the stone balcony.
  label([448,344,380,112], [-212.327,mall+3.57,kerckhoffEntryZ], 2.18,.736,-Math.PI/2,
    ['WILLIAM G KERCKHOFF','LABORATORIES OF THE','BIOLOGICAL SCIENCES'], '#263a34')
  const lindeName = ['RONALD AND MAXINE LINDE','HALL OF MATHEMATICS','AND PHYSICS']
  label([1080,256,464,124], [lindeFace-.081,lindeSill+4.02,lindeAxis], 2.12,.56,-Math.PI/2,
    lindeName, '#302a25', 'center', 'sans-serif', 'bold ')
  // North gallery, 709 s. Same line breaks in light type on bronze.
  label([742,8,208,80], [-1.39,ground(-2.705,127.01)+1.63,127.154], .60,.232,Math.PI,
    lindeName, '#f2e5cb', 'center', 'sans-serif', 'bold ')
  // The south courtyard has a second, freestanding Keck plaque.
  const { x, z, height } = keckPlaque
  const middle = ground(x,z) + height
  label([1560,232,472,65], [x,middle+.085,z+.042], 1.675,.214,0,
    ['THE KECK CENTER'], '#443d34', 'center', 'sans-serif')
  label([1560,313,472,47], [x,middle-.103,z+.042], 1.675,.142,0,
    ['IN HONOR OF W.M. KECK JR.'], '#443d34', 'center', 'sans-serif')
  // South Holliston, from the film at 316.7 and 321.5 seconds. Leave
  // enough gutter around the smaller lines for their distant mip levels.
  const dabney = dabneyLettering(ground)
  label([1144,384,286,51], dabney.point, 2.076, .376, dabney.yaw,
    ['DABNEY HALL', 'OF THE HUMANITIES'], '#514637')
  label([1144,440,392,69], [197.1,base('094',195,-221)+3.315,-225.17], 1.47,.24,Math.PI/2,
    ['STEELE HOUSE'], '#363632', 'center', 'sans-serif', 'bold ')
  label([1560,374,294,128], [206.712,3.85,-185.095], 2.06,.895,Math.PI/2,
    ['CENTRAL','ENGINEERING','SERVICES'], '#4b4740', 'right', 'sans-serif', 'bold ')
  label([1872,388,151,74], [203.93,3.85,-194.94], .68,.33,Math.PI/2,
    ['367'], '#4b4740', 'center', 'sans-serif')
  label([1872,473,151,30], [210.599,ground(210.5,-183.92)+.866,-183.92], .872,.173,Math.PI/2,
    ['Caltech'], '#fff7e4', 'center', 'sans-serif', 'bold ')
  // The west and southwest faces have different line breaks. The former
  // is under the canopy, the latter on the return south of the lawn.
  label([841,246,216,133], [92.697,2.34,-119.0], 1.21,.75,-Math.PI/2,
    ['HARRY G. STEELE','LABORATORY','OF','ELECTRICAL SCIENCES'], '#372c24', 'center', 'serif', 'bold ')
  label([860,394,261,109], [96.9,2.55,-78.677], 1.98,.826,.00169,
    ['HARRY G. STEELE','LABORATORY OF','ELECTRICAL SCIENCES'], '#432e25', 'center', 'serif', 'bold ')
  // Schlinger southeast. Printed on the member above the bridge.
  const angle = Math.atan2(6.3,1.6), a = Math.cos(angle), c = Math.sin(angle)
  label([8,466,816,27], [-86.49+2.98*a+.452*c,6.56,-33.37-2.98*c+.452*a],5.94,.196,angle,
    ['WARREN AND KATHARINE SCHLINGER LABORATORY FOR CHEMISTRY AND CHEMICAL ENGINEERING'],
    '#25313a','center','sans-serif','bold ')
  // The date on the polished return's south face, from the film at 1258.7 s.
  const {left, right, face} = datedCorner
  const yearX = (left + right) / 2
  label([1064,208,72,40], [yearX,base('032',yearX,face)+datedCorner.height,face+.012], .64,.355,0,
    ['1966'], '#cac8c1')
  // Calder bridge's north plaques, from the film at 839 s. Crellin is east.
  for (const [u, x, name] of [[1144,-109.36,'CRELLIN'], [1320,-116.16,'CHURCH']])
    label([u,208,168,40], [x,base('030',x,19.23)+1.8,19.225], .37,.088,Math.PI,
      [name], '#d8d2c2')
  const sheet = new T.CanvasTexture(map)
  sheet.colorSpace = T.SRGBColorSpace
  sheet.anisotropy = 4
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  const letters = new T.Mesh(geometry, dimAtNight(new T.MeshBasicMaterial({
    // Preserve partial stroke coverage as mip levels shrink. Transparent
    // atlas gutters must never write a rectangle into the depth buffer.
    map: sheet, transparent: true, alphaTest: 1 / 255, depthWrite: false,
  })))
  letters.name = 'Entrance lettering'
  scene.add(letters)
}
