import { firstMark, lastMark, lane, oval, radius, sprintFinish, straight } from './athletics'
import { receiveBikeShadow } from './bikeShadow'
import { haze } from './detail'
import { poolShader, poolUniforms } from './lighting'

// The north-west corner of the existing field decal is clear of the
// oval. Use it as a number stencil so one metre of lettering gets 64
// pixels without expanding the entire 184 × 100 m texture.
export function laneStencils(ctx) {
  ctx.save()
  ctx.resetTransform()
  ctx.font = '900 42px sans-serif'
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.scale(1, 1.5)
  for (let i = 0; i < 8; i++) ctx.fillText(String(i + 1), 16 + 32 * i, 22, 25)
  ctx.restore()
}

const f = (n) => n.toFixed(7)
const [x, z, a] = oval

// Resolve the narrow white lanes analytically, in the same pass as the
// field markings. Fade to pixel coverage as each stripe becomes subpixel.
export function trackPaint(shader, poolsMap, nightLight) {
  haze(shader)
  receiveBikeShadow(shader, 'trackWorld')
  poolUniforms(shader, poolsMap)
  shader.uniforms.fieldLights = nightLight
  shader.vertexShader =
    'varying vec3 trackWorld;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntrackWorld=position;',
    )
  shader.fragmentShader =
    poolShader +
    `
  uniform float fieldLights;
  varying vec3 trackWorld;
  float paintLine(float d, float footprint) {
    float px=max(.0001,footprint);
    return clamp((.032-abs(d))/px+.5,0.,min(1.,.064/px));
  }
  float laneLine(float d, float count) {
    float i=clamp(floor(.5+d/${f(lane)}),0.,count);
    return paintLine(d-i*${f(lane)}, fwidth(d));
  }
  ` +
    shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
    #include <map_fragment>
    const float halfStraight=${f(straight / 2)}, inside=${f(radius)};
    const float c=${f(Math.cos(a))}, s=${f(Math.sin(a))};
    vec2 q=mat2(c,-s,s,c)*(trackWorld.xz-vec2(${f(x)},${f(z)}));
    vec2 texel=1./vec2(textureSize(map,0));
    vec2 stamp=vec2(256.,64.)*texel;
    if(vMapUv.x<stamp.x+texel.x*4. && vMapUv.y>1.-stamp.y-texel.y*4.) diffuseColor.a=0.;
    float ring=length(vec2(max(0.,abs(q.x)-halfStraight),q.y))-inside;
    float white=laneLine(ring,6.);
    float y=q.y-inside;
    float chute=laneLine(y,8.);
    if(q.x>=${f(firstMark)} && q.x<=${f(lastMark)}) {
      if(q.x < -halfStraight || y > ${f(5.5 * lane)}) white=max(white,chute);
    }
    float x=q.x-${f(sprintFinish)};
    float crossLine=min(abs(x),min(abs(x+100.),abs(x+110.)));
    float stripe=paintLine(crossLine,fwidth(q.x));
    vec2 digit=vec2(y/${f(lane * 8)}, (x+1.35)/1.60+.5);
    if(y>0. && y<${f(lane * 8)}) {
      white=max(white,stripe);
      if(digit.y>0. && digit.y<1.) {
        vec2 uv=vec2(0.,1.-stamp.y)+digit*stamp;
        white=max(white,texture2D(map,uv).a);
      }
    }
    if(white>.001) {
      diffuseColor.rgb=vec3(1.,.96,.89);
      diffuseColor.a=max(diffuseColor.a,white);
    }
  `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    if (fieldLights > .001 && diffuseColor.a > .001)
      outgoingLight += fieldLights * poolLight(trackWorld) * poolColor(trackWorld) * diffuseColor.rgb;
    #include <opaque_fragment>
    `,
      )
}
