import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { stepIndex } from '../src/gameplay/stairs'
import { Batch } from '../src/engine/build'
import { roofSamples } from './roofSamples'
import { lindeInscription } from '../src/world/linde/lindeSigns'
import { details, signSize } from '../src/world/kit/campus'

const data = JSON.parse(readFileSync('public/data/campus.json'))
// This fixture uses a flat surface. Supply the same floor datum to
// the flag sheet and porch that placeBuilding provides in the game.
data.buildings.find(o=>o.code==='003').base=0
const painted = []
beforeAll(() => {
  vi.stubGlobal('document', {
    createElement: () => {
      const canvas = {}
      const context = new Proxy({}, {
        get: (target, key) => key in target ? target[key] : (...args) => {
          if (key === 'scale') {
            target.sx = (target.sx ?? 1) * args[0]
            target.sy = (target.sy ?? 1) * args[1]
          }
          if (key === 'fillText') painted.push({ canvas, font: target.font, args, sx: target.sx, sy: target.sy,
            fill: target.fillStyle, shadow: target.shadowOffsetY })
          return { addColorStop() {}, width: 0, data: new Uint8ClampedArray(4) }
        },
      })
      return Object.assign(canvas, { getContext: () => context })
    },
  })
})
afterAll(() => vi.unstubAllGlobals())

// Measure standalone planes independently from the entrance atlas. Baxter, Ramo
// and Caltech Hall nameplates have painters of their own.
const elsewhere = /BAXTER|C A L T E C H|Ramo/
function signs(atlas = false, index = stepIndex()) {
  painted.length = 0
  const scene = new T.Scene()
  // Furniture and contacts are recorded elsewhere. Only the signs matter here.
  const steps = {
    ...index,
    bench() {},
    contacts: { box() {}, circle() {}, wall() {} },
    chairs: [],
    shrubs: [],
    blooms: [],
  }
  details(scene, new Batch(steps, []), () => 0, data, new Batch(steps, []))
  for(const mesh of scene.children) {
    const sphere=mesh.geometry?.boundingSphere
    if(sphere) expect(Number.isFinite(sphere.radius),mesh.name).toBe(true)
  }
  if (atlas) return scene.getObjectByName('Entrance lettering')
  const theirs = new Set(painted.filter((p) => elsewhere.test(p.args[0])).map((p) => p.canvas))
  const drawn = new Set(painted.map((p) => p.canvas).filter((c) => !theirs.has(c)))
  return scene.children.filter((m) => m.geometry?.type === 'PlaneGeometry' && drawn.has(m.material.map?.image))
}

test('Linde Center faces California Boulevard on a compact solid marker outside the footway',()=>{
  const index=stepIndex(), all=signs(false,index)
  const lines=painted.filter(p=>p.args[0].endsWith('MAXINE LINDE') && p.args[0].startsWith('THE ') ||
    p.args[0]==='CENTER FOR GLOBAL ENVIRONMENTAL SCIENCE')
  expect(lines).toHaveLength(2)
  expect(lines[0].canvas).toBe(lines[1].canvas)
  const panels = all.filter(m=>m.material.map.image===lines[0].canvas)
  expect(panels).toHaveLength(1)
  const m=panels[0],{x,y,z}=m.position
  expect(m.rotation.y).toBe(0)
  expect(m.geometry.parameters.width).toBeLessThan(2.6)
  expect(m.geometry.parameters.width).toBeGreaterThan(1.9)
  expect(y).toBeGreaterThan(.8)
  expect(y).toBeLessThan(1.16)
  expect(z).toBeLessThan(186)
  expect(z).toBeGreaterThan(184.5)
  const {hits}=index.solids
  expect(hits(x,z-.086,.02,.02,.18)).toBe(true)
  expect(hits(x,z-.086,.02,.78,1.05)).toBe(true)
  expect(hits(x,z-.086,.02,1.59,1.77)).toBe(false)
  for (const u of [x-1.7,x,x+1.7]) expect(hits(u,187.3,.66,-.5,2)).toBe(false)
})

test('Linde Laboratory shares its three-line entry type on the north and east walls',()=>{
  // Verify actual engraved geometry and both depth offsets in lindeArrival.
  expect(lindeInscription).toEqual([
    ['RONALD AND MAXINE',14,5,1.87],
    ['LINDE LABORATORY',6,5,1.72],
    ['FOR GLOBAL ENVIRONMENTAL SCIENCE',0,3,2.1],
  ])
  for (const [i,row] of lindeInscription.entries()) {
    if (i) expect(lindeInscription[i-1][1] - row[1] - row[2]).toBe(3)
  }
  signs()
  const words = new Set(painted.map(p=>p.args[0]))
  expect(lindeInscription.some(([word])=>words.has(word))).toBe(false)
})

test('Browne lettering is centred on the two north piers and stands close to the plaster',()=>{
  const all=signs()
  const browne=new Set(painted.filter(p=>['LEE F. BROWNE','DINING HALL'].includes(p.args[0])).map(p=>p.canvas))
  const near=all.filter(m=>browne.has(m.material.map.image))
  expect(near).toHaveLength(4)
  for(const m of near) {
    const corner=m.position.x<180
    const gap=(corner?-7.31:-7.97)-m.position.z
    expect(gap).toBeGreaterThan(.008)
    expect(gap).toBeLessThan(.032)
    expect(m.position.x).toBeCloseTo(corner?166.18:190.125,1)
    if(corner) expect(m.geometry.parameters.width).toBeGreaterThan(1.82)
  }
})

test('Wilson has freestanding Chen letters and a smaller Spalding plaque inside the wall ends', () => {
  const all = signs()
  const chen = all.find(m => m.name === 'Chen entrance inscription')
  const plaque = all.find(m => m.name === 'Spalding corner plaque')
  expect(chen).toBeDefined()
  expect(plaque).toBeDefined()
  // Dark bronze follows the incident light on the pale backing. Keeping
  // daylight ink at night would make the inscriptions brighter than stone.
  for (const plate of [chen,plaque]) {
    expect(plate.material.isMeshLambertMaterial).toBe(true)
    expect(plate.material.depthWrite).toBe(false)
    expect(plate.material.transparent).toBe(true)
  }
  expect(chen.position.x).toBeLessThan(-230.78)
  expect(chen.position.x).toBeGreaterThan(-230.83)
  expect(chen.position.z).toBeCloseTo(-343.32, 1)
  expect(chen.position.y).toBeCloseTo(1.34, 1)
  expect(chen.geometry.parameters.width).toBeLessThan(7.5)
  expect(plaque.position.x).toBeLessThan(-219.71)
  expect(plaque.position.z-plaque.geometry.parameters.width/2).toBeCloseTo(216.38,1)
  expect(plaque.geometry.parameters.width/plaque.geometry.parameters.height).toBeCloseTo(7.6, 0)
  for (const m of [chen, plaque]) {
    expect(m.rotation.y).toBe(-Math.PI/2)
    expect(m.material.depthWrite).toBe(false)
    expect(m.material.map.image.width).toBeGreaterThan(1200)
  }
})

test('flat facade labels use one quad and curved inscriptions retain their full profiles', () => {
  const all=signs()
  const curves=all.filter(({geometry})=>geometry.parameters.widthSegments>1)
  const titles=curves.map(m=>painted.find(p=>p.canvas===m.material.map.image).args[0])
  expect(titles.sort()).toEqual(['LIBRARY','RESNICK SUSTAINABILITY CENTER','SHERMAN FAIRCHILD'])
  for(const mesh of curves) {
    const p=mesh.geometry.attributes.position
    expect(p.count).toBe(98)
    if(mesh.position.x===0) {
      // The central letters must follow the curved facade, not the chord.
      const mid=(p.getZ(0)+p.getZ(48))*.5
      expect(Math.abs(p.getZ(24)-mid)).toBeGreaterThan(.2)
    } else {
      expect(mesh.position.x).toBeCloseTo(36.64,1)
      expect(p.getY(24)-p.getY(0)).toBeGreaterThan(.06)
    }
  }
  for(const mesh of all.filter(m=>!curves.includes(m))) {
    expect(mesh.geometry.index.count).toBe(6)
    expect(mesh.geometry.attributes.position.count).toBe(4)
  }
})

test('a sign texture follows the width of its sign, up to the old 1536', () => {
  expect(signSize(14.98, 0.54)).toEqual({ width: 1536, height: 55 })
  expect(signSize(2.48, 0.28)).toEqual({ width: 953, height: 107 })
  // The smallest plates are read from closest, and cost little.
  expect(signSize(0.668, 0.211)).toEqual({ width: 512, height: 162 })
  // A tall plate keeps the shape of the old 1536 by 512 canvas.
  expect(signSize(0.5, 1)).toEqual({ width: 512, height: 171 })
})

test('every campus sign is painted at its own size', () => {
  const all = signs()
  const density = 384, least = 512
  expect(all.length).toBeGreaterThan(80)
  for (const { geometry, material } of all) {
    const { width: w, height } = geometry.parameters
    const canvas = material.map.image
    expect(canvas).toMatchObject(signSize(w, height))
    expect(canvas.width).toBeLessThanOrEqual(Math.min(1536, Math.max(least, Math.ceil(w * density))))
  }
  // The lettering keeps its place and share of the canvas.
  const speed = all.find(m => m.geometry.parameters.width === .48 && m.geometry.parameters.height === .65)
  // Separate north sign at Keck and lettering applied to the east entrance.
  const cherng = painted.filter(p => p.args[0] === 'ANDREW & PEGGY CHERNG')
  expect(cherng).toHaveLength(2)
  const faces = all.filter(m => cherng.some(p => p.canvas === m.material.map.image))
  expect(faces).toHaveLength(1)
  expect(faces[0].position.x).toBeCloseTo(48.24)
  expect(faces[0].position.z).toBeCloseTo(-108.63 - .081)
  const label = speed.material.map.image
  expect(painted.filter(p => p.canvas === label).map(({args}) => args[0])).toEqual(['SPEED','LIMIT','5','MPH'])
  // Public parking plate at the south end of the tennis walk, facing north.
  const post = all.filter(m => m.geometry.parameters.width === .48 && m.geometry.parameters.height === 1.64)
  expect(post).toHaveLength(1)
  expect(post[0].position.x).toBeCloseTo(-51.85,2)
  expect(post[0].position.z).toBeCloseTo(393.55-.081,2)
  expect(post[0].rotation.y).toBeCloseTo(Math.PI)
  const garage = post[0].material.map.image
  const rows = [
    ['P',152,304,303,'bold 421px sans-serif'],
    ['Parking',283,499,308,'italic 80px sans-serif'],
    ['Garage',283,590,308,'italic 80px sans-serif'],
    ['3',209,687,95,'italic 88px sans-serif'],
    ['PAY STATION',240,1012,388,'bold 57px sans-serif'],
  ]
  expect(painted.filter(p=>p.canvas===garage).map(p=>[...p.args,p.font])).toEqual(rows)
  const chen = all.find(m=>m.name==='Chen entrance inscription').material.map.image
  const spalding = all.find(m=>m.name==='Spalding corner plaque').material.map.image
  const schlinger = painted.find(p=>p.args[0]==='WARREN AND KATHARINE SCHLINGER LABORATORY').canvas
  for (const { canvas, font, sx, sy, args: [word, x, y, maxWidth] } of painted.filter((p) => all.some((m) => m.material.map.image === p.canvas))) {
    if (word==='THE RONALD AND MAXINE LINDE' || word==='CENTER FOR GLOBAL ENVIRONMENTAL SCIENCE') {
      const main=word.startsWith('THE ')
      expect(x).toBe(canvas.width/2)
      expect(y).toBeCloseTo(canvas.height*(main ? .46 : .79))
      expect(maxWidth).toBeCloseTo(canvas.width*(main ? .962 : .95))
      expect(font).toBe((main?'700 ':'600 ')+Math.round((main ? .31 : .225)*canvas.height*100/72)+
        'px "Helvetica Neue", Arial, sans-serif')
      continue
    }
    if (canvas === chen) {
      expect(word).toBe('CALIFORNIA INSTITUTE OF TECHNOLOGY')
      expect([x,y,maxWidth]).toEqual([canvas.width/2,canvas.height/2,canvas.width*.96])
      expect(font).toBe('600 ' + Math.round(canvas.height*.7) + 'px sans-serif')
      continue
    }
    if (canvas === spalding) {
      expect(word).toBe('California Institute of Technology')
      expect([x,y,maxWidth]).toEqual([canvas.width*.545,canvas.height*.51,canvas.width*.864])
      expect(font).toBe(Math.round(canvas.height*.458) + 'px sans-serif')
      continue
    }
    if (canvas === schlinger) {
      // The name wall sets one row from the left and one from the right.
      const name = word.startsWith('WARREN')
      expect(x).toBeCloseTo(canvas.width * (name ? .025 : .975))
      expect(y).toBeCloseTo(canvas.height * (name ? .34 : .73))
      expect(maxWidth).toBeCloseTo(canvas.width * (name ? .95 : .7))
      continue
    }
    if (canvas === garage) {
      expect(sx).toBeCloseTo(canvas.width/480,4)
      expect(sy).toBeCloseTo(canvas.height/1640,4)
      continue
    }
    if (canvas === label) {
      // Four centred rows in a common 1000-unit plate.
      expect(x * sx).toBeCloseTo(canvas.width / 2)
      expect(y * sy).toBeCloseTo(canvas.height * {SPEED:.16,LIMIT:.33,5:.6,MPH:.865}[word])
      expect(maxWidth * sx).toBeCloseTo(canvas.width * .81)
      expect(font).toBe('bold ' + (word === '5' ? 400 : 150) + 'px sans-serif')
      continue
    }
    expect(x).toBe(canvas.width / 2)
    expect(y).toBeCloseTo(canvas.height * 0.54)
    expect(maxWidth).toBeCloseTo(canvas.width * 0.9375)
    expect(font).toBe('bold ' + Math.round(0.61 * canvas.height) + 'px sans-serif')
  }
})

test('Hale lettering faces Beckman Mall on the north face of the plinth', () => {
  const rows = signs().filter(m => Math.abs(m.position.x+32.5)<.001 &&
    m.position.z > 54.62 && m.position.z < 54.74)
  expect(rows).toHaveLength(2)
  const labels = rows.map(m => painted.find(p => p.canvas === m.material.map.image).args[0])
  expect(labels).toEqual(['George Ellery Hale','1868 – 1938'])
  expect(rows[0].position.y).toBeGreaterThan(rows[1].position.y)
  for (const m of rows) {
    expect(m.rotation.y).toBeCloseTo(Math.PI)
    expect(m.geometry.parameters.width).toBeLessThan(.61)
    expect(m.material.depthWrite).toBe(false)
  }
})

test('the two raised rows sit above the main Gates doors and retain their own soft shadow', () => {
  const all = signs()
  const {wall,o} = roofSamples('044')
  const plaster = []
  for(let i=0; i<wall.count; i++){
    const x=wall.p[i*3], y=wall.p[i*3+1]-o.base
    if (Math.abs(x-57.11)<1.04 && Math.abs(y-3.48)<.001) plaster.push(wall.p[i*3+2])
  }
  expect(plaster.length).toBeGreaterThan(1)
  const panels = all.filter(m => Math.abs(m.position.x - 57.11) < .03 &&
    m.position.z > 75.3 && m.position.z < 75.5)
  for (const panel of panels) {
    const relief = panel.position.z - Math.max(...plaster)
    expect(relief).toBeGreaterThan(.015)
    expect(relief).toBeLessThan(.019)
  }
  const rows = panels.map(m => painted.find(p => p.canvas === m.material.map.image))
  expect(rows.map(p => p.args[0])).toEqual(['GATES · THOMAS','LABORATORY OF ENGINEERING'])
  for (const p of rows) {
    expect(p.shadow).toBeGreaterThan(0)
    expect(p.fill.addColorStop).toBeTypeOf('function')
  }
})

test('the two portal inscriptions, Keck dedication and lab vinyl share one bounded sheet of text', () => {
  const all = signs()
  const merkin = painted.filter(p => p.args[0] === 'RICHARD N. MERKIN INSTITUTE')
  expect(merkin).toHaveLength(2)
  // Keep the separate Wilson sign. The south inscription has two rows.
  const sheet = merkin.find(p => all.every(m => m.material.map.image !== p.canvas))?.canvas
  expect(sheet).toBeDefined()
  expect(sheet.width * sheet.height).toBeLessThanOrEqual(2048*512)
  const rows = painted.filter(p => p.canvas === sheet)
  const newPlates = ['CRELLIN','CHURCH','1966', 'ANDREW & PEGGY CHERNG', 'DEPARTMENT OF',
    'MEDICAL ENGINEERING', 'GATES · THOMAS', 'LABORATORY OF ENGINEERING',
    'FLEMING', 'HOVSE', '1931', 'RICKETTS HOVSE', 'DABNEY HALL', 'OF THE HUMANITIES',
    'WILLIAM G KERCKHOFF', 'LABORATORIES OF THE', 'BIOLOGICAL SCIENCES',
    'THROOP MEMORIAL GARDEN','NORMAN BRIDGE','LABORATORY OF PHYSICS','1920']
  // The north Linde plaque repeats all three lines of the west inscription.
  const linde = ['RONALD AND MAXINE LINDE','HALL OF MATHEMATICS','AND PHYSICS']
  const historic = rows.filter(p => !newPlates.includes(p.args[0]) && !linde.includes(p.args[0]) && !karman.includes(p.args[0]))
  expect(historic).toHaveLength(27)
  for (const text of linde) {
    const copies = rows.filter(p => p.args[0] === text)
    expect(copies).toHaveLength(2)
    expect(copies[0].args[1]).not.toBe(copies[1].args[1])
  }
  for (const mark of newPlates) expect(rows.filter(p=>p.args[0]===mark)).toHaveLength(1)
  for (const mark of karman) expect(rows.filter(p=>p.args[0]===mark)).toHaveLength(1)
  expect(rows.filter(p=>p.args[0]==='WARREN AND KATHARINE SCHLINGER LABORATORY FOR CHEMISTRY AND CHEMICAL ENGINEERING')).toHaveLength(1)
  // Two separate Steele Lab plaques. No leftover canvas facing the lawn.
  for(const name of ['HARRY G. STEELE','ELECTRICAL SCIENCES']) {
    expect(rows.filter(p=>p.args[0]===name)).toHaveLength(2)
    expect(painted.filter(p=>p.args[0]===name)).toHaveLength(2)
  }
  for(const name of ['LABORATORY OF','LABORATORY','OF'])
    expect(rows.filter(p=>p.args[0]===name)).toHaveLength(1)
  expect(rows.find(p=>p.args[0]==='STEELE HOUSE').font).toBe('bold 57px sans-serif')
  expect(rows.find(p=>p.args[0]==='CENTRAL').font).toBe('bold 35px sans-serif')
  for (const expected of ['DANIEL GUGGENHEIM', 'FOR TRANSLATIONAL RESEARCH',
      'RESNICK','INSTITUTE','LIQUID','ALLIANCE',
      'THE KECK CENTER','IN HONOR OF W.M. KECK JR.',
      'STEELE HOUSE','CENTRAL','ENGINEERING','SERVICES','367','Caltech'])
    expect(rows.filter(p => p.args[0] === expected)).toHaveLength(1)
  for (const {args:[,x,y,w]} of rows) {
    expect(x).toBeGreaterThan(0)
    expect(x).toBeLessThan(sheet.width)
    expect(y).toBeGreaterThan(0)
    expect(y).toBeLessThan(sheet.height)
    expect(w).toBeGreaterThan(0)
    expect(w).toBeLessThan(sheet.width)
  }
})

test('the Annenberg inscription spans the two north doors including the technology name', () => {
  const all = signs()
  const line = painted.find(p => p.args[0] ===
    'WALTER AND LEONORE ANNENBERG CENTER FOR INFORMATION SCIENCE AND TECHNOLOGY')
  expect(line).toBeDefined()
  const sign = all.find(m => m.material.map.image === line.canvas)
  expect(sign.geometry.parameters.width).toBeGreaterThan(18)
  expect(sign.position.x).toBeCloseTo(146.9)
  expect(sign.position.z).toBeLessThan(-244.02)
  expect(line.canvas.width*line.canvas.height).toBeLessThanOrEqual(1536*64)
})

test('pasted letters on a building do not emboss entire rectangular plaques in the depth buffer', () => {
  const plates = signs()
  const standalone = new Set(plates.map(m => m.material.map.image))
  const positions = painted.filter(p => standalone.has(p.canvas)).filter(({args:[text]}) => ['W. M. KECK','MOORE LABORATORY','ANDREW & PEGGY CHERNG'].includes(text))
  expect(positions).toHaveLength(4)
  for (const {canvas} of positions) {
    const plate = plates.find(m => m.material.map.image === canvas)
    expect(plate.material.depthWrite).toBe(false)
  }
})

const karman=['KARMAN LABORATORY','OF FLUID MECHANICS','AND JET PROPULSION',
  'CENTER FOR','AUTONOMOUS SYSTEMS AND TECHNOLOGIES']

test('the pond entrance has its own tablet and a separate CAST wall inscription',()=>{
  const sheet=signs(true).material.map.image
  const found=painted.filter(p=>p.canvas===sheet && karman.includes(p.args[0]))
  expect(found.map(p=>p.args[0])).toEqual(karman)
  expect(found[0].args[1]).toBe(found[2].args[1])
  expect(found[3].args[1]).toBe(found[4].args[1])
  expect(found[2].args[1]).not.toBe(found[3].args[1])
})

test('the entrance atlas cuts out its background on all inscriptions', () => {
  const atlas = signs(true)
  const texture = atlas.material.map.image
  expect(atlas.material.alphaTest).toBeGreaterThan(0)
  expect(atlas.material.alphaTest).toBeLessThan(.02)
  expect(atlas.material.depthWrite).toBe(false)
  expect(atlas.material.transparent).toBe(true)
  const rows = painted.filter(p => p.canvas === texture)
  expect(rows.filter(p => p.args[0] === 'DABNEY HALL')).toHaveLength(1)
  expect(rows.filter(p => p.args[0] === 'OF THE HUMANITIES')).toHaveLength(1)
  expect(painted.filter(p => p.args[0] === 'DABNEY HALL OF THE HUMANITIES')).toHaveLength(0)
  const bridge=['NORMAN BRIDGE','LABORATORY OF PHYSICS','1920']
  expect(rows.map(p => p.args[0]).filter(line => bridge.includes(line))).toEqual(bridge)
  const original=rows.filter(p=>!bridge.includes(p.args[0]))
  const previous=original.filter(p=>p.args[0]!=='THROOP MEMORIAL GARDEN')
  expect(previous).toHaveLength(55)
  expect(original).toHaveLength(56)
  expect(rows).toHaveLength(59)
  const biology = ['WILLIAM G KERCKHOFF', 'LABORATORIES OF THE', 'BIOLOGICAL SCIENCES']
  expect(rows.map(p => p.args[0]).filter(line => biology.includes(line))).toEqual(biology)
  const houses = rows.filter(p => ['FLEMING', 'HOVSE', '1931', 'RICKETTS HOVSE'].includes(p.args[0]))
  expect(houses.map(p => p.args[0])).toEqual(['FLEMING', 'HOVSE', '1931', 'RICKETTS HOVSE'])
  expect(rows.filter(p => p.args[0] === 'ANDREW & PEGGY CHERNG')).toHaveLength(1)
  // Avoid bleeding between neighboring rectangles, including the new smaller labels.
  const uv = atlas.geometry.getAttribute('uv')
  const rects = []
  for (let i = 0; i < uv.count; i += 4) {
    const l = uv.getX(i), r = uv.getX(i+2), b = uv.getY(i), t = uv.getY(i+2)
    expect(0 <= l && l < r && r <= 1 && 0 <= b && b < t && t <= 1).toBe(true)
    for (const q of rects) {
      const dx = Math.max(l-q.r, q.l-r) * texture.width
      const dy = Math.max(b-q.t, q.b-t) * texture.height
      expect(Math.max(dx,dy), `atlas rectangles ${q.index} and ${i/4}`).toBeGreaterThanOrEqual(2)
    }
    rects.push({l, r, b, t, index:i/4})
  }
  // The inclined Throop tablet occupies the strip below the Jorgensen
  // sidelights. Check every previous inscription and the new crop.
  const tablet=rects.filter(({l,r,b,t})=>l*texture.width===972 && r*texture.width===1390 &&
    (1-b)*texture.height===196 && (1-t)*texture.height===162)
  expect(tablet).toHaveLength(1)
  const bridgeCrop=rects.filter(({l,r,b,t})=>l*texture.width===1764 && r*texture.width===2040 &&
    (1-b)*texture.height===200 && (1-t)*texture.height===112)
  expect(bridgeCrop).toHaveLength(1)
  const older=rects.filter(r=>r!==bridgeCrop[0])
  expect(older.filter(r=>r!==tablet[0])).toHaveLength(30)
  expect(older).toHaveLength(31)
  expect(rects).toHaveLength(32)
})

test('Keck east lettering spans the black band and fits between its edges', () => {
  const plates = signs()
  const {canvas,font} = painted.find(p => p.args[0].startsWith('W M   K E C K'))
  const face = plates.find(m => m.material.map.image === canvas)
  const {width,height} = face.geometry.parameters
  const pixels = parseInt(font.split(' ')[1],10)
  const capHeight = .72 * pixels * height / canvas.height
  expect(face.position.toArray()).toEqual([expect.closeTo(60.481),expect.closeTo(3.158),expect.closeTo(-71.31)])
  expect(face.rotation.y).toBeCloseTo(Math.PI/2)
  expect(width).toBeCloseTo(12.6)
  // Approximate capital height for a 36 cm fascia.
  expect(capHeight).toBeGreaterThan(.18)
  expect(capHeight).toBeLessThan(.27)
  expect(face.material.depthWrite).toBe(false)
})

test('standalone lettering can fade to subpixel coverage in flight', () => {
  const plates = signs()
  for (const mesh of plates.filter(m=>m.material.transparent))
    expect(mesh.material.alphaTest).toBeLessThan(.02)
})
