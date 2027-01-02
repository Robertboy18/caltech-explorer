import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat } from 'three'
import encoded from './valley.bin?url&inline'
import { grain } from '../../materials/grain'
import { districtColor } from './districtBlocks'

const width = 256
let cover

// 2025 USGS NLCD impervious surface, 60 m per cell after aggregation.
// Positive Z points south. Keep the original top-to-bottom scan order.
export function decodeCover(bytes) {
  if (bytes.length !== (width * width) / 2) throw new Error('Incomplete valley survey')
  const data = new Uint8Array(width * width)
  for (let i = 0; i < bytes.length; i++) {
    data[2 * i] = (bytes[i] & 15) * 17
    data[2 * i + 1] = (bytes[i] >> 4) * 17
  }
  return data
}

export function valleyTexture() {
  if (!cover) {
    const binary = atob(encoded.slice(encoded.indexOf(',') + 1))
    const data = decodeCover(Uint8Array.from(binary, (c) => c.charCodeAt(0)))
    cover = new DataTexture(data, width, width, RedFormat)
    cover.generateMipmaps = true
    cover.minFilter = LinearMipmapLinearFilter
    cover.magFilter = LinearFilter
    cover.needsUpdate = true
  }
  return cover
}

export function valleyMaterial(shader, night) {
  shader.uniforms.grain = { value: grain() }
  shader.uniforms.development = { value: valleyTexture() }
  shader.uniforms.night = night
  shader.vertexShader =
    'varying vec3 terrainPoint;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n terrainPoint=position;',
    )
  shader.fragmentShader =
    'varying vec3 terrainPoint; uniform sampler2D grain, development; uniform float night;\n' +
    shader.fragmentShader
      .replace(
        '#include <opaque_fragment>',
        `
      vec2 P=terrainPoint.xz;
      float elev=terrainPoint.y;
      float d=length(vViewPosition);
      vec3 sr=texture2D(grain,P*.00045).rab;
      float gullies=.69*texture2D(grain,P*.00019+.008*sr.r).a+.21*sr.g+.1*sr.r;
      // The real density field stops about 7.6 km from campus. Farther out
      // fall back to a height-based estimate. Keep that transition soft.
      float measured=1.-smoothstep(6060.,7430.,length(P));
      float building=texture2D(development,.5+P/15360.).r;
      float wild=smoothstep(67.,365.,elev);
      float built=mix((1.-wild)*.54,building,measured);
      float slope=1.-clamp((vec4(normal,0.)*viewMatrix).y,0.,1.);
      float foothill=wild*(1.-smoothstep(.055,.49,built));
      float scree=smoothstep(.54,.72,gullies+.21*slope);
      vec3 rock=outgoingLight*vec3(.46,.58,.71)*(.3+.94*gullies+(sr.r-.5)*.85);
      rock+=vec3(.17,.146,.123)*scree*(.7+1.8*slope);
      // Tree and roof tones are estimates within each block. Keep the
      // detail fixed to world space and let mipmaps absorb distant lights.
      vec3 lots=texture2D(grain,P*vec2(.000082,.000068)).rab;
      vec3 green=vec3(.058,.094,.071)*(.35+lots.g);
      float hard=smoothstep(.26,.78,built+(lots.r-.5)*.9);
      vec3 roof=vec3(.30,.285,.25)*(.55+lots.b);
      vec3 town=mix(green,roof,hard);
      vec3 face=mix(town,rock,foothill)*mix(1.,.065,night);
      // A land-cover cell is a neighbourhood, not a light. Separate
      // individual fixtures at a much finer scale than the lot colours.
      // Allow mipmaps to merge points into a faint glow at the horizon.
      if(night>0.){
        float lamp=texture2D(grain,P/3072.).b;
        float parcel=smoothstep(.34,.72,lots.b+.19*(lots.r-.5));
        float light=smoothstep(.56,.74,lamp)*(.27+.71*parcel);
        face+=vec3(1.,.61,.32)*built*(light+.019*parcel)*night;
      }
      vec3 air=fogColor*mix(vec3(.68,.74,.82),vec3(.4,.539,.751),foothill);
      float mist=.095+.63*smoothstep(1200.,22400.,d);
      outgoingLight=mix(face,air,mist+(1.-foothill)*.075);
      #ifdef FOG_EXP2
        float veil=smoothstep(.00015,.0013,fogDensity);
        outgoingLight=mix(outgoingLight,fogColor,veil*smoothstep(135.,2850.,d));
      #endif
      #include <opaque_fragment>`,
      )
      .replace('#include <fog_fragment>', '')
  districtColor(shader)
}
