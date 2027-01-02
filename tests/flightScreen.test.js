import { test } from 'vitest'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { flightScreen } from '../src/world/galcit/flightScreen.js'

import { flightBridge as bounds } from '../src/world/galcit/flightLabPlan.js'
const scene=new THREE.Scene()
flightScreen(scene,bounds)
const {geometry,material,receiveShadow}=scene.children[0]
const {position,normal,uv}=geometry.attributes
const point=i=>new THREE.Vector3().fromBufferAttribute(position,i)

test('both faces share one small shadowed draw between the caps',()=>{
  assert.equal(scene.children.length,1)
  assert.ok(!Array.isArray(material) && receiveShadow)
  assert.ok(geometry.index.count/3<=8)
  geometry.computeBoundingBox()
  const {min,max}=geometry.boundingBox
  const actual=[min.x,max.x,min.z,max.z,min.y,max.y]
  const expected=[101.46,112.45,113.15,121.12,2.58,11.84]
  actual.forEach((v,i)=>assert.ok(Math.abs(v-expected[i])<1e-4))
})

test('faces point outward with upright, unmirrored 30 by 25 cell UVs',()=>{
  for(const [first,z] of [[0,-1],[4,1]]){
    const [a,b,,d]=[0,1,2,3].map(i=>point(first+i))
    assert.equal(Math.sign(b.sub(a).cross(d.sub(a)).z),z)
    for(let i=first;i<first+4;i++)assert.equal(normal.getZ(i),z)
    assert.deepEqual([uv.getX(first),uv.getY(first)],[0,0])
    assert.deepEqual([uv.getX(first+2)*2,uv.getY(first+2)*2],[30,25])
  }
  for(let i=0;i<geometry.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(j=>geometry.index.getX(i+j))
    const face=new THREE.Triangle(point(a),point(b),point(c)).getNormal(new THREE.Vector3())
    assert.equal(Math.sign(face.z),normal.getZ(a))
  }
})

test('the mipmapped tile alternates diagonals over deep brown voids',()=>{
  const {map}=material,{data,width,height}=map.image
  const texel=(u,v)=>[...data.slice((Math.floor(v*height)*width+Math.floor(u*width))*4)].slice(0,3)
  assert.ok(width<=128 && height<=128 && map.generateMipmaps)
  assert.equal(map.minFilter,THREE.LinearMipmapLinearFilter)
  assert.deepEqual([map.wrapS,map.wrapT],[THREE.RepeatWrapping,THREE.RepeatWrapping])
  assert.equal(map.colorSpace,THREE.SRGBColorSpace)
  for(const [u,v] of [[0,0],[.125,.125],[.375,.375],[.625,.375],[.875,.125]])
    assert.ok(Math.min(...texel(u,v))>170,`concrete at ${u},${v}`)
  for(const [u,v] of [[.125,.375],[.375,.125],[.625,.125],[.875,.375]]){
    const [r,g,b]=texel(u,v)
    assert.ok(r<90 && r>g && g>b,`brown void at ${u},${v}`)
  }
  assert.ok(texel(.375,.0475)[0]>texel(.375,.125)[0]+60,'sunlit sill')
})
