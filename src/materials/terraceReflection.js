import { CanvasTexture, SRGBColorSpace } from 'three'
import { teakFrame } from '../world/grounds/commons'
import { patioTrees, terraceTables } from '../world/hameetman/terrace'

// Measured in the simulator. The panel spacing and reflection depths are
// estimates based on the 2019 exterior photographs and the supplied walk.
export const panelGrid = { start: 4.12, step: 1.23, width: 3.28 }
// Seams on the solid stockroom wall facing Olive Walk, measured from the walk.
// The uprights are staggered, with two below the bed joint and one above.
export const stockroomGrid = {
  west: 115.7, east: 123.6, face: 67.88, bed: 1.98, bottom: [117.05, 119.09], top: 121.4,
}
const rows = [136.75, 142.9]
const glsl = (value) => value.toFixed(3)
const middle = ([a, b]) => glsl((a + b) / 2)
const half = ([a, b]) => glsl((b - a) / 2)
export function reflectionLayers() {
  return rows.map((x, i) => {
    const match = ([u]) => u < (rows[0] + rows[1]) / 2 === (i === 0)
    return { x, tables: terraceTables.filter(match), trees: patioTrees.filter(match) }
  })
}

// Two vertical strips capture parallax along the east storefront. Draw from
// the actual patio inventory once, without rendering the campus a second time.
// Z increases to the right and height increases down the unflipped texture.
let atlas
export function terraceReflection() {
  if (atlas) return atlas
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 384
  const c = canvas.getContext('2d')
  function shape(ink, points) {
    c.beginPath()
    for (const [x, y] of points) c.lineTo(x, y)
    c.closePath()
    c.fillStyle = ink
    c.fill()
  }
  for (const [index, row] of reflectionLayers().entries()) {
    const u = canvas.width / 52,
      v = canvas.height / 20
    c.save()
    c.setTransform(u, 0, 0, v, -u * 18, v * (0.5 + 10 * index))
    c.beginPath()
    c.rect(18, -0.5, 52, 10)
    c.clip()
    for (const [, z, , h] of row.trees) {
      shape('#817565', [
        [z - 0.19, 0],
        [z + 0.21, 0],
        [z + 0.28, 5],
        [z - 0.05, 5],
      ])
      for (let i = 0; i < 264; i++) {
        const a = 2.4 * i,
          r = Math.sqrt(i / 264)
        c.beginPath()
        c.arc(
          z + 3.35 * r * Math.cos(a),
          h * 0.72 + 2.93 * r * Math.sin(a),
          0.269 + 0.109 * Math.sin(4.37 * i),
          0,
          Math.PI * 2,
        )
        c.fillStyle = ['#314239', '#495946', '#384c30', '#65734a'][i % 4]
        c.fill()
      }
    }
    for (const [, z, cover] of row.tables) {
      c.fillStyle = teakFrame
      c.fillRect(z - 0.65, 0.7, 1.3, 0.09)
      c.fillRect(z - 0.055, 0, 0.11, 0.72)
      for (const s of [-1, 1]) {
        c.fillRect(z + s * 0.91 - 0.21, 0.43, 0.42, 0.05)
        c.fillRect(z + s * 1.12 - 0.03, 0, 0.06, 0.89)
        c.fillRect(z + s * 0.76 - 0.03, 0, 0.06, 0.44)
      }
      if (!cover) continue
      c.fillStyle = '#43362b'
      c.fillRect(z - 0.036, 0.76, 0.072, 2.1)
      for (const s of [-1, 1]) {
        shape('#534034', [
          [z, 2],
          [z + s * 1.38, 2.35],
          [z, 2.055],
        ])
        shape('#d75c26', [
          [z, 2.78],
          [z, 2.21],
          [z + s * 1.96, 2.24],
          [z + s * 1.96, 2.32],
        ])
        shape('#f4772a', [
          [z, 2.78],
          [z, 2.23],
          [z + s * 1.24, 2.29],
        ])
        shape('#943c20', [
          [z, 2.78],
          [z + s * 1.36, 2.245],
          [z + s * 1.43, 2.245],
        ])
      }
    }
    c.restore()
  }
  atlas = new CanvasTexture(canvas)
  atlas.flipY = false
  atlas.colorSpace = SRGBColorSpace
  return atlas
}

export const storefrontShader = `
uniform float hameetmanY;
#ifndef OPAQUE
uniform sampler2D terraceAtlas;
vec3 patioLayer(vec3 color,vec3 wall,vec3 ray,float depth,float layer) {
  float d=(depth-wall.x)/max(ray.x,.035);
  vec2 hit=wall.zy+ray.zy*d;
  vec2 uv=(hit-vec2(18.,hameetmanY-.5))/vec2(52.,10.);
  vec4 strip=texture2D(terraceAtlas,vec2(uv.x,(uv.y+layer)*.5),.38);
  float fade=smoothstep(0.,.05,uv.x)*(1.-smoothstep(.95,1.,uv.x))
            *smoothstep(.05,.12,uv.y)*(1.-smoothstep(.87,1.,uv.y));
  return mix(color,strip.rgb,fade*strip.a);
}
vec3 courtyard(vec3 color,vec3 wall,vec3 ray) {
  vec3 farRow=patioLayer(color,wall,ray,${rows[1]},1.);
  vec3 nearRow=patioLayer(farRow,wall,ray,${rows[0]},0.);
  return mix(color,nearRow,smoothstep(.10,.28,ray.x));
}
#endif
// Compress highlights on the white cladding before applying the seams.
// Preserve the channel ratios so angled shadows keep their colour.
float panelGain(float light){
  float excess=max(light-.68,0.);
  return 1.-excess*excess/((excess+.32)*max(.68,light));
}
float stockroom(vec3 point,vec3 normal){
  // Fold the two lower uprights onto one line. Clamp to half a panel so the
  // seams do not repeat, and mask at the end to keep the derivatives smooth.
  float lower=abs(point.x-${middle(stockroomGrid.bottom)})-${half(stockroomGrid.bottom)};
  float upper=point.x-${glsl(stockroomGrid.top)};
  float bed=point.y-hameetmanY-${glsl(stockroomGrid.bed)};
  float course=clamp(bed/${panelGrid.step},-.5,.5);
  float below=grout(vec2(clamp(lower/${panelGrid.width},-.5,.5),course),.0036);
  float above=grout(vec2(clamp(upper/${panelGrid.width},-.5,.5),course),.0036);
  float face=step(.5,normal.z)*step(abs(point.z-${glsl(stockroomGrid.face)}),.02)
            *step(abs(point.x-${middle([stockroomGrid.west, stockroomGrid.east])}),${half([stockroomGrid.west, stockroomGrid.east])}+.005);
  return face*mix(below,above,step(0.,bed));
}
float cladding(vec3 point,vec3 normal){
  if(abs(normal.y)>.5) return 0.;
  // The other white sheet is the north end of Brown Gym. One horizontal
  // joint follows the spring line, 2.76 m above its local elevation.
  if(point.x<0. && abs(point.z-420.5)<.1)
    return grout(vec2((point.x+59.9)/2.55,clamp((point.y+.513-2.76)/2.76,-.5,.5)),.004);
  // Follow each corner independently. No thin boxes projecting over the
  // parapet, subpixel depth overlaps or seam edges that shimmer at a distance.
  float along=normal.x>.5 ? (point.x>140.?67.9:53.)-point.z :
              normal.x<-.5 ? point.z-25.565 :
              normal.z<-.5 ? (point.z>50.?149.09:133.585)-point.x : point.x-115.7;
  float v=point.y-hameetmanY-${panelGrid.start};
  bool west=point.x<115.705 && normal.x<-.5;
  float seam=grout(vec2(along/${panelGrid.width},v/${panelGrid.step}),west ? .007 : .0036);
  float high=step(-.01,v);
  return seam*(west?1.:high)+stockroom(point,normal)*(1.-high);
}
`
