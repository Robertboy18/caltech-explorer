import * as T from 'three'

// Synthetic panorama for distant reflections. Generated on startup without photos.
function skyline() {
  let a = document.createElement('canvas')
  a.width = 2048
  a.height = 512
  const g = a.getContext('2d')
  let seed = 245
  function rnd() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const sky = g.createLinearGradient(0, 0, 0, 512)
  for (const [s, c] of [
    [0, '#4e87ab'],
    [0.27, '#9dcee5'],
    [0.45, '#e1edf1'],
    [0.5, '#dadabf'],
    [0.51, '#899778'],
    [1, '#b8a479'],
  ])
    sky.addColorStop(s, c)
  g.fillStyle = sky
  g.fillRect(0, 0, 2048, 512)
  for (let x = 0; x < 2048; x += 30) {
    const h = 16 + rnd() * 9
    g.fillStyle = '#6c828c'
    g.fillRect(x, 256 - h, 31, h)
  }
  for (let x = 20; x < 2048; x += 145 + rnd() * 160) {
    let h = 32 + rnd() * 64,
      w = 64 + rnd() * 150
    g.fillStyle = rnd() < 0.5 ? '#ddc69f' : '#999282'
    g.fillRect(x, 256 - h, w, h)
    g.fillStyle = '#454b43'
    for (let u = 6; u < w - 6; u += 11)
      for (let y = 248 - h + 16; y < 248; y += 15) g.fillRect(x + u, y, 6, 9)
  }
  for (let i = 0; i < 97; i++) {
    let x = rnd() * 2048,
      y = 212 - rnd() * 65,
      r = 11 + rnd() * 33
    g.fillStyle = '#483b27'
    g.fillRect(x - 2, y, 4, 269 - y)
    for (let j = 0; j < 182; j++) {
      const t = rnd() * 6.283,
        d = Math.sqrt(rnd()) * r
      g.fillStyle = ['#243f37', '#425634', '#3d4f34', '#64743b', '#20372d'][
        j % 5
      ]
      g.beginPath()
      g.arc(x + Math.sin(t) * d, y + Math.cos(t) * d, rnd() * 5 + 1, 0, 6.29)
      g.fill()
    }
  }
  const map = new T.CanvasTexture(a)
  map.wrapS = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}
const surface = new Set([
  '#415c6b',
  '#527483',
  '#466875',
  '#4e7783',
  '#374449',
  '#364543',
  '#276c71',
  '#567691',
  '#797966',
  '#68899c',
  '#315565',
  '#344454',
  '#42525c',
  '#4f6470',
  '#384a53',
  '#243440',
  '#517383',
  '#3c5b64',
  '#28424b',
])
export const reflects = (color) => (surface.has(color) ? 1 : 0)
let panorama
export function glazing(shader) {
  panorama ??= skyline()
  shader.uniforms.environmentStrip = { value: panorama }
  const io = 'varying float pane; varying vec3 pointOnWall;\n'
  shader.vertexShader =
    io +
    'attribute float glazing;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\npane=glazing;pointOnWall=position;',
    )
  shader.fragmentShader =
    io +
    'uniform sampler2D environmentStrip;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 worldN;
 worldN=normalize(normal*mat3(viewMatrix));
 vec3 eyeRay=normalize(pointOnWall-cameraPosition);
 if(pane>.5){
   vec3 r=reflect(eyeRay,worldN);
   vec2 coord=vec2(.5+atan(r.z,r.x)*.159155,.50+.55*r.y);
   coord.x+=dot(pointOnWall.xz,vec2(.0019,.0012));
   coord.y+=.002*sin(pointOnWall.x*2.2+pointOnWall.z*1.45);
   vec3 skyGlass=texture2D(environmentStrip,coord).rgb;
   float edge=1.-abs(dot(eyeRay,worldN));
   float strength=.22+.36*edge;
   outgoingLight=outgoingLight*.55+skyGlass*strength*vec3(.88,1.,1.06)*(1.-.93*lamps);
 }else{
   vec2 metres=vec2(dot(pointOnWall.xz,vec2(.95,.9)),pointOnWall.y+.5*abs(worldN.y)*pointOnWall.z);
   float grit=fract(52.982*fract(dot(floor(metres*76.),vec2(.06711,.005837))));
   float nearWall=1.-smoothstep(12.,56.,length(vViewPosition));
   if(abs(worldN.y)>.65&&vColor.r>2.1*vColor.g){
    float ripple=sin(metres.x*39.);
    float overlap=step(.91,fract(metres.y*5.));
    outgoingLight*=1.+(.17*ripple-.24*overlap)*(1.-smoothstep(35.,95.,length(vViewPosition)));
   }
   outgoingLight*=1.+(grit-.5)*.18*nearWall;
 }
 #include <opaque_fragment>`,
    )
}
