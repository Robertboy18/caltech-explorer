// Private texts between two people in a room. Both must agree first, nothing is
// stored, and the host can switch phones off for everyone.
import { cleanText } from '../src/together/protocol.js'

const none = { off: false, links: [], blocks: [] }
const askAgain = 10000
const phone = (s) => s.phone ?? none
const set = (s, changes) => (s.phone = { ...phone(s), ...changes })
const present = (s, id) => s.players.some((p) => p.id === id && !p.until)
const pair = (l, x, y) => (l.a === x && l.b === y) || (l.a === y && l.b === x)
const linked = (s, x, y) => phone(s).links.find((l) => pair(l, x, y))
const unlink = (s, x, y) => phone(s).links.filter((l) => !pair(l, x, y))
const blocks = (s, by, who) => phone(s).blocks.some((b) => b[0] === by && b[1] === who)
// Both phones need telling; nobody else's changes.
const told = (p, id) => ({ save: true, phones: [p.id, id] })

/** What one person's phone shows. Only they are sent it. */
export function phoneView(s, id) {
  const { off, links, blocks: all } = phone(s)
  return {
    type: 'phone',
    off,
    contacts: links
      .filter((l) => l.a === id || l.b === id)
      .map((l) => ({ id: l.a === id ? l.b : l.a, state: l.ok ? 'ok' : l.a === id ? 'sent' : 'asked' }))
      // A request from someone blocked is kept from view, never refused aloud.
      .filter((c) => !blocks(s, id, c.id)),
    blocked: all.filter((b) => b[0] === id).map((b) => b[1]),
  }
}

function invite(s, p, id, msg, now) {
  if (phone(s).off || p.quiet || blocks(s, p.id, id) || !present(s, id)) return
  const link = linked(s, p.id, id)
  if (link) return link.a === id ? accept(s, p, id) : undefined
  // A request puts a card in front of someone, so taking it back and asking
  // again has to wait, and the one asking is told why.
  if (p.asked?.[id] > now)
    return { event: { type: 'notice', text: 'Wait a moment before asking them again.' }, to: [p.id] }
  p.asked = { ...p.asked, [id]: now + askAgain }
  set(s, { links: [...phone(s).links, { a: p.id, b: id, ok: false }] })
  return told(p, id)
}

function accept(s, p, id) {
  const link = linked(s, p.id, id)
  if (phone(s).off || !link || link.ok || link.b !== p.id) return
  set(s, { links: [...unlink(s, p.id, id), { ...link, ok: true }] })
  return told(p, id)
}

const actions = {
  invite,
  accept,
  remove(s, p, id) {
    if (!linked(s, p.id, id)) return
    set(s, { links: unlink(s, p.id, id) })
    return told(p, id)
  },
  block(s, p, id) {
    if (blocks(s, p.id, id)) return
    set(s, { blocks: [...phone(s).blocks, [p.id, id]], links: unlink(s, p.id, id) })
    return told(p, id)
  },
  unblock(s, p, id) {
    if (!blocks(s, p.id, id)) return
    set(s, { blocks: phone(s).blocks.filter((b) => b[0] !== p.id || b[1] !== id) })
    return told(p, id)
  },
  text(s, p, id, msg, now) {
    const text = cleanText(msg.text)
    const link = linked(s, p.id, id)
    if (!text || phone(s).off || p.quiet || !link?.ok || !present(s, id) || p.textAt > now) return
    p.textAt = now + 700
    return { event: { type: 'text', from: p.id, to: id, text }, to: [p.id, id] }
  },
}

export function phoneCommand(s, p, msg, now) {
  if (msg.action === 'toggle') {
    if (s.host !== p.id || phone(s).off === !msg.on) return
    set(s, { off: !msg.on })
    return { save: true, phones: s.players.filter((v) => !v.until).map((v) => v.id) }
  }
  const { id } = msg
  if (id === p.id || !s.players.some((v) => v.id === id) || !Object.hasOwn(actions, msg.action)) return
  const before = JSON.stringify(phoneView(s, id))
  const result = actions[msg.action](s, p, id, msg, now)
  // Send the other phone only when something on it changed, so a block never
  // shows as a message out of nowhere.
  if (result?.phones && JSON.stringify(phoneView(s, id)) === before)
    return { ...result, phones: [p.id] }
  return result
}

/** Forget anyone who no longer has a place in the room. */
export function keepPhone(s) {
  if (!s.phone) return
  const here = new Set(s.players.map((p) => p.id))
  const links = s.phone.links.filter((l) => here.has(l.a) && here.has(l.b))
  const kept = s.phone.blocks.filter(([by, who]) => here.has(by) && here.has(who))
  if (links.length !== s.phone.links.length || kept.length !== s.phone.blocks.length)
    set(s, { links, blocks: kept })
}
