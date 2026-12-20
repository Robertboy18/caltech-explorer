import { writeFile } from 'node:fs/promises'

// Observe a stationary fleet, leave its original shadow behind the chase
// camera and return to exactly the same view after parking.
export async function cartViews({ page, dir, go, outdoor, shot, day, night, hold, frameSample }) {
  const views = {}
  const record = async (name) => {
    await shot(name)
    views[name] = await page.evaluate(() => ({
      ...qa.last,
      position: [qa.p.x, qa.p.z, qa.p.yaw],
      cart: qa.fleet.active?.position.toArray(),
    }))
  }
  await go('carts')
  await page.evaluate((t) => {
    qa.photoMode(true)
    qa.fixed(t)
  }, day)
  for (const [name, x, z, yaw, pitch, h] of [
    ['service-side', 164.9, -109, 1.57, -0.13, 1.52],
    ['service-cab', 165.41, -107.31, 1.07, -0.13, 1.58],
    ['service-front', 166.52, -104.7, 0.43, -0.11, 1.52],
    ['service-rear', 166.9, -112.39, 2.7, -0.12, 1.56],
    ['grounds-front', 165.6, -117.31, 2.24, -0.085, 1.4],
    ['service-dusk', 166.52, -104.7, 0.43, -0.11, 1.52],
  ]) {
    if (name === 'service-dusk') await page.evaluate((t) => qa.fixed(t), night)
    await outdoor(x, z, yaw, pitch, h)
    await record(name)
  }
  await page.evaluate((t) => {
    qa.photoMode(false)
    qa.fixed(t)
  }, day)
  await go('bike')
  await go('carts')
  await page.locator('#interact').click({ timeout: 8000 })
  await page.waitForFunction(() => qa.fleet.active != null)
  await page.evaluate(() => qa.photoMode(true))
  for (const [name, yaw] of [
    ['drive', 0],
    ['seat', -1.57],
    ['windscreen', -2.69],
    ['top', 0],
  ]) {
    await page.evaluate(
      ({ yaw, name }) =>
        Object.assign(qa.p, { orbit: yaw, pitch: name === 'top' ? -0.69 : 0.06, arm: undefined }),
      { yaw, name },
    )
    await record(name)
  }
  await page.evaluate(() => Object.assign(qa.p, { orbit: 0, pitch: -0.35 }))
  await record('departure')
  const movement = await hold('w', 18)
  await record('drive-off')
  if (views['drive-off'].position[1] - views.departure.position[1] < 1.3)
    throw Error('Cart stayed in the original bay')
  await page.evaluate(() => qa.setMode(0))
  await outdoor(166.9, -112.39, 2.7, -0.12, 1.56)
  await record('old-bay')
  await outdoor(165.52, -105.7, 1.57, -0.15, 1.62)
  await record('parked')
  await writeFile(
    dir + '/carts.json',
    JSON.stringify({ views, drive: frameSample(movement, 'drive') }, null, 2),
  )
}
