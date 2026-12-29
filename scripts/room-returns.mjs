// Instrumented browser only. Keep construction time separate from waiting
// for the next rendered scene. A reference is held only within one batch.
export async function roomReturns({ page, go, settle, memory, retained }) {
  async function batch(codes) {
    await go('braun')
    await settle(12)
    const visits = await page.evaluate(async codes => {
      const rows = []
      const frames = async n => {
        for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame)
      }
      let previous
      for (const code of codes) {
        const start = performance.now()
        const arrival = qa.arrival = { indoor: true, start }
        qa.rooms.landmark(code)
        const cpu = performance.now() - start
        const room = qa.rooms.current
        if (!room || qa.rooms.location().code !== code) throw Error('Wrong destination ' + code)
        const reused = room === previous
        previous = room
        do {
          await frames(1)
          if (performance.now() - start > 15000) throw Error('No frame for ' + code)
        } while (!arrival.after)
        await frames(1)
        const next = performance.now() - start
        if (!rows.length) {
          qa.disposed = []
          const seen = new Set()
          room.scene.traverse(({geometry}) => {
            if (!geometry || seen.has(geometry)) return
            const i = seen.size
            seen.add(geometry)
            qa.disposed[i] = 0
            geometry.addEventListener('dispose', () => qa.disposed[i]++)
          })
        }
        const leave = performance.now()
        qa.rooms.leave()
        const exit = performance.now() - leave
        await frames(5)
        rows.push({ code, cpu, firstDraw: arrival.after, next, exit, reused,
          programs: qa.renderer.info.programs.length, ...qa.renderer.info.memory })
      }
      return rows
    }, codes)
    const nearby = await page.evaluate(() => qa.disposed.filter(n => n > 0).length)
    // Use a different hash from the opening pose, well outside each test site.
    await go('at=-210,350,0,-0.3,55,1')
    await settle(12)
    const released = await page.evaluate(() => qa.disposed)
    if (!released.length || released.some(n => n !== 1))
      throw Error('Expected a single disposal per geometry after leaving ' + codes[0])
    return {visits, owned: released.length, nearby, afterJump: await memory(), heap: await retained()}
  }

  const before = await retained()
  const rooms = {}
  for (const code of ['072','018','053','052','014','051'])
    rooms[code] = await batch(Array(11).fill(code))
  const alternating = []
  for (let i = 0; i < 3; i++)
    alternating.push(await batch(['072','018','053','014-8','051-1','018','072']))
  return { before, rooms, alternating }
}
