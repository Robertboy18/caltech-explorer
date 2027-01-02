import { weighted } from '../audio/soundtrack/rotation'

// Rotate the full pool before repeating. Once a listener expresses a
// preference, use a shorter cooldown so it can affect frequency as well
// as order, even in the four-track night pool.
export function chooser({ tracks, fallback, random, history, remember, weight }) {
  // A file that failed is left alone for a while, longer each time.
  const trouble = new Map()
  let recent = history.filter((id) => tracks.some((track) => track.id === id))

  const byId = new Map([...tracks, fallback].map((track) => [track.id, track]))
  const usable = (track, now) => !(trouble.get(track.id)?.until > now)
  const find = (id, now = 0) => (byId.has(id) && usable(byId.get(id), now) ? byId.get(id) : null)

  function note(next) {
    recent = next
    remember(recent)
  }

  // The three most recent stay out even when a pool starts again.
  function unheard(from, last) {
    let fresh = from.filter((t) => !recent.includes(t.id) && t !== last)
    if (fresh.length) return fresh
    const pooled = new Set(from.map((t) => t.id))
    if (weight && from.some(t => weight(t) !== 1)) {
      const cooldown = Math.min(2, from.length - 1)
      const blocked = cooldown ? recent.filter(id => pooled.has(id)).slice(-cooldown) : []
      return from.filter(t => t !== last && !blocked.includes(t.id))
    }
    const keep = new Set(recent.slice(-3))
    note(recent.filter((id) => !pooled.has(id) || keep.has(id)))
    fresh = from.filter((t) => !recent.includes(t.id) && t !== last)
    return fresh.length ? fresh : from.filter((t) => t !== last)
  }

  /** A track for this time of day, other than the one given if possible. */
  function pick(period, other, now = 0) {
    // Even when the entire campus library is offline, don't fall back to a match.
    const working = tracks.filter((t) => !t.pools.includes('games') && usable(t, now))
    const pool = working.filter((t) => t.pools.includes(period))
    const from = pool.length ? pool : working
    if (!from.length) return find(fallback.id, now) ?? fallback
    // Start the featured movement on entry. Continue the usual rotation after it.
    const featured = from.find(t => t.studio && t.opens === period)
    if (featured && !(weight?.(featured) < 0.5) && (!other || !other.pools.includes(period))) return featured
    const opener = !recent.length && !other && from.find((t) => t.opens === period)
    if (opener && !(weight?.(opener) < 0.5)) return opener
    const last = other ?? byId.get(recent.at(-1))
    const fresh = unheard(from, last)
    if (!fresh.length) return from[0]
    // The originals share a credit but have different arrangements and tempos.
    const others = fresh.filter((t) => t.studio || t.artist !== last?.artist)
    const list = others.length ? others : fresh
    return weighted(list, random, weight)
  }

  return {
    find,
    pick,
    played: (track) => note([...recent.filter((id) => id !== track.id), track.id].slice(-tracks.length)),
    unplayed: (track) => note(recent.filter((id) => id !== track.id)),
    broke(id, now = 0) {
      const strikes = (trouble.get(id)?.strikes ?? 0) + 1
      trouble.set(id, { strikes, until: now + 30 * 2 ** (strikes - 1) })
    },
    forgive: () => trouble.clear(),
  }
}
