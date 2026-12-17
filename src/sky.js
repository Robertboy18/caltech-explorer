import * as T from 'three'
import { solar, sidereal, lunar, horizontal } from './astro'
export function atmosphere(scene, sun, ambient, stars, renderer) {
  const U = {
    day: { value: 1 },
    sol: { value: new T.Vector3() },
    moon: { value: new T.Vector3() },
    dusk: { value: 0 },
  }
  const dome = new T.Mesh(
    new T.SphereGeometry(32000, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: U,
      vertexShader: `varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float day,dusk; uniform vec3 sol,moon; varying vec3 ray;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){
 vec3 r=normalize(ray);float h=max(0.,r.y),s=max(dot(r,sol),0.);
 vec3 c=mix(vec3(.875,.929,.99),vec3(.146,.392,.68),pow(min(1.,h*1.18),.59));
 c=mix(mix(vec3(.115,.17,.31),vec3(.025,.042,.126),min(1.,h*1.8)),c,day);
 c=mix(c,vec3(1.,.52,.29),dusk*exp(-4.*h)*(.48+.48*s));
 if(h>.01){
 vec2 p=r.xz/(h+.015)*vec2(1.6,1.7);
 vec2 drift=vec2(noise(p*.61),noise(p*.9));
 p+=drift*.77;
 float f=.44*noise(p)+.24*noise(p*2.14)+.15*noise(p*4.53)+.095*noise(p*10.2)+.053*noise(p*23.)+.021*noise(p*51.);
 float light=smoothstep(.48,.81,f);
 c=mix(c,mix(vec3(.24,.3,.4),vec3(.84,.855,.884)+vec3(.27,.21,.139)*light,day),smoothstep(.548,.735,f)*.87*smoothstep(.02,.18,h));}
 c+=vec3(1.,.79,.45)*pow(s,31.)*.45+vec3(.5,.43,.36)*pow(s,296.)+vec3(1.)*smoothstep(.9996,.99982,s);
 vec3 m=(r-moon)/.023;float d=length(m);
 if(d<1.){vec3 n=normalize(m-moon*sqrt(1.-d*d));c=mix(c,vec3(1.,.98,.84),smoothstep(-.05,.05,dot(n,sol)));}
 gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
 #include <colorspace_fragment>
 }`,
    }),
  )
  // Shade only the sky pixels left uncovered by opaque geometry.
  dome.renderOrder = 100
  scene.add(dome)
  let geo = new T.BufferGeometry()
  const xyz = new Float32Array(stars.length * 3)
  geo.setAttribute('position', new T.BufferAttribute(xyz, 3))
  geo.setAttribute(
    'mag',
    new T.Float32BufferAttribute(
      stars.map((s) => s[2]),
      1,
    ),
  )
  const sky = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute float mag; varying float bright;void main(){bright=clamp((7.-mag)*.22,.16,1.)*smoothstep(0.,.15,position.y/30000.);gl_PointSize=max(1.,3.6-mag*.45);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying float bright;uniform float day;void main(){gl_FragColor=vec4(1.,.98,.95,bright*(1.-day));}`,
    }),
  )
  sky.frustumCulled = false
  scene.add(sky)
  let last = 0,
    anchor = new T.Vector3(1e6, 0, 0),
    shadowTime = 0
  return function update(ms, cam) {
    let { dir, elevation: h } = solar(ms)
    dome.position.copy(cam.position)
    sky.position.copy(cam.position)
    U.sol.value.fromArray(dir)
    U.moon.value.fromArray(lunar(ms).dir)
    const day = (U.day.value = T.MathUtils.smoothstep(h, -9, 10))
    U.dusk.value = Math.exp(-(h * h) / 60)
    sun.intensity = 4.25 * T.MathUtils.smoothstep(h, -1, 19)
    sun.color
      .set(0xffae76)
      .lerp(new T.Color(0xfff3e3), T.MathUtils.smoothstep(h, 0, 28))
    ambient.intensity = 0.91 + day * 0.57
    ambient.color.set(0x7394d8).lerp(new T.Color(0xc4dcff), day)
    ambient.groundColor.set(0x454679).lerp(new T.Color(0xcbbca8), day)
    scene.fog.color.set(0x26375e).lerp(new T.Color(0xb6d0ed), day)
    if (
      anchor.distanceTo(cam.position) > 20 ||
      Math.abs(ms - shadowTime) > 45000
    ) {
      anchor.copy(cam.position)
      shadowTime = ms
      const radius = T.MathUtils.clamp(
        77 + Math.max(0, cam.position.y - 12) * 2.15,
        77,
        288,
      )
      Object.assign(sun.shadow.camera, {
        left: -radius,
        right: radius,
        top: radius,
        bottom: -radius,
      })
      sun.shadow.camera.updateProjectionMatrix()
      sun.target.position.set(anchor.x, 0, anchor.z)
      sun.position.copy(sun.target.position).addScaledVector(U.sol.value, 300)
      renderer.shadowMap.needsUpdate = true
    }
    sky.visible = day < 0.99
    if (sky.visible && Math.abs(last - ms) > 12000) {
      last = ms
      let lst = sidereal(ms)
      stars.forEach(([ra, dec], i) => {
        let p = horizontal(lst - ra, dec)
        for (let j = 0; j < 3; j++) xyz[i * 3 + j] = 30000 * p[j]
      })
      geo.attributes.position.needsUpdate = true
    }
  }
}
