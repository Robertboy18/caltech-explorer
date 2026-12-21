import { roomPath } from '../../rooms/entry.js'
import { roomSite } from '../../src/together/availability.js'

// Bind a separate site namespace only after public rooms are approved.
// Never use the private practice gateway or its storage here.
export function onRequestGet({ request, env }) {
  const url = new URL(request.url)
  if (!roomSite(url.origin) || !env.SITE_ROOMS || url.search) return new Response(null, { status: 404 })
  if (url.pathname === '/_room/status') {
    return env.SITE_ROOMS.getByName('status').fetch(url.href)
  }
  const room = roomPath(request)
  const protocol = request.headers.get('Sec-WebSocket-Protocol')
  if (!room || !protocol || request.headers.get('Origin') !== url.origin)
    return new Response(null, { status: 403 })
  return env.SITE_ROOMS.getByName(room).fetch(url.href, {
    headers: { Upgrade: 'websocket', 'Sec-WebSocket-Protocol': protocol },
  })
}
