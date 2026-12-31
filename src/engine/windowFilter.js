// One shared uniform also reaches districts compiled before a quality change.
const sharpWindows = { value:false }
export function selectWindowFilter(level) {
  sharpWindows.value = level === 'maximum'
}

export function windowFilter(shader) {
  shader.uniforms.sharpWindows = sharpWindows
  return `
  uniform bool sharpWindows;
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
