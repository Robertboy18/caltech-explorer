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

// A background crown is a few uneven rings, turned against each other, so no
// two look alike and none reads as a cut gem. Each ring is its corner count,
// height and radius as shares of the tree's, light, and how far a corner may
// fall short of that radius or stray from that height. Crowns close enough
// to be seen from the campus edge get rounder rings and a rising top.
const closeCrown = { top: true, rings: [
  [5, 0, .56, .45, 0, 0], [7, .42, 1, .9, .18, .07], [6, .78, .7, 1.16, .24, .06]] }
const farCrown = { top: false, rings: [
  [3, 0, .6, .45, 0, 0], [5, .48, 1, .92, .18, .07], [3, .9, .55, 1.22, .24, .05]] }
const closeReach = 400
const crownOf = ([x,z]) =>
  Math.hypot(Math.max(0,Math.abs(x)-495), Math.max(0,Math.abs(z)-575)) <= closeReach
    ? closeCrown : farCrown
const corners = ({ rings, top }) => rings.reduce((n,[sides]) => n+sides, top ? 1 : 0)
// Two rings of m and n corners take m+n triangles. The top is either a fan
// to one apex or the last ring's own flat polygon.
const faces = ({ rings, top }) => rings.slice(1).reduce((n,[sides],i) => n+sides+rings[i][0],
  top ? rings.at(-1)[0] : rings.at(-1)[0]-2)

// A repeatable fraction for one part of one site.
function scatter(x, z, i) {
  const h = Math.imul(Math.imul(x,73856093) ^ Math.imul(z,19349663) ^ Math.imul(i+1,83492791), 0x2c1b3c6d)
  return ((h ^ h >>> 15) >>> 0) / 4294967296
}

function geometry(rows, ground) {
  const landmark = civicHall(ground)
  const count = rows.reduce((n,row) => n + (row[2] ? 20 : corners(crownOf(row))), 4*landmark.length)
  if (count>65536) throw Error('District profile exceeds its 16-bit index')
  const position = new Float32Array(count*3)
  const color = new Uint8ClampedArray(count*3)
  const uv = new Float32Array(count*2)
  // Five faces per block, or the triangles of its crown.
  const index = new Uint16Array(rows.reduce((n,row) =>
    n + (row[2] ? 30 : 3*faces(crownOf(row))), 6*landmark.length))
  // Crown vertices and the centre each one is lit from.
  const rounded = []
  let next = 0, k = 0
  const walls = ['#ded3bd','#baaea0','#e7e4d6','#d9baa1','#b5b4aa'].map(c => new Color(c))
  const leaves = ['#5b6c3f','#5e6e46','#6a7a46','#4d6444','#6a7a50'].map(c => new Color(c))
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
  // Join two rings, stepping along whichever has the next corner. Begin at
  // the upper corner nearest the lower ring's first.
  function band(low, high) {
    const turn = Math.PI*2, m = low.angles.length, n = high.angles.length
    const off = a => Math.atan2(Math.sin(a-low.angles[0]), Math.cos(a-low.angles[0]))
    let from = 0
    for (let i=1; i<n; i++)
      if (Math.abs(off(high.angles[i])) < Math.abs(off(high.angles[from]))) from = i
    const below = i => low.angles[i%m] - low.angles[0] + turn*Math.floor(i/m)
    const above = j => off(high.angles[from]) + high.angles[(from+j)%n] - high.angles[from] +
      turn*Math.floor((from+j)/n)
    for (let i=0, j=0; i<m || j<n;) {
      const a = low.base+i%m, b = high.base+(from+j)%n
      if (j>=n || (i<m && below(i+1) <= above(j+1))) triangle(a, low.base+(++i)%m, b)
      else triangle(a, high.base+(from+ ++j)%n, b)
    }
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
        // Whole bays along keep the panes in place and change which are lit.
        const from = Math.floor(64*scatter(x,z,i))
        vertex(a,bottom,b,face,.64,from,0)
        vertex(c,bottom,e,face,.64,from+bays,0)
        vertex(c,y,e,face,1,from+bays,levels)
        vertex(a,y,b,face,1,from,levels)
        quad(base,base+1,base+2,base+3)
      }
      const base = k
      for (const [a,b] of corners) vertex(a,y,b,roof,.7+.04*(id%9))
      quad(base,base+1,base+2,base+3)
      continue
    }
    // A tree's fourth value is its radius, and its fifth the height.
    const y = ground(x,z), leaf = leaves[id%leaves.length]
    const { rings, top } = crownOf(site)
    const first = k
    let part = 0, low
    for (const [sides,level,wide,light,short,stray] of rings) {
      const turn = Math.PI*2*scatter(x,z,part++), step = Math.PI*2/sides
      const ring = { base: k, angles: [] }
      for (let i=0; i<sides; i++) {
        const angle = turn + (i + .3*(scatter(x,z,part++)-.5))*step
        const r = d*wide*(1-short*scatter(x,z,part++))
        const up = level ? h*(level+stray*(2*scatter(x,z,part++)-1)) : -1.4
        ring.angles.push(angle)
        vertex(x+r*Math.cos(angle), y+up, z-r*Math.sin(angle), leaf,
          light + (level ? .13*Math.cos(angle)+.16*(scatter(x,z,part++)-.5) : 0), -1)
      }
      if (low) band(low,ring)
      low = ring
    }
    const sides = low.angles.length
    if (top) {
      const apex = k, lean = .2*d*scatter(x,z,part++), angle = Math.PI*2*scatter(x,z,part++)
      vertex(x+lean*Math.cos(angle), y+h, z-lean*Math.sin(angle), leaf, 1.32, -1)
      for (let i=0; i<sides; i++) triangle(low.base+i, low.base+(i+1)%sides, apex)
    } else for (let i=2; i<sides; i++) triangle(low.base, low.base+i-1, low.base+i)
    rounded.push({ first, end: k, x, y: y+.55*h, z, across: d*d, up: h*h/4 })
  }

  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(position,3))
  g.setAttribute('color', new BufferAttribute(new Uint8Array(color.buffer),3,true))
  g.setAttribute('uv', new BufferAttribute(uv,2))
  g.setIndex(new BufferAttribute(index,1))
  g.parameters = {}
  surveyNormals(g)
  // Shade each crown as an ellipsoid. Face normals show every flat side.
  const normal = g.attributes.normal.array
  for (const { first, end, x, y, z, across, up } of rounded)
    for (let i=first; i<end; i++) {
      const a = (position[3*i]-x)/across, b = (position[3*i+1]-y)/up, c = (position[3*i+2]-z)/across
      const length = Math.hypot(a,b,c) || 1
      normal.set([a/length, b/length, c/length], 3*i)
    }
  g.computeBoundingSphere()
  return g
}

// Clumps of leaves a metre or two across. A negative bay marks a crown. They
// mottle the crown and fray its outline, where the surface turns away. Both
// fade to their average before a clump shrinks to a few pixels.
const clumps = `
float leafHash(vec3 p) {
  p=17.*fract(p*.3183099+.1);
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float leafNoise(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(
    mix(mix(leafHash(i),leafHash(i+vec3(1,0,0)),f.x),
        mix(leafHash(i+vec3(0,1,0)),leafHash(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(leafHash(i+vec3(0,0,1)),leafHash(i+vec3(1,0,1)),f.x),
        mix(leafHash(i+vec3(0,1,1)),leafHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
`
const foliage = `
  if (blockGrid.x<-.5) {
    // Metres a pixel spans at this range. Measured along the view, since a
    // side seen edge on spans far more of itself and would never be cut.
    vec3 eye=normalize(vViewPosition);
    float sharp=1.-smoothstep(.25,.8,length(vViewPosition)*length(fwidth(eye)));
    if (sharp>0.) {
      float leaf=.65*leafNoise(leafPoint*.5)+.35*leafNoise(leafPoint*1.45);
      vec3 side=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      // No abs() on the first: past an edge the normal turns away. A flat
      // side seen nearly edge on is cut too, or it stands out as a wire.
      if (dot(normal,eye)<sharp*(.04+.7*smoothstep(.34,.7,leaf)) ||
          abs(dot(side,eye))<sharp*.24) discard;
      outgoingLight*=mix(1.,.1+1.8*leaf,sharp);
    }
  }
`

// Keep the window grid in metres and fade to its average as its projected
// size approaches one pixel. The same shader handles the planted cells.
const lighting = `
  vec2 pixel=fwidth(blockGrid);
${foliage}  // The night fill alone leaves walls and crowns pale against the dark town.
  outgoingLight*=mix(1.,.25,blockNight);
  outgoingLight+=vec3(1.,.47,.167)*max(0.,-blockGrid.y)*blockNight;
  if (blockGrid.y>0.) {
    vec2 spread=max(.52*pixel,vec2(.005));
    vec2 shape=vec2(.27,.29);
    vec2 lit=1.-smoothstep(shape-spread,shape+spread,abs(fract(blockGrid)-.5));
    float fine=1.-smoothstep(.24,.89,max(pixel.x,pixel.y));
    float tile=mix(.31,lit.x*lit.y,fine);
    outgoingLight*=mix(vec3(1.),vec3(.25,.35,.43),tile);
    vec3 pane=fract(floor(blockGrid).xyx*.1031);
    pane+=dot(pane,pane.yzx+33.33);
    float cell=fract((pane.x+pane.y)*pane.z);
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
    s.vertexShader = 'varying vec2 blockGrid; varying vec3 leafPoint;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nblockGrid=uv; leafPoint=position;')
    s.fragmentShader = 'uniform float blockNight; varying vec2 blockGrid; varying vec3 leafPoint;\n' + clumps +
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
