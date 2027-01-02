// The phone's memory on this device. The room keeps who is a contact; texts live
// only here, until the page or the room goes.
import { cleanText } from '../../together/protocol.js'

const kept = 50
const blank = () => ({ off: false, contacts: [], blocked: [] })

/**
 * @param {object} c
 * @param {(message:object) => unknown} c.send
 * @param {(news:{kind:'text'|'asked', from:number}) => void} c.news  worth a badge
 */
export function phoneClient({ send, news, now = () => performance.now() }) {
  let view = blank(),
    self,
    reading = null
  const threads = new Map(),
    unread = new Map(),
    // Half-written words, and the last text still on its way, per person.
    drafts = new Map(),
    sending = new Map()
  const command = (action, extra) => send({ type: 'phone', action, ...extra })
  const asked = () => view.contacts.filter((c) => c.state === 'asked').map((c) => c.id)
  // Texts are kept only with people who are still here and still contacts.
  function drop(keep) {
    for (const kind of [threads, unread, drafts, sending])
      for (const who of kind.keys()) if (!keep(who)) kind.delete(who)
  }

  return {
    sync(next, id) {
      self = id
      const before = new Set(asked())
      view = { off: next.off, contacts: next.contacts, blocked: next.blocked }
      for (const from of asked()) if (!before.has(from)) news({ kind: 'asked', from })
      drop((who) => view.contacts.some((c) => c.id === who))
    },
    /** @param {number[]} ids  everyone with a place in the room */
    present(ids) {
      view = { ...view, contacts: view.contacts.filter((c) => ids.includes(c.id)) }
      drop((who) => ids.includes(who))
    },
    receive({ from, to, text }) {
      const mine = from === self
      const who = mine ? to : from
      threads.set(who, [...(threads.get(who) ?? []), { mine, text }].slice(-kept))
      if (mine) {
        // It went, so the box can be emptied.
        if (drafts.get(who)?.trim() === text) drafts.delete(who)
        sending.delete(who)
      }
      if (mine || reading === who) return
      unread.set(who, (unread.get(who) ?? 0) + 1)
      news({ kind: 'text', from })
    },
    clear() {
      view = blank()
      reading = null
      for (const kind of [threads, unread, drafts, sending]) kind.clear()
    },
    state: () => view,
    messages: (who) => threads.get(who) ?? [],
    /** Unread texts from one person, or everything waiting including requests. */
    unread(who) {
      // With phones off nothing can be opened or answered.
      if (view.off) return 0
      if (who !== undefined) return unread.get(who) ?? 0
      return [...unread.values()].reduce((sum, n) => sum + n, 0) + asked().length
    },
    /** Whether something worth a card is still waiting to be dealt with. */
    pending({ kind, from }) {
      if (view.off) return false
      return kind === 'text' ? unread.has(from) : asked().includes(from)
    },
    draft: (who) => drafts.get(who) ?? '',
    write: (who, words) => drafts.set(who, words),
    open(who) {
      reading = who
      unread.delete(who)
    },
    close: () => (reading = null),
    get reading() {
      return reading
    },
    invite: (id) => command('invite', { id }),
    accept: (id) => command('accept', { id }),
    remove: (id) => command('remove', { id }),
    block: (id) => command('block', { id }),
    unblock: (id) => command('unblock', { id }),
    /** @returns {'sent'|'refused'|'waiting'} */
    text(id, words) {
      const text = cleanText(words)
      if (!text) return 'refused'
      const last = sending.get(id)
      // Long enough to swallow a double tap, short enough to try again.
      if (last?.text === text && now() - last.at < 1000) return 'waiting'
      sending.set(id, { text, at: now() })
      command('text', { id, text })
      return 'sent'
    },
    toggle: (on) => command('toggle', { on }),
  }
}
