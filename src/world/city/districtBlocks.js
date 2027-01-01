import { Texture } from 'three'
import url from '../pasadena.png?url'

// Start before the playable edge reaches the far-city blend. A ground
// visit near the centre can use the coarser valley until takeoff.
// Live windows request the same skyline at draw time.
export function wantsDistrict({ x, z }, flying, inside) {
  if (inside) return false
  return flying || Math.abs(x) > 375 || Math.abs(z) > 455
}

// A slow or missing image must never delay entry or remove the valley.
async function readMap() {
  const image = new Image()
  image.fetchPriority = 'low'
  image.decoding = 'async'
  image.src = url
  await image.decode()
  return image
}

export function loadBlocks(read = readMap) {
  const texture = { value: null }, active = { value: 0 }
  let ready
  async function load() {
    try {
      const image = await read()
      if (image.width !== 1024 || image.height !== 1024) return
      const map = new Texture(image)
      map.flipY = false
      map.anisotropy = 4
      map.needsUpdate = true
      texture.value = map
      active.value = 1
    } catch {
      // The regional NLCD survey remains available offline.
    }
  }
  return { texture, active, get requested() { return !!ready }, start: () => (ready ??= load()) }
}

export const blocks = loadBlocks()

// The same final light is used on both sides of the one-kilometre square.
// Keep the playable surface and the detailed South Lake blocks untouched.
// The map channels are hard ground, treetops and roofs. The remainder is
// low planting. Grain and lights suggest small details within a four-metre cell.
const light = `
float districtAmount=0.;
#ifdef USE_FOG
{
  vec2 p=terrainPoint.xz;
  float margin=max(abs(p.x)-497.,abs(p.y)-575.);
  float lake=max(abs(p.x+646.)-154.,abs(p.y+167.5)-378.5);
  vec2 local=p+vec2(256.,0.);
  districtAmount=townActive*smoothstep(4.,48.,min(margin,lake))
      *(1.-smoothstep(1550.,2028.,max(abs(local.x),abs(local.y))));
  vec2 dx=dFdx(p),dy=dFdy(p);
  if(districtAmount>0.) {
    vec2 uv=.5+local/4096.;
    vec3 mask=textureGrad(townMap,uv,dx/4096.,dy/4096.).rgb;
    vec3 shade=textureGrad(townMap,uv+vec2(-3.8,4.5)/4096.,dx/4096.,dy/4096.).rgb;
    vec4 speck=textureGrad(grain,p/820.,dx/820.,dy/820.);
    vec3 color=vec3(.112,.145,.079)*(1.-dot(mask,vec3(1.)));
    color+=mask.r*vec3(.156,.158,.154)+mask.g*vec3(.044,.072,.041);
    color+=mask.b*mix(vec3(.235,.197,.162),vec3(.39,.37,.34),speck.a);
    color*=.69+.45*speck.b+.24*speck.r;
    color*=1.-.36*max(0.,shade.g+shade.b-mask.g-mask.b);
    float lamp=smoothstep(.56,.84,speck.r+.12*(speck.b-.5));
    vec3 windows=vec3(1.,.594,.266)*lamp*(.28*mask.r+.46*mask.b);
    color=mix(color,color*.061+windows,night);
    float veil=.025+.20*smoothstep(370.,3350.,vFogDepth);
    #ifdef FOG_EXP2
      veil+=smoothstep(.00015,.0013,fogDensity)*smoothstep(135.,2850.,vFogDepth);
    #endif
    color=mix(color,fogColor*vec3(.66,.73,.8),min(1.,veil));
    outgoingLight=mix(outgoingLight,color,districtAmount);
  }
}
#endif
`

export function districtColor(shader) {
  shader.uniforms.townActive = blocks.active
  shader.uniforms.townMap = blocks.texture
  shader.fragmentShader =
    'uniform sampler2D townMap; uniform float townActive;\n' +
    shader.fragmentShader
      .replace('#include <opaque_fragment>', light + '#include <opaque_fragment>')
      .replace('#include <fog_fragment>', `
        vec3 townLight=gl_FragColor.rgb;
        #include <fog_fragment>
        gl_FragColor.rgb=mix(gl_FragColor.rgb,townLight,districtAmount);
      `)
}
