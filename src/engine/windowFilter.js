// One shared uniform also reaches districts compiled before a quality change.
const sharpWindows = { value:false }
export function selectWindowFilter(level) {
  sharpWindows.value = level === 'maximum'
}

export function windowFilter(shader) {
  shader.uniforms.sharpWindows = sharpWindows
  return `
  uniform bool sharpWindows;
  // Position around the sky strip. atan jumps a whole turn toward -X, which
  // would select the smallest mip along a line. The strip repeats, so take
  // the equal coordinate with no jump across this pixel.
  float skyTurn(vec3 r) {
    float a=.5+atan(r.z,r.x)*.159155;
    float b=fract(a+.5)-.5;
    return fwidth(a)>fwidth(b)+.001?b:a;
  }
  // Difference of the integrated periodic mask at the two pixel edges.
  // Differentiate before wrapping, including across negative coordinates.
  float stripeCoverage(float phase, float edge) {
    float w=max(fwidth(phase),.0005);
    vec2 ends=fract(phase)+vec2(-.5,.5)*w;
    vec2 area=floor(ends)*(1.-edge)+max(fract(ends)-edge,0.);
    return clamp((area.y-area.x)/w,0.,1.);
  }
  vec3 reflectedWindow(vec2 coord, float detail) {
    #ifndef DISTANT_SURFACE
      if (sharpWindows) {
        // The sky strip wraps at atan's branch cut. A one-turn jump
        // across a pixel otherwise collapses the mip to a solid stripe.
        vec2 dx = dFdx(coord);
        vec2 dy = dFdy(coord);
        dx.x -= floor(dx.x + .5);
        dy.x -= floor(dy.x + .5);
        float footprint = exp2(mix(1.55,.75,detail));
        return textureGrad(environmentStrip,coord,dx*footprint,dy*footprint).rgb;
      }
    #endif
    return texture2D(environmentStrip,coord,1.55).rgb;
  }
  `
}
