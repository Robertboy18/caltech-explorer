import { BufferAttribute, BufferGeometry, Color, Frustum, Matrix4, Mesh, MeshLambertMaterial } from 'three'
import encoded from '../skyline.bin?url&inline'
import { sample } from '../../gameplay/geo'
import { surveyNormals } from '../../engine/terrainGrid'
import { civicHall } from './civicHall'
import { indexedRuns } from '../../engine/faceRuns'

// Compact district silhouettes from scripts/pasadena_skyline.py. A solid
// rectangle starts at its NW corner. A tree is at the centre of its cell.
// These estimates are background only and do not enter the campus registry.
export function readSites(bytes) {
  if (bytes.length % 7) throw Error('Incomplete district profile')
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const rows = []
  for (let i = 0; i < bytes.length; i += 7) {
    const tree = bytes[i+4] === 0
    const x = data.getUint16(i,true)*4 - 2304
    const z = data.getUint16(i+2,true)*4 - 2048
    const d = bytes[i+5], h = bytes[i+6]/2
    rows.push(tree ? [x+2,z+2,0,d/2,h] : [x,z,bytes[i+4]*4,d*4,h])
  }
  return rows
}

function geometry(rows, ground) {
  const landmark = civicHall(ground)
  const count = rows.reduce((n,row) => n + (row[2] ? 20 : 11), 4*landmark.length)
  if (count>65536) throw Error('District profile exceeds its 16-bit index')
  const position = new Float32Array(count*3)
  const color = new Uint8ClampedArray(count*3)
  const uv = new Float32Array(count*2)
  // Five faces per block, or a five-sided crown with a cap.
  const index = new Uint16Array(rows.reduce((n,row) => n + (row[2] ? 30 : 45), 6*landmark.length))
  let next = 0, k = 0
  const walls = ['#ded3bd','#baaea0','#e7e4d6','#d9baa1','#b5b4aa'].map(c => new Color(c))
  const leaves = ['#53643d','#566644','#627246','#455c43','#627250'].map(c => new Color(c))
  const roof = new Color('#c1bbb0')

  function vertex(x,y,z,tint,value,u=0,v=0) {
    position[3*k] = x
    position[3*k+1] = y
    position[3*k+2] = z
    color[3*k] = tint.r*value*255
    color[3*k+1] = tint.g*value*255
    color[3*k+2] = tint.b*value*255
    uv[2*k] = u
    uv[2*k+1] = v
    k++
  }
  function triangle(a,b,c) {
    index[next++] = a
    index[next++] = b
    index[next++] = c
  }
  function quad(a,b,c,d) {
    triangle(a,b,c)
    triangle(a,c,d)
  }

  // Pack by bearing once, so that neighbouring index ranges occupy small
  // arcs. A view crossing the south seam just draws a little extra.
  const ordered = rows.map(site => ({ site, angle: Math.atan2(site[0],-site[1]) }))
  ordered.push({angle:Math.atan2(-1680,1104)})
  ordered.sort((a,b) => a.angle-b.angle)
  for (const { site } of ordered) {
    if (!site) {
      // Negative coordinates are free on unwindowed masonry. Fade the light
      // toward the cornice without another texture or a dynamic point light.
      for (const { points, tint, columns, levels, wash = 0 } of landmark) {
        const base = k
        vertex(...points[0], tint, .85, 0, -wash)
        vertex(...points[1], tint, .85, columns, -wash)
        vertex(...points[2], tint, 1, columns, levels-wash*.13)
        vertex(...points[3], tint, 1, 0, levels-wash*.13)
        quad(base,base+1,base+2,base+3)
      }
      continue
    }
    const [x,z,w,d,h] = site
    const id = Math.abs(13*x+7*z)
    if (w) {
      const face = walls[id%walls.length]
      const y = ground(x+w/2,z+d/2)+h
      // Set back from the grid boundaries to avoid coincident faces
      // between two neighbouring roof sections.
      const corners = [[x+.18,z+.18],[x+.18,z+d-.18],[x+w-.18,z+d-.18],[x+w-.18,z+.18]]
      const bottom = Math.min(...corners.map(([a,b]) => ground(a,b)-1))
      const levels = Math.max(1,Math.round(h/3.9))
      for (let i=0; i<4; i++) {
        const [a,b] = corners[i], [c,e] = corners[(i+1)%4]
        const bays = Math.max(1,Math.round((i%2 ? w : d)/3.3))
        const base = k
        vertex(a,bottom,b,face,.64,0,0)
        vertex(c,bottom,e,face,.64,bays,0)
        vertex(c,y,e,face,1,bays,levels)
        vertex(a,y,b,face,1,0,levels)
        quad(base,base+1,base+2,base+3)
      }
      const base = k
      for (const [a,b] of corners) vertex(a,y,b,roof,.7+.04*(id%9))
      quad(base,base+1,base+2,base+3)
      continue
    }
    const y = ground(x,z), base = k, leaf = leaves[id%leaves.length]
    const turn = .074*id
    for (let i=0; i<5; i++) {
      const angle = turn + i*Math.PI*.4
      const a = Math.cos(angle)*d, b = -Math.sin(angle)*d
      vertex(x+.61*a,y-1.4,z+.61*b,leaf,.38)
      vertex(x+a,y+h*(.57+.09*Math.sin(angle*3)),z+b,leaf,.79+.15*Math.cos(angle))
    }
    vertex(x+.12*d,y+h,z,leaf,1.13)
    for (let i=0; i<5; i++) {
      const a=base+2*i, b=base+2*((i+1)%5)
      quad(a,b,b+1,a+1)
      triangle(a+1,b+1,base+10)
    }
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position,3))
  g.setAttribute('color', new BufferAttribute(new Uint8Array(color.buffer),3,true))
  g.setAttribute('uv', new BufferAttribute(uv,2))
  g.setIndex(new BufferAttribute(index,1))
  g.parameters = {}
  surveyNormals(g)
  g.computeBoundingSphere()
  return g
}

// Keep the window grid in metres and fade to its average as its projected
// size approaches one pixel. The same shader handles the planted cells.
const lighting = `
  vec2 pixel=fwidth(blockGrid);
  outgoingLight+=vec3(1.,.47,.167)*max(0.,-blockGrid.y)*blockNight;
  if (blockGrid.y>0.) {
    vec2 spread=max(.52*pixel,vec2(.005));
    vec2 shape=vec2(.27,.29);
    vec2 lit=1.-smoothstep(shape-spread,shape+spread,abs(fract(blockGrid)-.5));
    float fine=1.-smoothstep(.24,.89,max(pixel.x,pixel.y));
    float tile=mix(.31,lit.x*lit.y,fine);
    outgoingLight*=mix(vec3(1.),vec3(.25,.35,.43),tile);
    float cell=fract(dot(floor(blockGrid),vec2(.413,.731)));
    float window=mix(.094,step(.7,cell)*tile,fine);
    outgoingLight+=vec3(.63,.39,.183)*window*blockNight;
  }
  #ifdef USE_FOG
    float depth=smoothstep(80.,2350.,vFogDepth);
    outgoingLight=mix(outgoingLight,fogColor*vec3(.66,.73,.8),.021+depth*.21);
  #endif
`

export function districtSites() {
  const packed = atob(encoded.slice(encoded.indexOf(',')+1))
  return readSites(Uint8Array.from(packed,ch => ch.charCodeAt(0)))
}

export function skyline(near, farHeight, night, rows = districtSites()) {
  const origin = sample(near,0,0)
  const ground = (x,z) => Math.max(Math.abs(x),Math.abs(z)) < 1000 ?
    sample(near,x,z)-origin : farHeight(x,z)
  const material = new MeshLambertMaterial({ vertexColors:true })
  material.onBeforeCompile = s => {
    s.uniforms.blockNight = night
    s.vertexShader = 'varying vec2 blockGrid;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nblockGrid=uv;')
    s.fragmentShader = 'uniform float blockNight; varying vec2 blockGrid;\n' +
      s.fragmentShader.replace('#include <opaque_fragment>',lighting+'#include <opaque_fragment>')
  }
  const mesh = new Mesh(geometry(rows,ground),material)
  const clip = indexedRuns(mesh.geometry)
  if (clip) {
    // The real pass camera includes the restored far plane for indoor
    // windows and the oblique projection for pool reflections. Never reuse
    // the previous pass's range, even if this one sees no blocks.
    const view = new Frustum(), matrix = new Matrix4()
    mesh.onBeforeRender = (_,scene,camera,g) => {
      matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      view.setFromProjectionMatrix(matrix.multiply(mesh.matrixWorld))
      if (!clip(view,0,g.index.count)) g.setDrawRange(0,0)
    }
  }
  mesh.name = 'Pasadena roofs and groves'
  mesh.matrixAutoUpdate = false
  return mesh
}
