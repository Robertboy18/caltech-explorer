import { oakTable } from './marketFurniture'
import { air } from '../../engine/weather'
import { orderDesk } from './storeLobby'
import { marketDoor, patioGlass } from './marketDoor'

// The room axes are the reverse of campus X and Z. The east mullions, north
// entrance and table coordinates match the public geometry in redDoor.js.
// Project one sunlight pattern onto the slab and the instanced furniture.
// No shadow map, depth readback or scene traversal on a change of time.
const throughGlass = `
uniform float cloudCover;
float eastSun(vec3 sun){
  return smoothstep(.01,.28,-sun.x)*smoothstep(.01,.16,sun.y)*(1.-smoothstep(.04,.8,cloudCover));
}
float eastWindow(vec3 p, vec3 sun) {
  if (sun.x>=-.01 || sun.y<.01) return 0.;
  vec2 at=p.yz+sun.yz*((-3.30-p.x)/sun.x);
  float bay=abs(fract((at.y-5.38)/1.437+.5)-.5);
  float opening=smoothstep(.21,.29,at.x)*(1.-smoothstep(3.85,4.,at.x));
  opening*=smoothstep(-21.9,-21.6,at.y)*(1.-smoothstep(5.3,5.4,at.y));
  opening*=smoothstep(.019,.06,bay)*smoothstep(.022,.08,abs(at.x-3.19));
  float column=abs(mod(at.y+.368+3.5925,7.185)-3.5925);
  opening*=smoothstep(.124,.204,column);
  // Project the ordering station and the long communal slab onto the
  // floor and inside row of chairs. Soften the edges near the seats.
  if (p.y<1.) {
    vec2 hit=p.xz+sun.xz*((${orderDesk.top}-p.y)/sun.y);
    vec2 edge=abs(hit-vec2(${orderDesk.x},${orderDesk.z}))-vec2(${orderDesk.width / 2},${orderDesk.depth / 2});
    opening*=.12+.88*smoothstep(-.04,.065,max(edge.x,edge.y));
  }
  if (p.y<.73) {
    vec2 hit=p.xz+sun.xz*((.78-p.y)/sun.y);
    vec2 edge=abs(hit-vec2(${oakTable.x},${oakTable.z}))-vec2(.445,${(oakTable.length/2).toFixed(4)});
    opening*=.07+.93*smoothstep(-.04,.065,max(edge.x,edge.y));
  }
  return opening*eastSun(sun);
}
`

// Shadow from the two rows, projected toward the same sun as the
// mullions. Use the chair centers, ignoring the few cm of stagger.
const diningShadows=`
float rowEdge(float z) {
  return max(abs(mod(z+3.015,.69)-.345)-.207, abs(z-.09)-2.967);
}
float chairSun(vec3 p, vec3 sun) {
  float sunlit=eastWindow(p,sun);
  if (sunlit<=0.) return 0.;
  vec2 seat=p.xz+sun.xz*(.45/sun.y);
  float edge=max(abs(abs(seat.x-(${oakTable.x}))-.722)-.205,rowEdge(seat.y));
  for (int row=-1;row<=1;row+=2) {
    float t=(${oakTable.x}+.91*float(row)-p.x)/sun.x;
    edge=min(edge,max(abs(sun.y*t-.72)-.136,rowEdge(p.z+sun.z*t)));
  }
  return sunlit*(.11+.89*smoothstep(-.034,.048,edge));
}
`

export const marketSlab = {
  litWhenDry: true,
  color: '#938b80',
  functions: throughGlass + diningShadows,
  roughness: 1.55,
  light: `
    vec3 p=vec3(-3.32+15.08*coord.x,0.,5.41-27.41*coord.y);
    float fill=exp(-coord.x*5.)+.81*exp(-coord.y*8.);
    float pool=1./(1.+.28*dot(p.xz-vec2(2.,1.),p.xz-vec2(2.,1.)));
    vec3 bounce=mix(vec3(.39,.402,.48)+fill*.84,vec3(.115,.162,.246)+fill*.34,eastSun(sun));
    vec3 lit=base*mix(vec3(.43,.36,.31),bounce,daylight);
    lit+=base*vec3(.38,.29,.2)*pool*(1.-.67*daylight);
    lit+=base*vec3(2.54,2.41,2.21)*chairSun(p,sun)*daylight;
    float reflection=.092+.24*fresnel*fresnel;
  `,
}

// Ray from the eye to the glazing, reflected back to the two real rows of
// suspended strips. Fade the reflection for diffuse daylight and at grazing
// resolution. Outside the room the same mesh belongs to the campus anchor.
function stripReflections(shader, daylight) {
  shader.uniforms.daylight = daylight
  shader.vertexShader =
    'varying vec4 pane;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      pane=vec4((instanceMatrix*vec4(position,1.)).xyz, length(modelMatrix[3].xz));`,
    )
  shader.fragmentShader =
    'varying vec4 pane; uniform float daylight;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 ray=pane.xyz-cameraPosition;
      bool east=abs(pane.x+3.3)<.02 ||
        abs(pane.x+${(patioGlass.x + patioGlass.pane - marketDoor.x).toFixed(3)})<.02;
      bool endWall=pane.z>5.35 || abs(pane.z+21.906)<.019;
      if(pane.w<.01 && ray.y>.04 && pane.y<3.264 && (east || endWall)) {
        vec2 probe=pane.xz+ray.xz*(3.264-pane.y)/ray.y*(east ? vec2(-1.,1.) : vec2(1.,-1.));
        float row=clamp(floor((4.45-probe.y)/2.42+.5),0.,10.);
        float dz=abs(probe.y-(4.45-row*2.42));
        float dx=abs(probe.x+1.29);
        if(row>2.5) dx=min(dx,abs(probe.x-1.97));
        float blur=.022+length(probe-pane.xz)*.006;
        float strip=1.-smoothstep(.025,.066+blur,dz);
        strip*=1.-smoothstep(1.04,1.116+blur,dx);
        outgoingLight+=vec3(.85,.92,1.)*strip*(1.-.66*daylight)/(1.+blur*13.);
      }
      #include <opaque_fragment>`,
    )
}

export function lightMarket(materials, floor) {
  const { daylight, sun } = floor.mirror.material.uniforms
  const cloudCover = air.overcast
  floor.mirror.material.uniforms.cloudCover = cloudCover
  floor.dry.name = 'Red Door · matte floor'
  floor.dry.material.fog = false // Match the planar shader even at the far end of the room.
  const previous = floor.dry.material.onBeforeCompile
  floor.dry.material.onBeforeCompile = (shader) => {
    previous.call(floor.dry.material, shader)
    Object.assign(shader.uniforms, { daylight, sun, cloudCover })
    shader.fragmentShader =
      'uniform float daylight; uniform vec3 sun;\n' +
      marketSlab.functions +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 coord=vMapUv;
        vec3 base=diffuseColor.rgb;
        float fresnel=0.;
        ${marketSlab.light}
        outgoingLight=lit;
        #include <opaque_fragment>`,
      )
  }
  for (const mat of materials) {
    if (mat.transparent) {
      mat.onBeforeCompile = shader => stripReflections(shader,daylight)
      continue
    }
    if (mat.isMeshBasicMaterial) continue
    const previous = mat.onBeforeCompile
    mat.onBeforeCompile = (shader) => {
      previous.call(mat, shader)
      Object.assign(shader.uniforms, { daylight, sun, cloudCover })
      shader.vertexShader =
        'varying vec3 roomPoint;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nroomPoint=(instanceMatrix*vec4(position,1.)).xyz;',
        )
      shader.fragmentShader =
        'varying vec3 roomPoint; uniform float daylight; uniform vec3 sun;\n' +
        throughGlass +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          vec3 localNormal=normalize(normal*mat3(viewMatrix));
          float light=eastWindow(roomPoint,sun)*daylight*max(0.,dot(localNormal,sun));
          float window=1.-smoothstep(-3.27,2.64,roomPoint.x);
          float north=1.-smoothstep(.06,5.36,5.38-roomPoint.z);
          vec3 ambient=vec3(.77,.77,.776)+vec3(.41,.433,.498)*daylight*max(window,north);
          float enclosure=daylight*smoothstep(0.,2.,roomPoint.y)*(1.-window);
          ambient*=1.-.22*enclosure;
          ambient*=mix(vec3(1.),vec3(.41,.48,.61)+window*.18+.28*smoothstep(2.4,3.96,roomPoint.y),eastSun(sun)*daylight);
          outgoingLight*=ambient*(.65+.35*smoothstep(.04,.41,roomPoint.y));
          outgoingLight+=diffuseColor.rgb*light*vec3(1.45,1.36,1.24);
          vec3 peak=max(vec3(0.),outgoingLight-.73);
          outgoingLight+=peak/(1.+peak*3.7)-peak;
          #include <opaque_fragment>`,
        )
    }
  }
}
