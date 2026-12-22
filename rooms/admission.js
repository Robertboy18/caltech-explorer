// Only the site's new-world path uses this aggregate counter. No visitor
// identifiers, room IDs or invite keys are retained here.
export function admitCreation(storage, now) {
  const day = Math.floor(now / 86400000)
  const last = storage.get('creations')
  const count = last?.day === day ? last.count : 0
  const tokens = last ? Math.min(100, last.tokens + Math.max(0, now - last.at) / 10000) : 100
  if (count >= 500 || tokens < 1) return false
  storage.put('creations', { day, count: count + 1, tokens: tokens - 1, at: now })
  return true
}
