import * as T from 'three'

// Contact shading from the depth of the same frame. No second scene traversal.
// Depth stored by the perspective camera is inverted back to metres.
export function photographicLight(renderer) {
  const size = new T.Vector2()
  const depth = new T.DepthTexture(1, 1, T.UnsignedIntType)
  const target = new T.WebGLRenderTarget(1, 1, {
    colorSpace: T.SRGBColorSpace,
    depthTexture: depth,
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    frameMap: { value: target.texture },
    depthMap: { value: depth },
    stepUV: { value: new T.Vector2() },
    lens: { value: new T.Vector2() },
    limits: { value: new T.Vector2() },
  }
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 at;
  void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
  uniform sampler2D frameMap;
  uniform highp sampler2D depthMap;
  uniform vec2 stepUV,lens,limits;
  varying vec2 at;
  float dist(vec2 uv){
    float d=texture2D(depthMap,uv).x;
    return limits.x/(1.-d*(1.-limits.x/limits.y));
  }
  vec3 positionAt(vec2 uv){
    return dist(uv)*vec3((uv-.5)*lens,-1.);
  }
  vec3 smallest(vec3 a, vec3 b){return abs(a.z)<abs(b.z)?a:b;}
  float occlusion(float d, float noise){
    if(d>310.)return 0.;
    vec2 dx=vec2(stepUV.x,0.),dy=vec2(0.,stepUV.y);
    vec3 P=vec3((at-.5)*lens,-1.)*d;
    vec3 X=smallest(positionAt(at+dx)-P,P-positionAt(at-dx));
    vec3 Y=smallest(positionAt(at+dy)-P,P-positionAt(at-dy));
    vec3 N=normalize(cross(X,Y));
    // A tightly spaced inner ring for small objects and a wider one for walls.
    float radius=min(84.,(1.58+d*.049)/(lens.y*stepUV.y*d));
    float a=noise*6.283185;
    vec2 spoke=vec2(cos(a),sin(a));
    float sum=0.;
    for(int i=0;i<18;i++){
      float f=(float(i)+.7)/18.;
      vec2 uv=at+round(spoke*(1.35+f*f*radius))*stepUV;
      vec3 off=positionAt(uv)-P;
      float l=length(off)+.0001;
      float elev=dot(N,off)/l;
      float falloff=1.-smoothstep(.1+d*.009,1.6+d*.065,l);
      sum+=max(0.,elev-.096)*falloff;
      spoke=mat2(-.73737,.67549,-.67549,-.73737)*spoke;
    }
    return min(.7,sum*.169)*(1.-smoothstep(185.,310.,d));
  }
  void main(){
    float d=dist(at);
    float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    vec3 col=texture2D(frameMap,at).rgb;
    float ao=occlusion(d,noise);
    col*=1.-ao*vec3(1.,.982,.941);
    // Mild toe for shaded areas and a gradual roll-off on sunlit plaster.
    float L=dot(col,vec3(.2126,.7152,.0722));
    col=mix(col,vec3(L),.068);
    col=col*(1.16*col+.069)/(col*(.283*col+.786)+.103);
    col=clamp(col,0.,1.);
    vec2 corner=at-.5;
    col*=1.-.31*dot(corner,corner);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise-.5)*.007;
  }`,
    }),
  )
  quad.frustumCulled = false
  function draw(scene, cam, backdrop) {
    if (!backdrop) return renderer.render(scene, cam)
    const background = scene.background, autoClear = renderer.autoClear
    try {
      backdrop(renderer)
      renderer.clearDepth()
      renderer.autoClear = false
      scene.background = null
      renderer.render(scene, cam)
    } finally {
      renderer.autoClear = autoClear
      scene.background = background
    }
  }
  return (scene, cam, low, backdrop) => {
    if (low) return draw(scene, cam, backdrop)
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x, size.y)
    uniforms.stepUV.value.set(1 / size.x, 1 / size.y)
    const M = cam.projectionMatrix.elements
    uniforms.lens.value.set(2 / M[0], 2 / M[5])
    uniforms.limits.value.set(cam.near, cam.far)
    renderer.setRenderTarget(target)
    try {
      draw(scene, cam, backdrop)
    } finally {
      renderer.setRenderTarget(null)
    }
    renderer.render(quad, camera)
  }
}
