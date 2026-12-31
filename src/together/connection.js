import { protocol, parseInvite, closeMessage } from './protocol'

import { closedOn, remember, visited } from './owned'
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
    deadline,
    command = 0,
    attempts = 0,
    rejoining = false,
    finished = false
  // Match the room, which holds a dropped seat for half an hour.
  const patience = 30 * 60000
  // The room no longer has our seat. Walk back in through the front door.
  function startOver() {
    token = undefined
    deadline = Date.now() + patience
    rejoining = true
    attempts = 0
    command = 0
  }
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
    window.removeEventListener('pagehide', hidden)
    window.removeEventListener('online', online)
    window.removeEventListener('offline', offline)
    document.removeEventListener('visibilitychange', wake)
    closed(reason)
  }
  function send(data) {
    if (finished || socket?.readyState !== WebSocket.OPEN || socket.bufferedAmount > 16384)
      return false
    socket.send(JSON.stringify({ ...data, command: ++command }))
    return true
  }
  // A page kept for the back button is only asleep.
  function hidden(e) {
    if (!e.persisted) leave()
  }
  function leave() {
    send({ type: 'leave' })
    end()
    socket?.close(4000, 'Left the room')
  }
  function offline() {
    if (finished || (!token && !rejoining)) return
    if (socket.readyState === WebSocket.OPEN) socket.close(4010, 'Offline')
    change('Offline. Waiting to reconnect…')
  }
  function online() {
    if (!deadline || finished || socket?.readyState === WebSocket.CONNECTING) return
    clearTimeout(timer)
    timer = setTimeout(open, 0)
  }
  function open() {
    if (finished) return
    if (token && deadline && Date.now() >= deadline) startOver()
    if (navigator.onLine === false) {
      if (!token && !rejoining) {
        // Let begin() assign its connection before the close callback clears it.
        queueMicrotask(() => end('Offline. Connect to the internet and try again.'))
        return
      }
      change('Offline. Waiting to reconnect…')
      // The online event resumes sooner than this.
      timer = setTimeout(open, Math.max(1000, (deadline ?? Date.now() + patience) - Date.now()))
      return
    }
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
        deadline = undefined
        rejoining = false
        token = message.token
        // A world made just now is reopened as its owner, never made again.
        create = false
        ownerKey = message.ownerKey ?? ownerKey
        if (!message.ownerKey) visited({ room, key })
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
        const buildingSpaces = message.buildingSpaces === true
        receive({
          type: 'joined', id: message.id, owner, saved,
          football: message.football, tours: message.tours, phones: message.phones,
          headings: message.headings, races: message.races, hideseek: message.hideseek,
          buildingSpaces, librarySpaces: buildingSpaces && message.librarySpaces === true,
          extendedVisits: buildingSpaces && message.extendedVisits === true,
          techHub: buildingSpaces && message.techHub === true,
        })
      } else receive(message)
    }
    current.onclose = (e) => {
      if (finished || current !== socket) return
      stopTimers()
      closedOn(room, e.code)
      if (e.code === 4011) {
        startOver()
        change('Rejoining…')
        timer = setTimeout(open, 600)
        return
      }
      const message = closeMessage(e.code)
      // A busy room is worth waiting out when we are only coming back.
      if (message && !(rejoining && e.code === 4009)) return end(message)
      const gone = !token && (!rejoining || Date.now() >= deadline)
      if (gone) return end('Room unavailable. Check your connection and reload for updates.')
      deadline ??= Date.now() + patience
      change(navigator.onLine === false ? 'Offline. Waiting to reconnect…' : 'Reconnecting…')
      timer = setTimeout(open, Math.max(0, Math.min(deadline - Date.now(), 5000, 600 * 2 ** attempts++)))
    }
  }
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', online)
  window.addEventListener('offline', offline)
  window.addEventListener('pagehide', hidden)
  open()
  return { send, leave }
}
