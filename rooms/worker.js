import { DurableObject } from 'cloudflare:workers'
import { protocol, validID } from '../src/together/protocol.js'
import {
  lobby,
  enter,
  leave,
  prune,
  handle,
  snapshot,
  persist,
  attachment,
  restore,
} from './state.js'

const denied = () => new Response('Open a local room from the simulator.', { status: 403 })
export default {
  fetch(request, env) {
    const url = new URL(request.url)
    if (!url.pathname.startsWith('/_room/')) return new Response(null, { status: 404 })
    const room = url.pathname.split('/')[2]
    if (
      !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) ||
      request.headers.get('Origin') !== url.origin ||
      request.headers.get('Upgrade')?.toLowerCase() !== 'websocket' ||
      !validID(room) ||
      url.pathname !== '/_room/' + room
    )
      return denied()
    const id = env.ROOMS.idFromName(room)
    return env.ROOMS.get(id).fetch(request)
  },
}

const options = { status: 101, headers: { 'Sec-WebSocket-Protocol': protocol } }
export class CampusRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    const saved = ctx.storage.kv.get('room')
    this.sockets = new Map()
    const attachments = []
    for (const ws of ctx.getWebSockets()) {
      const ticket = ws.deserializeAttachment()
      if (ticket) {
        this.sockets.set(ticket.id, ws)
        attachments.push(ticket)
      }
    }
    if (saved) {
      this.state = restore(saved, attachments, Date.now())
      // Persist missing connections and arm their deadlines even when a
      // rejected upgrade is the only request that wakes this room.
      this.save()
    }
  }
  fetch(request) {
    // Credentials travel in the upgrade, never in a request URL. The
    // server acknowledges only the application protocol.
    const [version, action, key, token] =
      request.headers.get('Sec-WebSocket-Protocol')?.split(/,\s*/) || []
    if (
      version !== protocol ||
      !['create', 'join', 'return'].includes(action) ||
      !validID(key) ||
      (action === 'return' && !validID(token))
    )
      return denied()
    const { 0: client, 1: server } = new WebSocketPair()
    const now = Date.now()
    const state = this.state
    if (state) prune(state, now)
    const fresh = action === 'create'
    const room = fresh ? lobby(key) : state
    const member =
      room &&
      (fresh ? !state?.players.length : !!state?.players.length) &&
      enter(room, key, action === 'return' ? token : null, now)
    if (!member) {
      server.accept()
      server.close(4003, 'Invite unavailable, room locked or full.')
      return new Response(null, { ...options, webSocket: client })
    }
    this.state = room
    this.ctx.acceptWebSocket(server)
    this.sockets.set(member.id, server)
    this.send(server, { type: 'joined', id: member.id, token: member.token })
    this.save()
    return new Response(null, { ...options, webSocket: client })
  }
  send(ws, event) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(event))
  }
  save() {
    const s = this.state
    // An empty room cannot accept a stale invitation. Reap it on the
    // same grace period as a lost socket, even when no tab comes back.
    if (!s.players.length) {
      this.ctx.storage.kv.delete('room')
      this.state = undefined
      return
    }
    this.ctx.storage.kv.put('room', persist(s))
    let next = Infinity
    const state = snapshot(s)
    for (const p of s.players) {
      if (p.until) {
        next = Math.min(next, p.until)
        continue
      }
      if (p.pending) next = Math.min(next, p.pending.expires)
      const ws = this.sockets.get(p.id)
      if (!ws) continue
      ws.serializeAttachment(attachment(p))
      this.send(ws, state)
    }
    if (Number.isFinite(next)) this.ctx.storage.setAlarm(next)
  }
  alarm() {
    if (!this.state) return
    prune(this.state, Date.now())
    this.save()
  }
  member(ws) {
    const id = ws.deserializeAttachment()?.id
    if (this.sockets.get(id) === ws) return this.state?.players.find((p) => p.id === id)
  }
  disconnect(ws, explicit) {
    const p = this.member(ws)
    if (!p) return
    this.sockets.delete(p.id)
    const withdrawn = leave(this.state, p, Date.now(), explicit)
    for (const id of withdrawn)
      this.send(this.sockets.get(id), {
        type: 'notice',
        text: 'Host left. Your message was discarded.',
      })
    this.save()
  }
  webSocketClose(ws, code) {
    this.disconnect(ws, code === 4000)
    // A hibernatable socket is already CLOSING when the client asks to
    // leave. Acknowledge its frame so the browser can start reconnecting.
    if (code === 1000 || (code >= 3000 && code < 5000)) ws.close(code)
    else if (code !== 1006) ws.close()
  }
  webSocketError(ws) {
    this.disconnect(ws, false)
  }
  webSocketMessage(ws, raw) {
    const p = this.member(ws)
    if (!p) return
    if (typeof raw !== 'string' || raw.length > 1024) return ws.close(1009, 'Short messages only')
    if (raw === 'ping') return ws.send('pong')
    let msg
    try {
      msg = JSON.parse(raw)
    } catch {
      return ws.close(1007, 'Expected JSON')
    }
    if (msg?.type === 'leave') {
      this.disconnect(ws, true)
      return ws.close(4000, 'Left the room')
    }
    const result = handle(this.state, p, msg, Date.now())
    if (!result) {
      if (['board', 'check', 'chat'].includes(msg?.type))
        this.send(ws, {
          type: 'notice',
          text:
            msg.type === 'board'
              ? 'That seat is unavailable.'
              : msg.type === 'check'
                ? 'Move closer to the checkpoint on foot or by bike.'
                : 'Message held back. Wait a moment and keep it short.',
        })
      return
    }
    if (result.kick) {
      this.sockets.get(result.kick)?.close(4003, 'Removed by the host.')
      this.sockets.delete(result.kick)
    }
    if (result.save) this.save()
    else {
      ws.serializeAttachment(attachment(p))
      if (msg.type === 'judge') {
        const sender = this.state.players.find((v) => v.id === msg.id)
        if (sender) this.sockets.get(sender.id)?.serializeAttachment(attachment(sender))
      }
      if (result.event.type === 'review') {
        this.send(ws, { type: 'notice', text: 'Sent for host review.' })
        const deadlines = this.state.players.map((p) => p.until || p.pending?.expires || Infinity)
        this.ctx.storage.setAlarm(Math.min(...deadlines))
      }
      for (const [id, socket] of this.sockets)
        if (result.except !== id && (!result.to || result.to.includes(id)))
          this.send(socket, result.event)
    }
  }
}
