// Read-only. Never open a room or disclose a room identifier.
import { protocol } from '../../src/together/protocol.js'

export async function health(port, rooms, request = fetch) {
  const failures = []
  async function check(label, target, path, read) {
    try {
      const response = await request('http://127.0.0.1:' + target + path, {
        signal: AbortSignal.timeout(5000), redirect: 'error',
      })
      if (!response.ok) throw Error('HTTP ' + response.status)
      return await read(response)
    } catch (error) {
      failures.push(label + ' (' + target + ') ' + error.message)
    }
  }
  async function room(response) {
    const data = await response.json()
    if (data.service !== 'campus-rooms' || data.protocol !== protocol)
      throw Error('expected campus-rooms protocol ' + protocol)
  }
  const [revision] = await Promise.all([
    check('frontend', port, '/', async response => {
      const stamp = (await response.text()).match(/data-release="([a-f0-9]{20})"/)?.[1]
      if (!stamp) throw Error('missing release stamp')
      return stamp
    }),
    check('Worker', rooms, '/_room/status', room),
    check('gateway', port, '/_room/status', room),
  ])
  if (failures.length) throw Error(failures.join('\n'))
  return { revision, protocol }
}

if (import.meta.main) {
  try {
    console.log(await health(Number(process.env.PORT || 4192), Number(process.env.ROOM_PORT || 4292)))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
