import {
  AdditiveBlending, AddEquation, CustomBlending, DepthTexture, HalfFloatType, Mesh, OrthographicCamera,
  PlaneGeometry, ShaderMaterial, SrcColorFactor, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget, ZeroFactor,
} from 'three'

const vertexShader = 'varying vec2 at; void main(){ at = uv; gl_Position = vec4(position.xy, 0., 1.); }'

const shader = (uniforms, fragmentShader, extra) =>
  new ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, ...extra })

// Thirteen taps, so a small bright lamp does not sparkle as it moves. The
// first step keeps only what is brighter than white.
const shrink = () => shader({ map: { value: null }, texel: { value: new Vector2() }, threshold: { value: 0 } }, `
  uniform sampler2D map; uniform vec2 texel; uniform float threshold; varying vec2 at;
  vec3 s(float x, float y){ return texture2D(map, at + vec2(x, y)*texel).rgb; }
  void main(){
    vec3 c = s(0.,0.)*.125
      + (s(-2.,2.)+s(2.,2.)+s(-2.,-2.)+s(2.,-2.))*.03125
      + (s(0.,2.)+s(-2.,0.)+s(2.,0.)+s(0.,-2.))*.0625
      + (s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.))*.125;
    if (threshold > 0.) {
      float peak = max(c.r, max(c.g, c.b));
      c *= max(0., peak - threshold)/max(peak, 1e-4);
    }
    gl_FragColor = vec4(min(c, vec3(40.)), 1.);
  }`)

const grow = () => shader({ map: { value: null }, texel: { value: new Vector2() } }, `
  uniform sampler2D map; uniform vec2 texel; varying vec2 at;
  vec3 s(float x, float y){ return texture2D(map, at + vec2(x, y)*texel).rgb; }
  void main(){
    vec3 c = s(0.,0.)*4. + (s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2. + s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.);
    gl_FragColor = vec4(c/16., 1.);
  }`, { blending: AdditiveBlending, transparent: true })

const develop = (uniforms) => shader(uniforms, `
  uniform sampler2D frameMap, bloomMap;
  uniform highp sampler2D depthMap;
  uniform vec2 stepUV, lens, limits;
  uniform float bloom;
  varying vec2 at;
  #include <tonemapping_pars_fragment>
  float dist(vec2 uv){ return limits.x/(1. - texture2D(depthMap, uv).x*(1. - limits.x/limits.y)); }
  vec3 positionAt(vec2 uv){ return dist(uv)*vec3((uv - .5)*lens, -1.); }
  vec3 smallest(vec3 a, vec3 b){ return abs(a.z) < abs(b.z) ? a : b; }
  // Contact shade from the depth image: what the grid is too coarse to hold.
  float occlusion(float noise){
    float d = dist(at);
    vec3 P = positionAt(at);
    vec2 dx = vec2(stepUV.x, 0.), dy = vec2(0., stepUV.y);
    vec3 N = normalize(cross(smallest(positionAt(at + dx) - P, P - positionAt(at - dx)),
                             smallest(positionAt(at + dy) - P, P - positionAt(at - dy))));
    float radius = min(110., .55/(lens.y*stepUV.y*d));
    float a = noise*6.283185, sum = 0.;
    vec2 spoke = vec2(cos(a), sin(a));
    for (int i = 0; i < 32; i++) {
      float f = (float(i) + noise)/32.;
      vec3 off = positionAt(at + (1.5 + f*f*radius)*spoke*stepUV) - P;
      float l = length(off) + 1e-4;
      sum += max(0., dot(N, off)/l - .08)*(1. - smoothstep(.25, .9, l));
      spoke = mat2(-.73737, .67549, -.67549, -.73737)*spoke;
    }
    return clamp(sum*.11, 0., .72);
  }
  void main(){
    float noise = fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711, .005837))));
    vec3 c = texture2D(frameMap, at).rgb*(1. - occlusion(noise));
    c += texture2D(bloomMap, at).rgb*bloom;
    c = ACESFilmicToneMapping(c);
    vec2 corner = at - .5;
    c *= 1. - .22*dot(corner, corner);
    gl_FragColor = vec4(c, 1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (noise - .5)/255.;
  }`)

// Draw in linear light with room to exceed white, then add contact shade,
// a glow around the brightest things and a filmic curve.
export function hdrPipeline(renderer) {
  const size = new Vector2()
  const depth = new DepthTexture(1, 1, UnsignedIntType)
  const frame = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture: depth, samples: 4 })
  const mips = Array.from({ length: 5 }, () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }))
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const down = shrink(), up = grow()
  const uniforms = {
    frameMap: { value: frame.texture }, depthMap: { value: depth }, bloomMap: { value: mips[0].texture },
    stepUV: { value: new Vector2() }, lens: { value: new Vector2() }, limits: { value: new Vector2() },
    bloom: { value: 0.045 }, toneMappingExposure: { value: 1 },
  }
  const final = develop(uniforms)
  // Multiplies what is already drawn, to brighten the view through windows.
  const gain = shader({ amount: { value: new Vector3() } },
    'uniform vec3 amount; void main(){ gl_FragColor = vec4(amount, 1.); }',
    { blending: CustomBlending, blendEquation: AddEquation, blendSrc: ZeroFactor, blendDst: SrcColorFactor, transparent: true })
  const quad = new Mesh(new PlaneGeometry(2, 2), final)
  quad.frustumCulled = false

  function pass(material, target, source) {
    quad.material = material
    if (source) {
      material.uniforms.map.value = source.texture
      material.uniforms.texel.value.set(1 / source.width, 1 / source.height)
    }
    renderer.setRenderTarget(target)
    renderer.render(quad, camera)
  }
  return {
    // The large targets are allocated again on the next draw.
    dispose() {
      frame.dispose()
      for (const mip of mips) mip.dispose()
    },
    brighten(amount) {
      quad.material = gain
      gain.uniforms.amount.value.setScalar(amount)
      renderer.render(quad, camera)
    },
    draw(scene, cam, exposure) {
      renderer.getDrawingBufferSize(size)
      frame.setSize(size.x, size.y)
      mips.forEach((mip, i) => mip.setSize(Math.max(1, size.x >> (i + 1)), Math.max(1, size.y >> (i + 1))))
      const M = cam.projectionMatrix.elements
      uniforms.stepUV.value.set(1 / size.x, 1 / size.y)
      uniforms.lens.value.set(2 / M[0], 2 / M[5])
      uniforms.limits.value.set(cam.near, cam.far)
      uniforms.toneMappingExposure.value = exposure
      const autoClear = renderer.autoClear
      try {
        renderer.setRenderTarget(frame)
        scene()
        renderer.autoClear = true
        mips.forEach((mip, i) => {
          down.uniforms.threshold.value = i ? 0 : 1.1 / exposure
          pass(down, mip, i ? mips[i - 1] : frame)
        })
        renderer.autoClear = false
        for (let i = mips.length - 1; i > 0; i--) pass(up, mips[i - 1], mips[i])
        renderer.autoClear = true
        pass(final, null)
      } finally {
        renderer.autoClear = autoClear
        renderer.setRenderTarget(null)
      }
    },
  }
}
