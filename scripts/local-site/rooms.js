// The room server behind the local site. It answers what the Pages function
// answers in production: the availability check and the room upgrades.
import { loopback, serveRoom } from '../../rooms/entry.js'
export { CampusRoom } from '../../rooms/worker.js'

export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/_room/status') return env.ROOMS.getByName('status').fetch(url.href)
    if (!loopback(request)) return new Response(null, { status: 403 })
    return serveRoom(request, env)
  },
}
