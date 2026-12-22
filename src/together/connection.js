import { protocol, parseInvite } from './protocol'

import { forget, remember } from './owned'
export function invitation(hash) {
  return hash.startsWith('#invite=') ? parseInvite(hash.slice(8)) : undefined
}
export function connect({ room, key, ownerKey }, create, receive, change, closed) {
  let socket,
    heartbeat,
    timer,
    watchdog,
    token,
    lastReply,
    sentAt,
    attempts = 0,
    finished = false
  function stopTimers() {
    clearInterval(heartbeat)
    clearTimeout(timer)
    clearTimeout(watchdog)
  }
  function wake() {
    if (!document.hidden && socket?.readyState === WebSocket.OPEN) {
      // Give a backgrounded tab a full interval to receive a reply after resuming.
      lastReply = performance.now()
      socket.send(JSON.stringify({ type: 'resync' }))
    }
  }
  function end(reason) {
    if (finished) return
    finished = true
    stopTimers()
    window.removeEventListener('pagehide', leave)
    document.removeEventListener('visibilitychange', wake)
    closed(reason)
  }
  function send(data) {
    if (finished || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 16384)
      return false
    socket.send(JSON.stringify(data))
    return true
  }
  function leave() {
    send({ type: 'leave' })
    end()
    socket?.close(4000, 'Left the room')
  }
  function open() {
    if (finished) return
    const url = new URL('/_room/' + room, location.href)
    url.protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const action = token ? 'return' : create ? 'create' : ownerKey ? 'owner' : 'join'
    const current = (socket = new WebSocket(url, [
      protocol,
      action,
      key,
      ...(token ? [token] : ownerKey ? [ownerKey] : []),
    ]))
    change(token ? 'Reconnecting…' : 'Connecting…')
    watchdog = setTimeout(() => current.close(4010, 'No reply'), 8000)
    current.onmessage = (e) => {
      if (current !== socket || finished) return
      lastReply = performance.now()
      if (e.data === 'pong') return
      const message = JSON.parse(e.data)
      if (message.type === 'clock' && sentAt !== undefined) {
        const roundTrip = lastReply - sentAt
        if (roundTrip < 2000) message.delay = roundTrip / 2
        sentAt = undefined
      }
      if (message.type === 'joined') {
        stopTimers()
        token = message.token
        if (message.moveFrames) current.send('move-frames')
        attempts = 0
        const ping = () => {
          sentAt = performance.now()
          current.send('ping')
        }
        ping()
        heartbeat = setInterval(() => {
          if (current.readyState !== WebSocket.OPEN) return
          if (performance.now() - lastReply > 24000 && !document.hidden)
            current.close(4010, 'No reply')
          else ping()
        }, 8000)
        const owner = !!message.ownerKey
        const saved = owner && remember({ room, key }, message.ownerKey)
        receive({ type: 'joined', id: message.id, owner, saved })
      } else receive(message)
    }
    current.onclose = (e) => {
      if (finished || current !== socket) return
      stopTimers()
      if (e.code === 4004) {
        forget(room)
        return end('This world was deleted by its owner.')
      }
      if (e.code === 4003 || e.code === 4000 || !token || attempts >= 5)
        return end(
          e.code === 4003
            ? 'That invitation is closed, full or expired.'
            : 'Connection lost. You are playing solo.',
        )
      change('Reconnecting…')
      timer = setTimeout(open, 600 * 2 ** attempts++)
    }
  }
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('pagehide', leave)
  open()
  return { send, leave }
}
