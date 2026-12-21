// Device-local only. The room receives follow and release requests, never
// the visitor's friends list or the topics discussed with each person.
const memory = new Map()
// Friend ids for the map pins. Storage is read once, then every change on
// this page keeps the list current.
let list
export function friends(count) {
  if (!list) {
    list = new Set()
    for (let id = 0; id < count; id++) if (friendship(id).friend) list.add(id)
  }
  return list
}
export function friendship(id, last) {
  const key = 'caltech-friendship-' + id
  let saved = memory.get(id)
  try {
    saved = JSON.parse(localStorage.getItem(key)) ?? saved
  } catch {}
  const topics = new Set(Array.isArray(saved?.topics) ? saved.topics : [])
  if (last) topics.add(last)
  let friend = saved?.friend === true
  function save() {
    const record = { topics: [...topics], friend }
    memory.set(id, record)
    if (friend) list?.add(id)
    else list?.delete(id)
    try {
      localStorage.setItem(key, JSON.stringify(record))
    } catch {}
  }
  return {
    get eligible() {
      return topics.size >= 2
    },
    get friend() {
      return friend
    },
    discuss(k) {
      topics.add(k)
      save()
    },
    set(value) {
      if (!value || topics.size >= 2) {
        friend = value
        save()
      }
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
  render()
  return (topic) => {
    state.discuss(topic)
    render()
    if (bar.childElementCount) bar.scrollIntoView({ block: 'nearest' })
  }
}
