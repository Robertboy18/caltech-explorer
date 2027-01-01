import { expect, test, vi } from 'vitest'
import { Scene } from 'three'
import { entranceLetters } from '../src/world/grounds/entranceLetters'
import { bridgeTower } from '../src/world/bridge/bridgeEntrance'
import { houses } from '../src/world/houses/housePortals'

test('the 1920 Bridge inscription faces the rose walk on the existing sheet', () => {
  const rows=[], scene=new Scene()
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({
    fillText(t,x,y){rows.push([t,x,y,this.font])},
  })})})
  try {
    entranceLetters(scene, [{code:'033E',base:-.076}], ()=>0)
  } finally { vi.unstubAllGlobals() }
  expect(scene.children).toHaveLength(1)
  const {position:p,uv}=scene.children[0].geometry.attributes
  const found=[]
  for (let i=0; i<p.count; i+=4) {
    if (Math.abs(p.getX(i)+45.61)>.02 || Math.abs(p.getZ(i)-146.22)>1.32) continue
    const l=uv.getX(i)*2048, r=uv.getX(i+2)*2048
    const t=(1-uv.getY(i+2))*512, b=(1-uv.getY(i))*512
    expect(p.getZ(i+1)).toBeLessThan(p.getZ(i))
    expect(p.getY(i)).toBeGreaterThan(3.62)
    expect(p.getY(i+2)).toBeLessThan(4.39)
    expect(p.getX(i)).toBeGreaterThan(-45.617)
    // Even the bottom of the date must clear the stone below it in the
    // upward view from a metre away. Check the entire lettering crop.
    const rise = (p.getY(i)-1.77) / (-44.6-p.getX(i))
    const lintels=[]
    bridgeTower({base:0,h:13.2},()=>{},(u,v,w,h,out,depth)=>{
      if (w > 2 && v > 3 && v < 3.68) lintels.push({front:-45.745+out+depth/2, top:v+h/2})
    })
    expect(lintels.length).toBeGreaterThanOrEqual(2)
    for(const {front,top} of lintels) expect(p.getY(i)-rise*(front-p.getX(i))).toBeGreaterThan(top)
    for(const [text,x,y,font] of rows.filter(([,x,y])=>x>=l&&x<r&&y>=t&&y<b)){
      expect(x).toBeCloseTo((l+r)/2)
      expect(font).toMatch(/px serif$/)
      found.push(text)
    }
  }
  expect(found).toEqual(['NORMAN BRIDGE','LABORATORY OF PHYSICS','1920'])
})

test('the Kerckhoff inscription faces Wilson on the same non-overlapping letter sheet',()=>{
  const scene=new Scene(), rows=[]
  vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText(t,x,y){rows.push([t,x,y])}})})})
  try {
    entranceLetters(scene,[{code:'027',base:1}],()=>0)
  } finally {vi.unstubAllGlobals()}
  expect(scene.children).toHaveLength(1)
  const {material,geometry}=scene.children[0]
  const {width,height}=material.map.image
  expect([width,height]).toEqual([2048,512])
  const {position:p,uv}=geometry.attributes, used=[]
  let words
  for(let i=0;i<p.count;i+=4){
    const l=width*uv.getX(i),r=width*uv.getX(i+2)
    const t=height*(1-uv.getY(i+2)),b=height*(1-uv.getY(i))
    expect(l>=0 && t>=0 && r<=width && b<=height).toBe(true)
    for(const [x,y,X,Y] of used)
      expect(x>=r+4 || X<=l-4 || y>=b+4 || Y<=t-4, [x,y,l,t].join()).toBe(true)
    used.push([l,t,r,b])
    if (Math.abs(p.getX(i)+212.3)<.18 && p.getY(i)>4 && Math.abs(p.getZ(i)-64.56)<2) {
      expect(p.getZ(i+1)).toBeGreaterThan(p.getZ(i))
      expect(p.getY(i+2)).toBeLessThan(5.16)
      // An oblique Wilson view must still see both ends of the top line
      // past either corbel. Keep a 16 cm return from the stone on each end.
      for(const j of [i,i+1]) expect(Math.abs(p.getZ(j)-64.56)).toBeLessThan(1.1)
      expect(p.getY(i+2)).toBeLessThan(4.948)
      words=rows.filter(([,x,y])=>l<=x && x<r && t<=y && y<b).map(([text])=>text)
    }
  }
  expect(words).toEqual(['WILLIAM G KERCKHOFF','LABORATORIES OF THE','BIOLOGICAL SCIENCES'])
})

test('the incised South House names share the lettering sheet and face Olive Walk', () => {
  const rows = []
  const ctx = { fillText(text) { rows.push([text, this.font, this.fillStyle]) } }
  const scene = new Scene()
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    entranceLetters(scene, [{ code: '057', base: -1 }, { code: '059', base: -2 }], () => 0)
  } finally {
    vi.unstubAllGlobals()
  }
  expect(scene.children).toHaveLength(1)
  for (const line of ['FLEMING', 'HOVSE', '1931', 'RICKETTS HOVSE']) {
    const found = rows.filter(([text]) => text === line)
    expect(found).toHaveLength(1)
    expect(found[0][1]).toMatch(/px serif$/)
  }
  const p = scene.children[0].geometry.getAttribute('position')
  for (const [code, base, heights, depth] of [
    ['057', -1, [5.17, 4.93, 4.68], .403],
    ['059', -2, [4.573], .258],
  ]) {
    const { center, face } = houses[code]
    const starts = Array.from({ length: p.count / 4 }, (_, j) => j * 4).filter(i =>
      Math.abs(p.getX(i) - center) < 1 && Math.abs(p.getZ(i) - face) < .6)
    expect(starts).toHaveLength(heights.length)
    for (const [row, i] of starts.entries()) {
      expect(p.getX(i)).toBeGreaterThan(p.getX(i + 1))
      expect((p.getX(i) + p.getX(i + 1)) / 2).toBeCloseTo(center, 4)
      expect((p.getY(i) + p.getY(i + 2)) / 2 - base).toBeCloseTo(heights[row], 2)
      expect(face - p.getZ(i)).toBeGreaterThan(depth + .005)
      expect(face - p.getZ(i)).toBeLessThan(depth + .017)
    }
  }
})

test('Cherng reads on the right wood flank and Gates beside the smaller stair', () => {
  const scene = new Scene()
  const rows = []
  const ctx = { fillText: (line, x, y) => rows.push([line, x, y]) }
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => ctx }) })
  try {
    entranceLetters(
      scene,
      [
        { code: '078', base: 3 },
        { code: '044', base: -1.311 },
      ],
      () => 0,
    )
  } finally {
    vi.unstubAllGlobals()
  }
  expect(scene.children).toHaveLength(1)
  const p = scene.children[0].geometry.getAttribute('position')
  const a = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)])
  const east = a.filter(
    ([x, y, z]) => x > 57.99 && x < 58.03 && z > -77.3 && z < -74.55 && y > 4.1 && y < 5.2,
  )
  const south = a.filter(
    ([x, y, z]) => x > 92.4 && x < 94.9 && z > 75.91 && z < 75.98 && y > -0.15 && y < 0.5,
  )
  expect(east).toHaveLength(4)
  expect(south).toHaveLength(8)
  expect(Math.min(...south.map(p=>p[0]))).toBeGreaterThan(91.405+1.49+.135)
  expect(south[0][1]).toBeGreaterThan(south[6][1])
  expect(east[0][2]).toBeGreaterThan(east[1][2])
  for (const i of [0, 4]) expect(south[i][0]).toBeLessThan(south[i + 1][0])
  for (const sign of [
    ['ANDREW & PEGGY CHERNG', 'DEPARTMENT OF', 'MEDICAL ENGINEERING'],
    ['GATES · THOMAS', 'LABORATORY OF ENGINEERING'],
  ]) {
    const cursors = sign.map((t) => rows.find(([s]) => t === s))
    for (const row of cursors) expect(row).toBeDefined()
    for (let i = 1; i < cursors.length; i++) {
      expect(cursors[i][1]).toBeCloseTo(cursors[0][1])
      expect(cursors[i][2]).toBeGreaterThan(cursors[i - 1][2])
    }
  }
})
