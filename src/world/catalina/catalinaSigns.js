import * as T from 'three'
import { housePlates, wallDepth, wingPoint } from './catalinaPlan'
import { clipped } from '../../engine/distance'
import { dimAtNight } from '../../engine/lighting'

// One small atlas shared between Catalina and Holliston. No apartment
// numbers or residents' names. Keep this independent of the floating pins.
export function courtNumbers(scene, buildings, ground) {
  const atlas = document.createElement('canvas')
  atlas.width = 1024
  atlas.height = 512
  const ctx = atlas.getContext('2d')
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '600 66px Arial, sans-serif'
  const points = [],
    uv = []
  for (const { base, catalina: w } of buildings) {
    const { bays: n, address, cat } = w
    const i = cat - 100,
      x = (i % 4) * 256,
      y = Math.floor(i / 4) * 80
    if (!n) {
      ctx.fillStyle = '#e7dbc4'
      ctx.fillRect(x + 3, y + 3, 250, 74)
    }
    ctx.fillStyle = '#3f362f'
    ctx.fillText(String(address), x + 128, y + 43, 225)
    const width = n ? 0.468 : 0.391,
      height = (width * 80) / 256
    const v = n ? wallDepth + 0.065 : -0.193
    for (const u of housePlates(w)) {
      const useGrade = n && cat !== 100 && cat !== 119
      const h = (useGrade ? ground(...wingPoint(w, u, wallDepth + 0.14)) : base) + (n ? 1.57 : 1.81)
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 0],
        [1, 1],
        [0, 1],
      ]) {
        const [X, Z] = wingPoint(w, u + width * (a - 0.5), v)
        points.push(X, h + height * (b - 0.5), Z)
        uv.push((x + 256 * a) / 1024, 1 - (y + 80 * (1 - b)) / 512)
      }
    }
  }
  // Use two spare cells after buildings 100–120. The Facilities and
  // street photographs locate the numbers on the east and west walls.
  for(const [column,address,X,Y,Z,width,dir] of [
    [1,'399',208.771,3.26,-121.01,.572,-1],
    [2,'3 7 0',247.029,5.966,-240.18,1.22,1],
  ]){
    const x=column*256, y=400
    ctx.fillStyle='#514438'
    ctx.fillText(address,x+128,y+43,223)
    for(const [a,c] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      points.push(X,Y+(c-.5)*width*80/256,Z+dir*(a-.5)*width)
      uv.push((x+a*256)/1024,1-(y+80*(1-c))/512)
    }
  }
  // Human Resources, on the wall just north of 399. The lettering and its plain
  // round medallion are two cut-outs from the last spare cell (768, 400).
  ctx.fillStyle='#3f362f'
  ctx.font='300 27px Arial, sans-serif'
  ctx.textBaseline='alphabetic'
  ctx.fillText('HUMAN RESOURCES',896,427,248)
  ctx.beginPath()
  ctx.arc(896,456,20,0,Math.PI*2)
  ctx.fill()
  ctx.strokeStyle='#a39580'
  ctx.lineWidth=1.5
  ctx.beginPath()
  ctx.arc(896,456,5,0,Math.PI*2)
  ctx.stroke()
  for(const [left,top,w,h,Y,width] of [
    [772,402,248,30,3.62,2.16],
    [874,434,44,44,3.07,.44], // .4 m disc plus a clear 2 px border
  ]){
    for(const [a,c] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      points.push(208.768,Y+(c-.5)*width*h/w,-124.19-(a-.5)*width)
      uv.push((left+a*w)/1024,1-(top+h*(1-c))/512)
    }
  }
  const map = new T.CanvasTexture(atlas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mesh = new T.Mesh(
    geo,
    dimAtNight(new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })),
  )
  mesh.name = 'Street numbers'
  mesh.userData.prepareShader = true
  scene.add(clipped(mesh, 95, 56))
}
