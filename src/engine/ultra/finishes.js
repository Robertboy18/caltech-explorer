import { Color } from 'three'

// How each finish takes light in the showcase: a hidden glow, and how much it
// mirrors the room.
export const finishes = {
  // No mirror on the vault: a flat-box reflection draws rings across its curve.
  cove: { glow: 0.16 },
  wood: { gloss: 0.9, rough: 0.2 },
  // Table tops, painted with the pool of their own lamp.
  litOak: { gloss: 0.9, rough: 0.14 },
  metal: { gloss: 1, rough: 0.18 },
  leather: { gloss: 0.4, rough: 0.35 },
  granite: { gloss: 1, rough: 0.1 },
}

// The library's furniture is a deeper cherry than the drawn oak. The light
// bake uses the same colours, so bounced light matches what is on screen.
export const stains = { wood: new Color(0.76, 0.6, 0.54), litOak: new Color(0.7, 0.55, 0.5) }
