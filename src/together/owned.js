import { validID } from './protocol'

// Only this browser profile knows which rooms it created. Invitation links
// are guest links, even when opened in a second tab of the same profile.
const prefix = 'caltech.privateWorld.'
export function remember({ room, key }, ownerKey) {
  try {
    localStorage.setItem(prefix + room, JSON.stringify({ room, key, ownerKey, opened: Date.now() }))
    return true
  } catch {
    return false
  }
}
export function forget(room) {
  try {
    localStorage.removeItem(prefix + room)
  } catch {
    /* Browser storage blocked */
  }
  if (lastVisit()?.room === room) forgetVisit()
}
// What to stop remembering when a room closes on this tab. Being removed ends
// the guest's way back, but never discards an owner key saved in this browser:
// the removed tab may be a second one of the owner's own.
export function closedOn(room, code) {
  if (code === 4004) forget(room)
  else if (code === 4007 && lastVisit()?.room === room) forgetVisit()
}
// The last world this browser joined, so a guest can get back in without
// hunting for the invitation. Only the newest one is kept.
const recent = 'caltech.lastWorld'
export function visited({ room, key }) {
  try {
    localStorage.setItem(recent, JSON.stringify({ room, key }))
  } catch {
    /* Session only. */
  }
}
export function lastVisit() {
  try {
    const v = JSON.parse(localStorage.getItem(recent))
    if (v && [v.room, v.key].every(validID)) return { room: v.room, key: v.key }
  } catch {
    /* Blocked storage or a broken record. */
  }
}
export function forgetVisit() {
  try {
    localStorage.removeItem(recent)
  } catch {
    /* Browser storage blocked */
  }
}
export function savedWorlds() {
  const records = []
  try {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(prefix)) continue
      try {
        const v = JSON.parse(localStorage.getItem(k))
        if (
          k === prefix + v.room &&
          [v.key, v.room, v.ownerKey].every(validID) &&
          Number.isFinite(v.opened)
        )
          records.push(v)
      } catch {
        /* Ignore a single broken local record */
      }
    }
  } catch {
    /* This browser has no persistent storage. */
  }
  return records.sort((a, b) => b.opened - a.opened)
}
