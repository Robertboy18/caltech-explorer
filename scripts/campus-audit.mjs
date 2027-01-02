// Run the real scene builder, including terrain, planting and street furniture.
// The exports exist only in this temporary local Vite instance.
import { chromium } from '@playwright/test'
import { createServer } from 'vite'
import assert from 'node:assert/strict'
const server = await createServer({
  // Keep the campus index transform, including the interior photo counts.
  envFile: false,
  logLevel: 'error',
  server: { host: '127.0.0.1', port: 5199 },
  plugins: [
    {
      name: 'audit-campus',
      transform(code, id) {
        if (id.endsWith('/src/main.js'))
          return code + '\nexport { data, ground, buildingAt, obstruction, wet, canRide, move }'
      },
    },
  ],
})
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForSelector('#modes .selected', { timeout: 90000 })
  const report = await page.evaluate(async () => {
    const { data, ground, buildingAt, obstruction, wet, canRide, move } = await import('/src/main.js')
    const issues = []
    const blocked = (x, z, bike = false, wheel = false) =>
      obstruction(buildingAt, wet, ground, x, z, undefined, bike, wheel)
    const ride = (x, z, yaw) => canRide(x, z, yaw, ground, (a, b, wheel) => blocked(a, b, !wheel, wheel))
    for (const [i, b] of data.buildings.entries()) {
      if (
        !Number.isFinite(b.base) ||
        !Number.isFinite(b.h) ||
        b.h <= 0 ||
        [b.p, ...b.holes].some((r) => r.length < 3 || r.some(([x, z]) => !Number.isFinite(x + z)))
      ) {
        issues.push('Invalid footprint or height #' + (i + 1))
      }
    }
    for (const v of data.visits) {
      const [x, z] = v.walk
      if (
        !Number.isFinite(x + z + v.x + v.z) ||
        blocked(x, z) ||
        !ride(x, z, Math.atan2(v.x - x, z - v.z))
      )
        issues.push('Arrival ' + v.name)
      // The underground garage and Student Activities Center have no separate exterior shell.
      if (
        v.code &&
        !['057B', '126'].includes(v.code) &&
        !data.buildings.some((b) => {
          const [l, t, r, d] = b.bounds
          return (
            (b.code === v.code || String(b.cat) === v.code) &&
            v.x > l - 2 &&
            v.x < r + 2 &&
            v.z > t - 2 &&
            v.z < d + 2
          )
        })
      )
        issues.push('Check destination ' + v.name)
    }
    const routes = [
      ['North Mudd and Arms', -225, 112.5, -106],
      ['Kerckhoff', -222, 75.72, -101.5],
      ['Avery', 135, -275.41, 204],
      ['Moore Walk', 19.6, -246.25, 92.1],
    ]
    for (const [name, x, z, end] of routes) {
      for (let u = x; u < end; u += 0.18) {
        if (
          !ride(u, z, Math.PI / 2) ||
          blocked(u, z) ||
          Math.abs(ground(u, z) - ground(u - 0.18, z)) > 0.28
        ) {
          issues.push(name + ' blocked at ' + u)
          break
        }
      }
    }
    // Walk from the north arcade down the tiled centerline. The staircase
    // treads must remain entirely to the sides of the level entrance.
    const { axle, tyreRadius } = await import('/src/gameplay/motion.js')
    const { mooreDoor } = await import('/src/world/moore/moore.js')
    for (let z = -249; z < mooreDoor.z - 0.22; z += 0.12) {
      // Put the front wheel at the sample, not the midpoint of the frame.
      const wheelZ = Math.min(z, mooreDoor.z - tyreRadius - 0.01)
      if (blocked(55.88, z) || !ride(55.88, wheelZ - axle, Math.PI) ||
          Math.abs(ground(55.88, z) - ground(55.88, z - 0.12)) > 0.08) {
        issues.push('Moore court blocked at ' + z)
        break
      }
    }
    // Cross the front plane perpendicular to each row. Endpoints run
    // in order along the facade with the gallery to the left.
    const rows = [
      ['Kerckhoff', -212.15, 77.856, -104, 77.72, 27],
      ['Arms', -104.55, 110.26, -142.32, 110.31, 9],
      ['Mudd', -162.05, 110.33, -212.04, 110.4, 12],
      ['Avery', 141.8, -273.15, 197.4, -273.15, 13],
      ['Crellin', -100.74, 59.25, -46.65, 59.25, 14],
      ['Parsons', -18.35, 60.05, 5.8, 60.05, 6],
      ['Bridge', -47.8, 123.8, -100.74, 123.8, 14],
      ['West', -142.32, 110.32, -162.05, 110.32, 5],
      ['Linde south', -47.8, 127.6, -17.1, 127.6, 9],
      ['Linde north', -17.1, 123.8, -47.8, 123.8, 9],
      ['Linde return', 3.25, 123.8, -17.1, 123.8, 5],
      ['Mall', -46.01, 55, -18.99, 55, 7],
    ]
    const { runs } = await import('/src/world/hall/arcadeClearance.js')
    const { guard, guardBays, hale } = await import('/src/world/hall/galleryPlan.js')
    const bridge = rows.find(([name]) => name === 'Bridge')
    const edges = runs.find(([left, right, face]) =>
      left === bridge[3] && right === bridge[1] && face === bridge[2])[7]
    if (edges.length !== bridge[5] + 1) throw new Error('Bridge arch count')
    let bays = 0, barriers = 0
    // Bridge's survey gives 12 wide arches followed by two narrower ones.
    // Check the pier centres too, so losing collision can't pass the audit.
    for (const x of edges.slice(1, -1)) {
      for (const bike of [false, true]) {
        barriers++
        if (!blocked(x, 124.14, bike)) issues.push('Missing Bridge pier at ' + x)
      }
    }
    for (const [name, x, z, a, b, n] of rows) {
      for (let i = 0; i < n; i++) {
        bays++
        const t = (i + 0.5) / n,
          Z = z + t * (b - z),
          dir = Math.sign(a - x)
        // The fifth opening has a fixture on the covered side.
        const X = name === 'Bridge'
          ? (edges[n - i] + edges[n - i - 1]) / 2
          : x + t * (a - x) - (name === 'Crellin' && i === 4 ? 0.45 : 0)
        // Step from the path between the Merkin planters and the piers.
        // Retain the full traversal and probe the obstructed side separately.
        const planted = name === 'Kerckhoff' && i >= 14 && i !== 20
        const railed = name === 'Mall' && guardBays.some(u => Math.abs(X - u) < 0.01)
        for (const bike of [false, true]) {
          // At the projecting well and the long central hedge there isn't
          // room to turn a bicycle on the garden side. Approach from inside
          // and stop the front tyre against the actual rim or hedge.
          const rim = planted && bike && [14, 15, 21, 22].includes(i)
          const door = bike && name === 'Bridge' && (i === 2 || i === 13)
          const along = rim ? 2 : planted ? 0.97 : 0
          const start = rim ? Z - 1.99 : Z + (1.33 - along + (door ? 0.32 : 0)) * dir
          const yaw = rim || dir < 0 ? Math.PI : 0
          const label = name + ' bay ' + (i + 1) + (bike ? ' riding' : ' walking')
          const hit = (u, v) => blocked(u, v, bike)
          const cross = (u) => {
            const p = { x: u - along, z: start }
            const approach = bike ? (x, z) => !ride(x, z, Math.PI / 2) : hit
            if (hit(p.x, start) || (along && approach(p.x, start))) issues.push(label + ' start')
            if (along) {
              move(p, along, 0, approach, false, 0.14)
              if (Math.abs(p.x - u) > 0.001) issues.push(label + ' approach')
              if (bike) {
                for (let a = 0; a <= 10; a++) {
                  if (!ride(p.x, p.z, yaw + (Math.PI / 2 - yaw) * a / 10)) {
                    issues.push(label + ' turn')
                    break
                  }
                }
              }
            }
            const stops = bike ? (x, z) => !ride(x, z, yaw) : hit
            if (stops(p.x, start)) issues.push(label + ' alignment')
            move(p, 0, rim ? 3.32 : -(3.32 - along) * dir, stops, false, 0.14)
            if (door) {
              // The Bridge door surrounds project into the far side.
              // Require 3.32 m of clear passage, then a stop at the jamb.
              if (Math.abs(p.z - start - 3.32) > 0.001) issues.push(label + ' passage')
              move(p, 0, 0.64, stops, false, 0.14)
            }
            return p.z
          }
          if (planted) {
            barriers++
            if (!hit(X, Z + 1.33)) issues.push(label + ' missing planter')
          }
          let end = cross(X)
          if (rim || door) {
            barriers++
            const edge = (rim ? (i < 16 ? 78.545 : 78.68) : (i === 2 ? 126.674 : 126.719)) - axle - tyreRadius
            if (end > edge + 0.001 || end < edge - 0.14) issues.push(label + ' tyre stop at ' + end)
            continue
          }
          if (railed) {
            // Every guarded opening must stop at the rail, and the bust's at
            // its pedestal. Cross by the nearer stair from the same path.
            barriers++
            const bust = Math.abs(X - hale.x) < 0.01
            const back = bust ? hale.z + hale.depth / 2 : guard.z + guard.depth / 2
            const edge = back + (bike ? axle + tyreRadius : 0.22)
            if (end < edge - 0.001 || end > edge + 0.14) issues.push(label + ' guard')
            end = cross(X > hale.x ? -24.78 : -40.22)
          }
          if (Math.abs(end - Z + 1.99 * dir) > 0.001) issues.push(label)
        }
      }
    }
    return {
      footprints: data.buildings.length,
      arrivals: data.visits.length,
      bays,
      barriers,
      walks: routes.length + 1,
      issues,
    }
  })
  console.log(report)
  assert.deepEqual([...errors, ...report.issues], [])
} finally {
  await browser?.close()
  await server.close()
}
