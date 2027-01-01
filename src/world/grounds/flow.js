import * as T from 'three'
import { dimAtNight } from '../../engine/lighting'

export const flowTime = { value: 0 }

// A single immutable point cloud per basin. The GPU advances each drop
// along a ballistic path, with flight time determined by gravity.
export function jets(scene, x, y, z) {
  const starts = [],
    paths = [],
    timing = []
  return {
    stream(a, b, c, dx, dy, dz, rise, count = 1) {
      const duration = Math.sqrt(Math.max(0.02, (8 * rise) / 9.81))
      const seed = (timing.length / 3) * 0.618034
      for (let i = 0; i < count; i++) {
        starts.push(a, b, c)
        paths.push(dx, dy, dz)
        timing.push((i / count + seed) % 1, 1 / duration, rise)
      }
    },
    build(radius, size = .052, opacity = .78) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(starts, 3))
      g.setAttribute('path', new T.Float32BufferAttribute(paths, 3))
      g.setAttribute('flight', new T.Float32BufferAttribute(timing, 3))
      g.boundingSphere = new T.Sphere(new T.Vector3(), radius)
      const mat = new T.PointsMaterial({
        size,
        color: 0xd9f5ff,
        transparent: true,
        opacity,
        depthWrite: false,
      })
      mat.onBeforeCompile = (s) => {
        s.uniforms.seconds = flowTime
        s.vertexShader =
          'attribute vec3 path,flight; uniform float seconds; varying float shine;\n' +
          s.vertexShader.replace(
            '#include <begin_vertex>',
            `
          float t=fract(flight.x+seconds*flight.y);
          vec3 transformed=position+t*path;
          transformed.y+=4.*flight.z*t*(1.-t);
          shine=.73+.27*sin(47.*t+flight.x*11.);
        `,
          )
        s.fragmentShader =
          'varying float shine;\n' +
          s.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          diffuseColor.a*=shine*(1.-smoothstep(.31,.5,length(gl_PointCoord-.5)));
          #include <opaque_fragment>
        `,
          )
      }
      const cloud = new T.Points(g, dimAtNight(mat))
      cloud.position.set(x, y, z)
      cloud.userData.jetRadius = radius
      scene.add(cloud)
    },
  }
}

export function fountainClock(scene) {
  const animated = scene.children.filter((o) => o.userData.jetRadius || o.userData.flowRadius)
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    bounds = new T.Sphere()
  return (now, cam, low) => {
    flowTime.value = (now * 0.001) % 4096
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    )
    let nearby = false
    for (const cloud of animated) {
      const r = cloud.userData.jetRadius ?? cloud.userData.flowRadius
      const distance = cam.position.distanceTo(cloud.position) - r
      // Only particle sprays disappear at a distance. The solid stone stays.
      if (cloud.userData.jetRadius) cloud.visible = distance < (low ? 55 : 110)
      if (
        distance < (low ? 20 : 38) &&
        frustum.intersectsSphere(bounds.set(cloud.position, r))
      )
        nearby = true
    }
    return nearby
  }
}
