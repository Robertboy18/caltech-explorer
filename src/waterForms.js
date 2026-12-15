import * as T from 'three'

// Water Forms 1991, east basin. The folded outlines and spray heights
// are approximations from the pool photograph, in campus metres.
function sculpture(b, y) {
  const pt = (u, v, h) => [-22 + u, y + h, 92 + v]
  for (const side of [-1, 1]) {
    const root = pt(0, 0, .3)
    const tip = pt(side * 3.05, side * .44, 1.14)
    const fold = pt(side * 1.45, -side * .36, .49)
    const wing = pt(side * 1.95, -side * 1.32, .84)
    const keel = pt(side * 1.61, side * .55, .19)
    b.quad(root, fold, tip, keel, '#8a99a5')
    b.quad(root, wing, tip, fold, '#d8dfe0')
    b.quad(keel, tip, pt(side * 2.17, side * .53, .42), root, '#465461')
    b.cyl(-22 + side * 1.39, y + .13, 92, .16, .43, '#41484e')
    // Rolled inner sheets curl around the centre jet.
    const curl = (i, t) => {
      const a = i * Math.PI / 13
      return pt(side * (.63 + .81 * t + .56 * Math.cos(a)),
        side * (.71 - t * 1.29), .54 + .29 * Math.sin(a) + .12 * t)
    }
    for (let i = 0; i < 21; i++)
      b.quad(curl(i, 0), curl(i + 1, 0), curl(i + 1, 1), curl(i, 1), '#aab8c4')
  }
}

function spray(scene, y) {
  const seeds = []
  for (let i = 0; i < 2300; i++)
    seeds.push((i * .618034) % 1, (i * .754878) % 1, (i * .324718) % 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 5)
  const clock = { value: 0 }
  const points = new T.Points(geo, new T.ShaderMaterial({
    uniforms: { clock }, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float clock;
      void main(){
        float a=position.y*6.283185;
        float r=position.z;
        bool plume=r<.64;
        float t=fract(position.x+clock*(plume?.72:1.13));
        float radius=plume ? (.04+.73*r)*t : (1.2+r*1.72)*t;
        float rise=plume ? 2.3+.94*sin(r*38.) : .46;
        vec3 p=vec3(cos(a)*radius,.53*(1.-t)+4.*rise*t*(1.-t),sin(a)*radius);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(20./max(1.,-view.z),1.,3.);
      }`,
    fragmentShader: `
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.82,.93,1.,.53*(1.-smoothstep(.15,.5,d)));
      }`,
  }))
  points.position.set(-22, y, 92)
  points.onBeforeRender = () => { clock.value = performance.now() * .001 }
  scene.add(points)
}

function flag(scene, b, y) {
  // Semicircular apron traced in the Facilities water polygon.
  b.cyl(-11.52, y + .02, 91.74, 2.01, .23, '#dfd3bc')
  b.cyl(-12, y + 6.84, 91.74, .097, 13.65, '#d7dbd9')
  b.cyl(-12, y + .28, 91.74, .24, .32, '#aaa79d')
  b.cyl(-12, y + 13.73, 91.74, .14, .15, '#cba35a')
  const canvas = document.createElement('canvas')
  canvas.width = 988
  canvas.height = 520
  const c = canvas.getContext('2d')
  for (let i = 0; i < 13; i++) {
    c.fillStyle = i % 2 ? '#fffaf0' : '#ba1837'
    c.fillRect(0, i * 40, 988, 40)
  }
  c.fillStyle = '#283767'
  c.fillRect(0, 0, 395, 280)
  c.fillStyle = '#ffffff'
  for (let row = 0; row < 9; row++)
    for (let col = 0; col < 6 - row % 2; col++) {
      c.beginPath()
      for (let k = 0; k < 10; k++) {
        const a = k * Math.PI / 5, r = k % 2 ? 4.6 : 11
        c.lineTo((1 + row % 2 + 2 * col) * 33 + r * Math.sin(a),
          (row + 1) * 28 - r * Math.cos(a))
      }
      c.fill()
    }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const cloth = new T.PlaneGeometry(4.18, 2.2, 36, 10)
  cloth.translate(2.09, -1.1, 0)
  const mesh = new T.Mesh(cloth, new T.MeshLambertMaterial({ map, side: T.DoubleSide }))
  mesh.position.set(-12, y + 13.5, 91.74)
  mesh.rotation.y = -2.38
  mesh.castShadow = true
  const p = cloth.attributes.position
  mesh.onBeforeRender = () => {
    const t = performance.now() * .003
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = cloth.attributes.uv.getY(i)
      p.setY(i, 2.2 * (v - 1) - .095 * u + .026 * u * Math.sin(3 * u - t))
      p.setZ(i, .094 * u * Math.sin(3.6 * u + v - t))
    }
    p.needsUpdate = true
    cloth.computeVertexNormals()
  }
  scene.add(mesh)
}

export function waterForms(scene, b, level) {
  sculpture(b, level)
  spray(scene, level)
  flag(scene, b, level)
}
