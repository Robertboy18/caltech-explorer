// Preferences are deliberately private to this browser. Only stable track IDs
// are saved. Neither where someone has been nor room information is stored.
const key = 'caltech.music.profile.1'
const affinities = {
  social: ['beach-resort', 'jungle-jumpin', 'cozy-puzzle-stage-select', 'blueberries', 'off-the-clock', 'orange-court'],
  athletic: ['cozy-puzzle-title', 'arcades-long', 'cozy-puzzle-in-game-2', 'late-long', 'blue-hour', 'slipstream'],
  quiet: ['first-light', 'cliff-road-chill', 'violet-hour', 'relaxed-village', 'the-long-way-home', 'quiet-hours'],
  celebration: ['summer-resort-theme', 'beach-resort', 'cozy-puzzle-in-game-3', 'blueberries', 'shift-change'],
  challenge: ['road-2-chill', 'cozy-puzzle-in-game-1', 'cozy-puzzle-in-game-2', 'late-long', 'split-second'],
}

export function preferences(ids, read, write) {
  const known = new Set(ids)
  let data
  try { data = JSON.parse(read(key)) } catch { /* Storage unavailable. */ }
  const ratings = new Map(Object.entries(data?.ratings ?? {}).filter(([id, value]) =>
    known.has(id) && ['favorite', 'less'].includes(value)))
  const volume = (value) => Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 1
  let music = Math.max(0.01, volume(data?.music))
  let narration = volume(data?.narration)
  let games = Array.isArray(data?.games) ? [...new Set(data.games.filter(id => known.has(id)))].slice(0, 24) : []
  function save() {
    try { write(key, JSON.stringify({ ratings: Object.fromEntries(ratings), music, narration, games })) }
    catch { /* Private browsing still supports changes for this visit. */ }
  }
  return {
    rating: id => ratings.get(id),
    rate(id, value) {
      if (!known.has(id)) return
      if (value === 'favorite' || value === 'less') ratings.set(id, value)
      else ratings.delete(id)
      save()
    },
    get music() { return music },
    set music(value) { music = Math.max(0.01, volume(value)); save() },
    get narration() { return narration },
    set narration(value) { narration = volume(value); save() },
    get games() { return games },
    remember(ids) { games = ids.slice(0, 24); save() },
  }
}

export function rotation(profile, { location, event } = {}) {
  let area, since, occasion, settled
  return {
    reset() {
      area = since = occasion = settled = undefined
    },
    sample(now) {
      const here = location?.()
      if (here !== area || now < since) {
        area = here
        since = now
      }
      settled = now - since >= 20 ? area : null
      occasion = event?.()
    },
    weight(track) {
      const rating = profile.rating?.(track.id)
      const personal = rating === 'favorite' ? 1.7 : rating === 'less' ? 0.28 : 1
      const fits = [settled, occasion].some(k => Object.hasOwn(affinities, k) && affinities[k].includes(track.id))
      return personal * (fits ? 1.35 : 1)
    },
  }
}

// Weight only eligible choices. A favourite never bypasses time, history or
// sprint timing. A low rating can defer a repeat without banning the piece.
export function weighted(list, random, weight = () => 1) {
  const weights = list.map(weight)
  let target = random() * weights.reduce((sum, value) => sum + value, 0)
  for (let i = 0; i < list.length; i++) {
    target -= weights[i]
    if (target < 0) return list[i]
  }
  return list.at(-1)
}
