import * as T from 'three'
import { eastScreen, hall } from '../world/hall/hallPlan'

// Outlines inferred from the Lloyd House winter photograph. The mount and
// spacing are estimates. Positive u points right when looking west.
const L = [
  [0, 0],
  [0.26, 0],
  [0.26, 0.74],
  [1, 0.74],
  [1, 1],
  [0, 1],
  [0, 0],
]
const O = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
  [0, 0],
]
const inset = [
  [0.24, 0.24],
  [0.76, 0.24],
  [0.76, 0.76],
  [0.24, 0.76],
  [0.24, 0.24],
]
const Y = [
  [0, 0.21],
  [0.23, 0],
  [0.5, 0.26],
  [0.77, 0],
  [1, 0.21],
  [0.64, 0.58],
  [0.64, 1],
  [0.36, 1],
  [0.36, 0.58],
  [0, 0.21],
]
const D = [
  [0, 0],
  [0.7, 0],
  [1, 0.26],
  [1, 0.74],
  [0.7, 1],
  [0, 1],
  [0, 0],
]
const eye = [
  [0.25, 0.24],
  [0.61, 0.24],
  [0.75, 0.37],
  [0.75, 0.63],
  [0.61, 0.76],
  [0.25, 0.76],
  [0.25, 0.24],
]
const letters = [[L], [L], [O, inset], [Y], [D, eye]]

export function lloydLights(base) {
  const contour = [],
    bulbs = []
  function string(points) {
    let last
    for (const [u, v] of points) {
      const p = new T.Vector3(eastScreen(u) + 0.18, base + v, 92 - u)
      if (last) {
        contour.push(last, p)
        const count = Math.ceil(last.distanceTo(p) / 0.26)
        for (let j = 0; j < count; j++) bulbs.push(last.clone().lerp(p, j / count))
      }
      last = p
    }
  }
  for (const u of [-3.72, 3.72])
    string([
      [u, 6],
      [u, hall.peak - 0.3],
    ])
  letters.forEach((outline, i) => {
    for (const path of outline) {
      string(path.map(([x, y]) => [(x - 0.5) * 4.54, hall.peak - 0.62 - i * 6.85 - y * 5.66]))
    }
  })
  const sign = new T.Group()
  sign.add(
    new T.LineSegments(
      new T.BufferGeometry().setFromPoints(contour),
      new T.LineBasicMaterial({ color: 0xffdb77 }),
    ),
  )
  // A warm core and a soft spill in one draw, scaled to the actual buffer.
  const glow = new T.ShaderMaterial({
    uniforms: { scale: { value: 1 } },
    vertexShader: `
    uniform float scale;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     gl_PointSize=clamp(scale*projectionMatrix[1][1]/-p.z,3.,64.);
     gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `
    void main(){
     float d=length(gl_PointCoord-.5);
     float fill=1.-smoothstep(.0,.5,d);
     gl_FragColor=vec4(vec3(1.,.65,.19)*(.32*fill*fill+1.55*exp(-135.*d*d)),1.);
    }`,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const lights = new T.Points(new T.BufferGeometry().setFromPoints(bulbs), glow)
  sizeGlow(lights, 0.59)
  sign.add(lights)
  return sign
}

// Use the pass height so a small screen or a reduced reflection buffer
// doesn't turn neighboring bulbs into one continuous patch of glare.
export function sizeGlow(points, radius) {
  const viewport = new T.Vector4()
  points.onBeforeRender = (renderer) => {
    points.material.uniforms.scale.value = radius * renderer.getCurrentViewport(viewport).w
  }
}
