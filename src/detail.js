import * as T from 'three'
import { grain, joints } from './grain'

// Blend distant blocks into the atmosphere without hiding the mountain silhouette.
export function haze(shader) {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <fog_fragment>',
    `
 #include <fog_fragment>
 #ifdef USE_FOG
 gl_FragColor.rgb=mix(gl_FragColor.rgb, fogColor, .56*smoothstep(95.,870.,vFogDepth));
 #endif`,
  )
}
export function soil(map) {
  const mat = new T.MeshLambertMaterial({ map })
  mat.onBeforeCompile = (s) => {
    haze(s)
    s.uniforms.grain = { value: grain() }
    s.fragmentShader =
      'uniform sampler2D grain;\n' +
      joints +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
   #include <map_fragment>
   vec2 metres=vMapUv*2000.;
   vec4 coarse=texture2D(grain,metres*.0207);
   vec4 patches=texture2D(grain,metres*.139);
   vec4 flecks=texture2D(grain,metres*.74);
   float dist=length(vViewPosition);
   float pavement=smoothstep(.018,.13,diffuseColor.r-diffuseColor.b);
   vec3 base=diffuseColor.rgb;
   float lawn=base.g-base.r;
   float sharp=1.-smoothstep(25.,150.,dist);
   // Recover a crisp grass/concrete boundary from the antialiased plan.
   if(base.g>base.b&&base.r>base.b&&base.g>.145&&base.r<.74){
     float fringe=(flecks.g-.5)*.06+(patches.a-.5)*.024;
     float blade=smoothstep(.017,.029,lawn+fringe);
     float edge=1.-smoothstep(.045,.18,abs(lawn-.022));
     base=mix(base,mix(vec3(.646,.568,.47),vec3(.211,.314,.089),blade),edge*sharp*.93);
     pavement=mix(pavement,1.-blade,sharp);
   }
   float lawnMask=smoothstep(.012,.078,base.g-base.r)*(1.-smoothstep(-.01,.045,base.b-base.g));
   // Brick paving follows the paths on the terrain map. Keep the lawns,
   // planter cutouts and asphalt out of the brick material.
   vec2 campus=vec2(metres.x-1000.,1000.-metres.y);
   bool olive=campus.x>28. && campus.x<294. && abs(campus.y-92.6)<7.5;
   bool orange=campus.x>153. && campus.x<160.8 && campus.y>99. && campus.y<183.1;
   bool entrances=campus.x>153. && campus.x<266. && campus.y>99. && campus.y<111.8;
   bool brick=(olive||orange||entrances) && base.r>base.g*1.08 && base.r>base.b*1.18;
   if(brick){
     vec2 cell=(orange?metres.yx:metres)/vec2(.225,.1125);
     cell.x+=.5*mod(floor(cell.y),2.);
     float tone=texture2D(grain,(floor(cell)+.5)/512.).b-.5;
     float mortar=grout(cell,.032);
     base=vec3(.462,.238,.141)*clamp(base.r/.72,.56,1.)*(1.+.33*tone);
     base=mix(base,vec3(.49,.36,.26),.73*mortar*sharp);
     pavement=0.;
     lawnMask=0.;
   }
   float seam=grout(metres*.524,.0045);
   float score=grout(metres*.524,.015);
   float aggregate=(flecks.r-.5)*.96+(patches.r-.5)*.42+(coarse.a-.5)*.21;
   float weather=texture2D(grain,metres*.066+patches.a*.002).a-.5;
   float slabs=(texture2D(grain,(floor(metres*.524)+.5)/512.).b-.5)*.048;
   base*=1.+aggregate*.64+weather*.106+(slabs-.65*seam-.13*score)*pavement*(1.-lawnMask)*sharp;
   float blades=1.+.96*(flecks.g-.5)+.61*(patches.g-.5)+.42*(patches.a-.5)+.37*(coarse.a-.5);
   vec3 grassColor=vec3(.78,.795,.715)*blades;
   grassColor+=vec3(.24,.075,-.09)*weather;
   base*=mix(vec3(1.),grassColor,lawnMask);
   float rings=abs(sin(1.8*metres.x+.28*metres.y+.3*coarse.a));
   base*=1.-.055*smoothstep(.45,.51,rings)*lawnMask;
   diffuseColor.rgb=base;
  `,
      )
  }
  return mat
}
