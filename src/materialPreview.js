import { DataTexture, DataUtils, HalfFloatType, LinearFilter, RedFormat } from 'three'

const patina = { grain: .98, wear: .79, light: .39, shade: .34, warmth: .95 }
const contrast = { grain: .61, wear: .5, light: 1.29, shade: .59, warmth: .12 }

// Keep the comparison links stable. The default uses Warm Patina in sun
// with Deep Shade's sky response and contact shadow reach and strength.
export function materialPreview(search) {
  switch (new URLSearchParams(search).get('texture')) {
    case 'daylight': return { grain: .54, wear: .4, light: .56, shade: .18, warmth: .08 }
    case 'patina': return patina
    case 'contrast': return contrast
    case 'original': return null
    default: return { ...patina, sky: contrast.light, shade: contrast.shade }
  }
}
export const look = materialPreview(globalThis.location?.search)

// Sample the terrain under each wall. Two-metre spacing is enough for a
// diffuse wash at grade, including along Wilson's sloping frontage.
export function gradeMap(ground) {
  const n = 512
  const heights = new Uint16Array(n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++)
      heights[j * n + i] = DataUtils.toHalfFloat(ground(2 * i + 1 - n, 2 * j + 1 - n))
  const texture = new DataTexture(heights, n, n, RedFormat, HalfFloatType)
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

// Separate direct sun from hemisphere light before reflections, lamps and
// rain. In shade, skylight cools the surface and the ground returns warm light.
function daylight(night) {
  return `
  float daylightWeight=${look.light}*(1.-${night});
  vec3 directSun=reflectedLight.directDiffuse;
  vec3 skyFill=reflectedLight.indirectDiffuse;
  vec3 sunShare=directSun/max(vec3(.001),directSun+skyFill);
  float skyWeight=${look.sky ?? look.light}*(1.-${night});
  outgoingLight*=1.+mix(skyWeight*vec3(-.26,-.18,.06),daylightWeight*vec3(.38,.25,.11),sunShare)
    +${look.warmth}*(1.-${night})*vec3(.17,.046,-.095);
  `
}

export const wallFinish = look ? `
  // Keep glass, lamps, polished bronze, fabric and patinated panels intact.
  if(pane<.5 || (pane>1.5&&pane<4.5) || (pane>8.5&&pane<9.5) ||
     (pane>10.5&&pane<11.5) || (pane>12.5&&pane<13.5) ||
     (pane>14.5&&pane<16.5) || pane>19.5){
    ${daylight('lamps')}
    float upright=1.-smoothstep(.12,.74,abs(worldN.y));
    float height=pointOnWall.y-texture2D(localGrade,.5+pointOnWall.xz/1024.).r;
    float low=upright*(1.-smoothstep(.0,4.8,height));
    outgoingLight+=daylightWeight*low*reflectedLight.indirectDiffuse*vec3(.40,.21,.035);

    // Metre-scale limewash, fine sand and vertical rain traces. Project
    // along the dominant wall axis to avoid stretching on diagonal faces.
    vec2 uv=mix(pointOnWall.xz,vec2(abs(worldN.x)>abs(worldN.z)?
      pointOnWall.z:pointOnWall.x,pointOnWall.y),upright);
    vec4 plaster=texture2D(grain,uv*.267);
    float cloud=texture2D(grain,uv*.037+.012*plaster.a).a-.5;
    float runs=texture2D(grain,uv*vec2(.77,.034)+.006*plaster.a).a-.5;
    float sand=.77*(plaster.r-.5)+.34*(plaster.a-.5)+.39*(tiny.r-.5);
    // Compare the aggregate height with its sunward neighbour. Slopes
    // facing the sun brighten, and shadowed stone keeps just its base tone.
    #if NUM_DIR_LIGHTS > 0
      vec3 sun=directionalLights[0].direction*mat3(viewMatrix);
      vec2 tangent=mix(sun.xz,vec2(abs(worldN.x)>abs(worldN.z)?sun.z:sun.x,sun.y),upright);
      float ridge=plaster.r-texture2D(grain,uv*.267+tangent/512.).r;
      sand+=sunShare.g*ridge*1.46;
    #endif
    float stain=low*(1.-smoothstep(-.2,1.25,height+.58*runs+.32*cloud));
    bool wood=(pane>1.5&&pane<2.5)||(pane>12.5&&pane<13.5);
    bool smoothPanel=(pane>2.5&&pane<3.5)||(pane>8.5&&pane<9.5);
    float porous=smoothPanel?.18:(wood?.62:1.);
    float grainTone=wood?(.86*runs+.32*sand):sand;
    vec3 tint=vec3(${look.grain}*grainTone*detail);
    tint+=${look.wear}*(cloud*vec3(.51,.40,.20)+upright*runs*vec3(.20,.24,.27)
      -stain*vec3(.31,.37,.43));
    outgoingLight*=1.+porous*clamp(tint,vec3(-.6),vec3(.62))*(.33+.67*detail);
  }
` : ''

export const groundFinish = look ? `
  ${daylight('night')}
  // A mix of ochre and green in dry areas of turf. The same grain reads
  // as mineral flecks and uneven curing on paths, with a tint per slab.
  float dry=smoothstep(-.11,.32,weather+.71*(patches.a-.5)+.4*(flecks.g-.5));
  vec3 turf=mix(vec3(-.21,-.08,.08),vec3(.60,.12,-.16),dry);
  vec3 paving=vec3(.45,.34,.18)*weather+vec3(.48,.36,.17)*(coarse.a-.5)
      +vec3(2.5*slabs*pavement);
  float grit=.47*(patches.a-.5)+.57*(patches.r-.5)+.4*(flecks.r-.5);
  vec3 variation=${look.wear}*mix(paving,turf,lawnMask)+${look.grain}*grit;
  outgoingLight*=1.+sharp*clamp(variation,vec3(-.52),vec3(.56));
` : ''
