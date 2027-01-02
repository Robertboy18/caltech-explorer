import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { expect, test, vi } from 'vitest'
import { ShaderLib } from 'three'
import { soil } from '../src/materials/detail'
import { valleyMaterial } from '../src/world/city/valley'

const path = new URL('../src/world/pasadena.png', import.meta.url)

test('only outdoor flights and perimeter approaches preload the regional layer', async () => {
  const { wantsDistrict } = await import('../src/world/city/districtBlocks')
  const core = {x:129, z:52}
  expect(wantsDistrict(core, false)).toBe(false)
  expect(wantsDistrict(core, true)).toBe(true)
  // On entry a real window draw requests the map, even from a cold link.
  // Neither a saved flight nor the outside position should force it.
  expect(wantsDistrict(core, true, true)).toBe(false)
  for (const edge of [{x:-430,z:51}, {x:437,z:15}, {x:72,z:-505}, {x:62,z:490}]) {
    expect(wantsDistrict(edge, false)).toBe(true)
    expect(wantsDistrict(edge, false, true)).toBe(false)
  }
})

test('both shaders share the same map and leave every playable edge outside the blend', () => {
  const shader = () => ({ ...ShaderLib.lambert, uniforms: {} })
  const campus = shader(), background = shader(), night = { value: .9 }
  soil(null, null, null, {}, night).onBeforeCompile(campus)
  valleyMaterial(background, night)
  expect(campus.uniforms.townMap).toBeDefined()
  expect(campus.uniforms.townMap).toBe(background.uniforms.townMap)
  expect(campus.uniforms.townActive).toBe(background.uniforms.townActive)
  for (const { fragmentShader: text } of [campus, background]) {
    expect(text.match(/outgoingLight=mix\(outgoingLight,color,districtAmount\)/g)).toHaveLength(1)
    const [,x,z] = text.match(/margin=max\(abs\(p.x\)-([.\d]+),abs\(p.y\)-([.\d]+)/)
    const [,fade] = text.match(/townActive\*smoothstep\(([.\d]+),/)
    expect(+x + +fade).toBeGreaterThanOrEqual(495)
    expect(+z + +fade).toBeGreaterThanOrEqual(575)
  }
})

// Catch crops, missing octree nodes and a flipped northing without requesting
// a network tile. This is an indexed classification, never an aerial photo.
test('four-metre cover keeps the freeway north and the wooded estate southeast of campus', () => {
  const data = readFileSync(path)
  expect(data.length).toBeLessThan(200_000)
  expect(data.readUInt32BE(16)).toBe(1024)
  expect(data.readUInt32BE(20)).toBe(1024)
  expect(Array.from(data.slice(24,29))).toEqual([2,3,0,0,0])
  expect(data.toString('ascii',37,41)).toBe('PLTE')
  expect(Array.from(data.slice(41,53))).toEqual([255,0,0, 0,0,0, 0,255,0, 0,0,255])
  expect(data.toString('ascii',61,65)).toBe('IDAT')
  const rows = inflateSync(data.slice(65,65+data.readUInt32BE(57)))
  expect(rows.length).toBe(1024*257)
  for (let i = 0; i < rows.length; i += 257) if (rows[i] !== 0) throw Error('Unexpected filter')
  function density(x,z,w,d,kind) {
    let hits = 0
    for (let j = 0; j < d; j += 4) for (let i = 0; i < w; i += 4) {
      const a = Math.floor((x+i+2304)/4), b = Math.floor((z+j+2048)/4)
      const count = rows[257*b + 1 + (a>>2)]
      if (((count >> (6-2*(a&3))) & 3) === kind) hits++
    }
    return hits*16/(w*d)
  }
  expect(density(-1200,-1324,300,12,0)).toBeGreaterThan(.95)
  expect(density(-744,-200,52,64,3)).toBeGreaterThan(.70)
  expect(density(516,912,344,152,2)).toBeGreaterThan(.35)
  expect(density(516,912,344,152,3)).toBeLessThan(.12)
})

test('the optional terrain texture loads once, north-up, and keeps its fallback on failure', async () => {
  const { loadBlocks } = await import('../src/world/city/districtBlocks')
  const image = { width:1024, height:1024 }
  const load = vi.fn().mockResolvedValue(image)
  const district = loadBlocks(load)
  expect(district.texture.value).toBeNull()
  expect(district.active.value).toBe(0)
  await Promise.all([district.start(), district.start()])
  expect(load).toHaveBeenCalledTimes(1)
  expect(district.texture.value.flipY).toBe(false)
  expect(district.texture.value.generateMipmaps).toBe(true)
  expect(district.active.value).toBe(1)
  for (const request of [
    async () => { throw Error('offline') },
    async () => ({ width:1, height:1 }),
  ]) {
    const fallback = loadBlocks(request)
    await fallback.start()
    expect(fallback.texture.value).toBeNull()
    expect(fallback.active.value).toBe(0)
  }
})
