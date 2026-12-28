import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { stepIndex } from '../src/stairs'
import { Batch } from '../src/build'
import { details, signSize } from '../src/campus'

const data = JSON.parse(readFileSync('public/data/campus.json'))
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
          if (key === 'fillText') painted.push({ canvas, font: target.font, args, sx: target.sx, sy: target.sy })
          return { addColorStop() {}, width: 0, data: new Uint8ClampedArray(4) }
        },
      })
      return Object.assign(canvas, { getContext: () => context })
    },
  })
})
afterAll(() => vi.unstubAllGlobals())

// Every campus sign is a plane with its own painted canvas. The Baxter, Ramo
// and Caltech Hall nameplates have painters of their own.
const elsewhere = /BAXTER|C A L T E C H|Ramo/
function signs() {
  painted.length = 0
  const scene = new T.Scene()
  // Furniture and contacts are recorded elsewhere. Only the signs matter here.
  const steps = {
    ...stepIndex(),
    bench() {},
    contacts: { box() {}, circle() {}, wall() {} },
    chairs: [],
    shrubs: [],
    blooms: [],
  }
  details(scene, new Batch(steps, []), () => 0, data, new Batch(steps, []))
  const theirs = new Set(painted.filter((p) => elsewhere.test(p.args[0])).map((p) => p.canvas))
  const drawn = new Set(painted.map((p) => p.canvas).filter((c) => !theirs.has(c)))
  return scene.children.filter((m) => m.geometry?.type === 'PlaneGeometry' && drawn.has(m.material.map?.image))
}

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
  expect(painted.filter(p => p.args[0] === 'ANDREW & PEGGY CHERNG')).toHaveLength(1)
  const label = speed.material.map.image
  expect(painted.filter(p => p.canvas === label).map(({args}) => args[0])).toEqual(['SPEED','LIMIT','5','MPH'])
  for (const { canvas, font, sx, sy, args: [word, x, y, maxWidth] } of painted.filter((p) => all.some((m) => m.material.map.image === p.canvas))) {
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

test('the two portal inscriptions, Keck dedication and lab vinyl share one bounded sheet of text', () => {
  const all = signs()
  const merkin = painted.filter(p => p.args[0] === 'RICHARD N. MERKIN INSTITUTE')
  expect(merkin).toHaveLength(2)
  // Keep the separate Wilson sign. The south inscription has two rows.
  const sheet = merkin.find(p => all.every(m => m.material.map.image !== p.canvas))?.canvas
  expect(sheet).toBeDefined()
  expect(sheet.width * sheet.height).toBeLessThanOrEqual(2048*512)
  const rows = painted.filter(p => p.canvas === sheet)
  const newPlates = ['CRELLIN','CHURCH','1966']
  expect(rows.filter(p=>!newPlates.includes(p.args[0]))).toHaveLength(30)
  for (const mark of newPlates) expect(rows.filter(p=>p.args[0]===mark)).toHaveLength(1)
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
      'RONALD AND MAXINE LINDE','HALL OF MATHEMATICS','AND PHYSICS',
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
  const positions = painted.filter(({args:[text]}) => ['W. M. KECK','MOORE LABORATORY','ANDREW & PEGGY CHERNG'].includes(text))
  expect(positions).toHaveLength(4)
  for (const {canvas} of positions) {
    const plate = plates.find(m => m.material.map.image === canvas)
    expect(plate.material.depthWrite).toBe(false)
  }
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
