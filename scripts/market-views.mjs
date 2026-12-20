// SCENES=market VISUAL_ONLY=1 node scripts/realism.mjs entrance
// The three portfolio cameras are estimates. Keep the regular eye-height
// approaches separate so changing the lens can't hide a gameplay problem.
export async function marketViews({ page, go, shot, outdoor, pose, day, night, mobile }) {
  const morning = '2026-12-18T09:40:00-08:00'
  await page.addStyleTag({ content: '#hud {display:none !important}' })
  await page.evaluate((t) => {
    qa.photoMode(true)
    qa.fixed(t)
    qa.weatherAt = 14850
  }, morning)
  for (const [name, x, z, yaw, pitch] of [
    ['face', 130.2, 20.93, Math.PI, -0.043],
    ['turn', 134.92, 20.52, -2.54, 0.121],
    ['corner', 136.35, 28.95, -0.89, 0.14],
    ['dark', 132.35, 19.42, -2.768, 0.03],
  ]) {
    if (name === 'dark') await page.evaluate((t) => qa.fixed(t), night)
    await outdoor(x, z, yaw, pitch, 1.67)
    await shot(name)
  }
  await go('inside-051')
  await page.waitForSelector('body.room-view')
  if (!mobile) await page.setViewportSize({ width: 1200, height: 800 })
  async function view(name, x, z, yaw, pitch, time = morning, fov = 68, y = 1.66) {
    await page.evaluate(
      ([t, fov, y]) => {
        qa.fixed(t)
        qa.rooms.current.cam.fov = fov
        qa.rooms.point.y = y
      },
      [time, fov, y],
    )
    await pose(x, z, yaw, pitch)
    await shot(name)
  }
  await view('back', -0.15, 1.24, Math.PI, -0.069, morning, 58)
  await view('handle', -0.02, 3.74, Math.PI, -0.226)
  await view('side', 0.712, 2.16, -2.817, -0.04)
  await view('night', -0.15, 1.24, Math.PI, -0.069, night, 58)
  await view('table', -2.74, 4.36, 1.06, -0.12, day)
  await view('chair', -0.24, 3.815, -0.79, -0.42, day, 56, 1.426)
  await view('clip', -1.18, 4.37, -0.434, -0.64, day, 58, 1.36)
  if (mobile) return
  await view('knee', 0.11, 2.71, -1.22, -0.156, day, 55, 0.721)
  // Pankow Cafeteria 1, 2 and 6. Stay on the inside of the glass.
  await view('island', -2.9154, -6.39815, 2.50472, -0.00394, morning, 46.47117, 1.6833)
  await view('counter', -2.981, 3.53, 0.9135, 0.101, morning, 86.62, 1.623)
  await view('long', 1.225, -20.161, 3.382, 0.015, morning, 24.985, 1.46)
}
