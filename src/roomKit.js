import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'

// All the room's material maps are owned by the room. A batch may be shared
// by hundreds of individual objects, but it has just one GPU allocation.
export function painted(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function oak(random) {
  const texture = painted(512, 512, (c) => {
    c.fillStyle = '#ffe3bd'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 2300; i++) {
      const x = random() * 512,
        y = random() * 512,
        n = random() * 280
      c.fillStyle = i % 3 ? '#74380f16' : '#fff6df2c'
      for (let j = 0; j < 3; j++) c.fillRect(x, y - j * 512, 0.6 + random() * 2, n)
    }
    for (let i = 0; i < 28; i++) {
      const x = random() * 512
      c.fillStyle = '#7b390b18'
      c.fillRect(x, 0, random() * 10, 512)
    }
  })
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  return texture
}

export function roomKit(seed) {
  const scene = new T.Scene(),
    assembly = new T.Group(),
    parts = new Map()
  const blocks = [],
    contacts = [],
    seats = []
  scene.add(assembly)
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const surface = {
    metal: () => new T.MeshPhongMaterial({ color: 0xffffff, specular: 0x898985, shininess: 36 }),
    light: () => new T.MeshBasicMaterial(),
    glass: () =>
      new T.MeshPhongMaterial({
        transparent: true,
        opacity: 0.135,
        depthWrite: false,
        specular: 0xffffff,
        shininess: 77,
      }),
    wood: () => {
      const grain = oak(random)
      return new T.MeshPhongMaterial({
        map: grain,
        bumpMap: grain,
        bumpScale: 0.0021,
        specular: 0x261a10,
        shininess: 17,
      })
    },
  }
  // Angles are in radians. Yaw, then local pitch and roll.
  function put(shape, x, y, z, w, h, d, color, finish = 'matte', yaw = 0, pitch = 0, roll = 0) {
    const key = shape + '-' + finish
    if (!parts.has(key)) parts.set(key, { shape, finish, items: [] })
    parts.get(key).items.push([x, y, z, w, h, d, color, yaw, pitch, roll])
  }
  const box = (...args) => put('box', ...args)
  const drum = (...args) => put('drum', ...args)
  const oval = (...args) => put('oval', ...args)
  const cone = (...args) => put('cone', ...args)
  function solid(x, z, w, d, shadow = true) {
    blocks.push([x, z, w / 2, d / 2])
    if (shadow) contact(x, z, w, d)
  }
  function contact(x, z, w, d, opacity = 0.36) {
    contacts.push([x, z, w, d, opacity])
  }
  function blocked(x, z) {
    return blocks.some(([a, b, w, d]) => Math.abs(x - a) < w + 0.23 && Math.abs(z - b) < d + 0.23)
  }
  function panel(x, y, z, w, h, texture, yaw = 0, pitch = 0) {
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map: texture,
        alphaTest: 0.35,
      }),
    )
    mesh.position.set(x, y, z)
    mesh.rotation.set(pitch, yaw, 0, 'YXZ')
    assembly.add(mesh)
    return mesh
  }
  function finish(target = assembly) {
    const materials = []
    const obj = new T.Object3D(),
      color = new T.Color()
    for (const { shape, finish, items } of parts.values()) {
      const geometry =
        shape === 'oval'
          ? new T.SphereGeometry(0.5, 10, 7)
          : shape === 'drum'
            ? new T.CylinderGeometry(0.5, 0.5, 1, 16)
            : shape === 'cone'
              ? new T.CylinderGeometry(0.39, 0.5, 1, 12)
              : new T.BoxGeometry()
      const material = surface[finish]?.() || new T.MeshLambertMaterial()
      materials.push(material)
      const mesh = new T.InstancedMesh(geometry, material, items.length)
      mesh.name = shape + ' ' + finish
      items.forEach(([x, y, z, w, h, d, tint, yaw, pitch, roll], i) => {
        obj.position.set(x, y, z)
        obj.rotation.set(pitch, yaw, roll, 'YXZ')
        obj.scale.set(w, h, d)
        obj.updateMatrix()
        mesh.setMatrixAt(i, obj.matrix)
        mesh.setColorAt(i, color.set(tint))
      })
      target.add(mesh)
    }
    parts.clear()
    return materials
  }
  function dispose() {
    const resources = new Set()
    scene.traverse((o) => {
      if (!o.isMesh) return
      resources.add(o.geometry)
      if (o.isInstancedMesh || o.isReflector) resources.add(o)
      if (!o.isReflector) resources.add(o.material)
      if (o.material.map) resources.add(o.material.map)
    })
    resources.forEach((r) => r.dispose())
    scene.clear()
  }
  return {
    scene,
    assembly,
    random,
    solid,
    contact,
    blocked,
    contacts,
    seats,
    panel,
    box,
    drum,
    cone,
    oval,
    finish,
    dispose,
  }
}

// Take a small local reflection at the counter. The probe excludes reflective
// meshes and the planar mirror itself so it never samples its render target.
// Keep the same map until a substantial change from daytime to night.
export function counterProbe(scene, materials, dry) {
  const reflect = materials.filter((m) => m.isMeshPhongMaterial && !m.map)
  const excluded = []
  scene.traverse((obj) => {
    if (obj.isReflector || reflect.includes(obj.material)) excluded.push(obj)
  })
  let target, probe, bright
  function attach(map) {
    for (const mat of reflect) {
      if (mat.envMap === map) continue
      mat.envMap = map
      mat.combine = T.MixOperation
      mat.reflectivity = mat.transparent ? 0.39 : 0.195
      mat.needsUpdate = true
    }
  }
  function update(renderer, day, low) {
    if (!renderer || low) return attach(null)
    const next = day > (bright === undefined ? 0.5 : bright ? 0.23 : 0.77)
    if (next === bright) return attach(target.texture)
    if (!probe) {
      target = new T.WebGLCubeRenderTarget(96, {
        generateMipmaps: true,
        minFilter: T.LinearMipmapLinearFilter,
      })
      probe = new T.CubeCamera(0.07, 66, target)
      probe.position.set(1.17, 1.59, 0.235)
      probe.layers.enable(2)
    }
    const visibility = excluded.map((o) => o.visible)
    const shadows = renderer.shadowMap.needsUpdate,
      wasDry = dry.visible
    try {
      for (const obj of excluded) obj.visible = false
      dry.visible = true
      renderer.shadowMap.needsUpdate = false
      probe.update(renderer, scene)
    } finally {
      renderer.shadowMap.needsUpdate = shadows
      dry.visible = wasDry
      excluded.forEach((obj, i) => {
        obj.visible = visibility[i]
      })
    }
    attach(target.texture)
    bright = next
  }
  return { update, clear: () => attach(null), dispose: () => target?.dispose() }
}

// Bake two scales of contact shading into polished, finely scored concrete.
// The reflection is intentionally diffuse. Low uses the same floor without
// the extra pass and without changing the position of any objects.
export function polishedFloor({ scene, random, contacts }, left, back, width, depth) {
  const texture = painted(1024, 1536, (c, w, h) => {
    c.fillStyle = '#95897e'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 38000; i++) {
      c.fillStyle = i % 2 ? '#ffffff0e' : '#382e2010'
      c.fillRect(random() * w, random() * h, random() * 3, random() * 2)
    }
    c.scale(w / width, h / depth)
    c.translate(-left, -back)
    c.fillStyle = '#261c0d32'
    for (let z = back; z < back + depth; z += 2.34) c.fillRect(left, z, width, 0.009)
    for (let x = left; x < left + width; x += 2.34) c.fillRect(x, back, 0.009, depth)
    for (const [x, z, a, b, opacity] of contacts) {
      c.shadowColor = '#241910'
      c.fillStyle = '#241910'
      for (const blur of [28, 7]) {
        c.globalAlpha = opacity * (blur === 7 ? 0.94 : 0.64)
        c.shadowBlur = blur
        c.fillRect(x - a / 2, z - b / 2, a, b)
      }
    }
  })
  const plane = new T.PlaneGeometry(width, depth)
  const dry = new T.Mesh(plane, new T.MeshBasicMaterial({ map: texture }))
  dry.rotation.x = -Math.PI / 2
  dry.position.set(left + width / 2, 0, back + depth / 2)
  const shader = {
    ...Reflector.ReflectorShader,
    vertexShader: `
      uniform mat4 textureMatrix;
      varying vec4 projection;
      varying vec2 coord;
      varying vec3 viewPos, floorNormal;
      void main(){
        coord=uv;
        projection=textureMatrix*vec4(position,1.);
        vec4 p=modelViewMatrix*vec4(position,1.);
        viewPos=p.xyz; floorNormal=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform sampler2D tDiffuse, slab;
      uniform float daylight;
      uniform vec3 sun;
      varying vec4 projection;
      varying vec2 coord;
      varying vec3 viewPos, floorNormal;
      void main() {
        float fresnel=1.-abs(dot(normalize(viewPos),floorNormal));
        vec2 st=projection.xy/projection.w;
        vec3 blur=vec3(0.);
        for(int i=-2;i<=2;i++) {
          for(int j=-1;j<=1;j++) {
            blur+=texture2D(tDiffuse,st+vec2(float(j)*.003,float(i)*.005)).rgb;
          }
        }
        vec3 base=texture2D(slab,coord).rgb;
        // The east glazing and north entrance are the main sources of fill.
        float fill=exp(-coord.x*5.)+.72*exp(-coord.y*8.);
        vec3 lit=base*mix(vec3(.53,.44,.37),vec3(.58,.58,.61)+fill*.95,daylight);
        // Intersect the ray to the sun with the east window. Keep the
        // shadow bands in world space so they never slide with the camera.
        float distanceToGlass=coord.x*15.08/max(.01,-sun.x);
        vec2 at=vec2(0.,5.41-coord.y*27.41)+distanceToGlass*sun.yz;
        float bay=abs(fract((at.y-5.38)/1.437+.5)-.5);
        float opening=smoothstep(.2,.27,at.x)*(1.-smoothstep(3.85,4.,at.x));
        opening*=1.-smoothstep(5.3,5.4,at.y);
        opening*=smoothstep(.02,.057,bay)*smoothstep(.02,.08,abs(at.x-3.19));
        lit+=base*vec3(1.17,1.06,.92)*opening*smoothstep(.01,.26,-sun.x)*daylight;
        gl_FragColor=vec4(mix(lit,blur/15.,.115+.235*fresnel*fresnel),1.);
        #include <colorspace_fragment>
      }`,
  }
  const mirror = new Reflector(plane, {
    shader,
    textureWidth: 384,
    textureHeight: 240,
    multisample: 0,
  })
  mirror.material.uniforms.slab = { value: texture }
  mirror.material.uniforms.daylight = { value: 1 }
  mirror.material.uniforms.sun = { value: new T.Vector3() }
  mirror.position.copy(dry.position)
  mirror.rotation.copy(dry.rotation)
  scene.add(mirror, dry)
  function update(daylight, low, dir) {
    mirror.material.uniforms.sun.value.set(-dir[0], dir[1], -dir[2])
    dry.visible = low
    mirror.visible = !low
    mirror.material.uniforms.daylight.value = daylight
    dry.material.color.setScalar(0.5 + daylight * 0.55)
  }
  return { mirror, dry, update }
}
