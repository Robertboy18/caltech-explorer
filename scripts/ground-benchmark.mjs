// Node 24. Compare the two tile builders on the same loaded campus survey.
// This times the CPU packing step, not frame rate, workers or the GPU.
import { createServer } from 'vite'
import * as T from 'three'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' })
try {
  const { grid } = await vite.ssrLoadModule('/tests/terrainFixture.js')
  const { ranges, tileMesh } = await vite.ssrLoadModule('/src/engine/distance.js')
  const { groundTiles } = await vite.ssrLoadModule('/src/engine/groundTiles.js')
  const g = new T.BufferGeometry()
  g.setAttribute('position', grid.p)
  g.setIndex(new T.BufferAttribute(grid.index, 1))
  const camera = new T.PerspectiveCamera(62, 1200 / 740, 0.2, 34000)
  const poses = [
    [80, 60, 172, -0.45],
    [0, 100, 0, -0.5],
    [-60, 6, -166, 0],
    [164, 6, -111, 0],
    [110, 240, 140, -0.8],
    [40, 10, 50, 0],
  ]
  const trials = [
    { name: 'general', build: (s, m) => tileMesh(s, m, 225), times: [] },
    { name: 'survey', build: groundTiles, times: [] },
  ]
  for (let i = 0; i < 12; i++) {
    for (const t of trials) {
      t.scene = new T.Scene()
      const start = performance.now()
      t.build(t.scene, new T.Mesh(g), grid)
      if (i) t.times.push(performance.now() - start)
    }
    trials.reverse()
  }
  for (const { name, scene, times } of trials) {
    times.sort((a, b) => a - b)
    const bytes = scene.children.reduce((s, m) => s + m.geometry.index.array.byteLength, 0)
    const cull = ranges(scene)
    const posesSummary = poses.map(([x, y, z, pitch]) => {
      camera.position.set(x, y, z)
      let calls = 0,
        triangles = 0
      for (let a = 0; a < 72; a++) {
        camera.rotation.set(pitch, (a * Math.PI) / 36, 0, 'YXZ')
        cull(camera.position, false, camera)
        for (const m of scene.children)
          if (m.visible) {
            calls++
            triangles += Math.min(m.geometry.index.count, m.geometry.drawRange.count) / 3
          }
      }
      return {
        x,
        y,
        z,
        meanDraws: Math.round(calls / 72),
        meanTriangles: Math.round(triangles / 72),
      }
    })
    console.log(
      JSON.stringify({
        name,
        medianMs: times[5],
        bytes,
        tiles: scene.children.length,
        poses: posesSummary,
      }),
    )
  }
} finally {
  await vite.close()
}
