import { pitchNear } from '../matchPlay/area'

const areas = new Map([
  ['014', 'social'], ['014-1', 'social'], ['014-2', 'social'], ['014-3', 'quiet'],
  ['051', 'social'], ['051-4', 'quiet'], ['052', 'social'], ['096C', 'social'],
  ['003', 'athletic'], ['023', 'quiet'], ['043', 'quiet'],
])

// The audio clock samples only these broad categories during playback.
// Neither coordinates nor room IDs cross the boundary into music preferences.
export function musicContext(player, indoorCode, flying, activity, tradition) {
  return {
    location() {
      const code = indoorCode()
      if (code) return areas.get(code) ?? null
      if (flying()) return null
      return pitchNear(player.x, player.z, 0) >= 0 ? 'athletic' : null
    },
    event() {
      if (activity()) return 'challenge'
      return tradition() ? 'celebration' : null
    },
  }
}
