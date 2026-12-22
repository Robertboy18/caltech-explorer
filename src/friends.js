// Friendships stay on this device. Only follow and release requests reach a room.
const prefix = 'caltech-friendship-'
const pending = new Map()
export const friendChanges = new EventTarget()
let list

function read(id) {
  // If storage is full it can still return an older record.
  if (pending.has(id)) return pending.get(id)
  try {
    return JSON.parse(localStorage.getItem(prefix + id))
  } catch {
    return null
  }
}

export function friends(count) {
  if (!list) {
    list = new Set()
    for (let id = 0; id < count; id++) if (read(id)?.friend === true) list.add(id)
  }
  return list
}

// Storage events come from other tabs. Invalidate before refreshing any open UI.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', ({ key, storageArea }) => {
    if (key !== null && !key.startsWith(prefix)) return
    if (storageArea !== window.localStorage) return
    if (key === null) pending.clear()
    else pending.delete(Number(key.slice(prefix.length)))
    list = undefined
    friendChanges.dispatchEvent(new Event('change'))
  })
}

export function friendship(id, last) {
  function topics(saved) {
    const values = new Set(Array.isArray(saved?.topics) ? saved.topics : [])
    if (last) values.add(last)
    return values
  }
  function save(topic, value) {
    // A dialog can stay open while another tab makes or ends a friendship.
    // Selecting a topic must never write the flag from when it opened.
    const saved = read(id)
    const current = topics(saved)
    if (topic) current.add(topic)
    if (value && current.size < 2) return
    const friend = value ?? (saved?.friend === true)
    const record = { topics: [...current], friend }
    if (friend) list?.add(id)
    else list?.delete(id)
    try {
      localStorage.setItem(prefix + id, JSON.stringify(record))
      pending.delete(id)
    } catch {
      pending.set(id, record)
    }
  }
  return {
    get eligible() {
      return topics(read(id)).size >= 2
    },
    get friend() {
      return read(id)?.friend === true
    },
    discuss(topic) {
      save(topic)
    },
    set(value) {
      save(null, value)
    },
  }
}

export function friendActions(id, last, buddies) {
  const state = friendship(id, last)
  const bar = document.createElement('div')
  bar.className = 'friend-actions'
  const reply = document.querySelector('#reply')
  reply.after(bar)
  function button(label, fn) {
    const b = document.createElement('button')
    b.textContent = label
    b.onclick = fn
    bar.append(b)
  }
  // A pressed button is replaced by the next action. Hand it the focus,
  // which would otherwise fall back to the whole conversation.
  function render(focus) {
    bar.replaceChildren()
    if (!state.eligible) return
    if (!state.friend) {
      button('Make friends', () => {
        state.set(true)
        render(true)
      })
    } else actions()
    if (focus) bar.querySelector('button').focus({ preventScroll: true })
  }
  function actions() {
    const active = buddies.current() === id
    const tag = document.createElement('span')
    tag.textContent = 'Friend'
    bar.append(tag)
    button(active ? 'Stop following' : 'Walk with me', () => {
      if (buddies.change(active ? null : id)) bar.closest('dialog').close()
    })
    button('Unfriend', () => {
      if (active && !buddies.change(null)) return
      state.set(false)
      render(true)
    })
  }
  const refresh = () => render(bar.contains(document.activeElement))
  friendChanges.addEventListener('change', refresh)
  bar.closest('dialog').addEventListener('close', () => {
    friendChanges.removeEventListener('change', refresh)
  }, { once: true })
  render()
  return (topic) => {
    state.discuss(topic)
    render()
    if (bar.childElementCount) bar.scrollIntoView({ block: 'nearest' })
  }
}
