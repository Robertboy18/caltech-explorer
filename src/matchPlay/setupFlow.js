// Getting into a match: the setup card with the last choice, inviting the room
// or joining its match, and the offer to resume one after a reload.
import { clearMatch } from './save.js'
import { pitchNear } from './area.js'

const choiceKey = 'caltech.matchChoice'
const defaults = { pitch: 0, format: 3, level: 0, minutes: 3, walls: false, team: 0 }

/**
 * @param {object} options
 * @param {object} options.cards  matchSetup
 * @param {object} options.shared  sharedMatch
 * @param {()=>object|undefined} options.room
 * @param {{x:number, z:number}} options.p
 * @param {Storage|undefined} options.settings  the last choice
 * @param {Storage|undefined} options.storage  the saved match
 * @param {()=>boolean} options.active  a match is on the screen
 * @param {(options:{choice?:object, state?:object})=>void} options.open  a solo match
 * @param {()=>void} options.freeMouse
 */
export function setupFlow({ cards, shared, room, p, settings, storage, active, open, freeMouse }) {
  // The saved match the card up is offering, and one whose card was put away
  // until the player can play again.
  let offered = null, aside = null

  function remember(choice) {
    try {
      settings?.setItem(choiceKey, JSON.stringify(choice))
    } catch { /* The choice is kept for this match only. */ }
  }

  function lastChoice(pitch) {
    try {
      return { ...defaults, ...JSON.parse(settings.getItem(choiceKey)), pitch }
    } catch {
      return { ...defaults, pitch }
    }
  }

  function begin(choice) {
    remember(choice)
    open({ choice })
  }

  function invite(choice) {
    remember(choice)
    cards.close()
    shared.invite(choice)
  }

  // What the room adds to the card: inviting it, or joining what it is playing.
  function roomChoices() {
    if (!room()) return { inRoom: false }
    if (!shared.canInvite()) return { inRoom: true }
    if (!shared.running()) return { inRoom: true, invite }
    return { inRoom: true, join: () => (cards.close(), shared.join()) }
  }

  function offerSaved(saved) {
    offered = saved
    cards.offerResume(saved, {
      resume: () => {
        if (!active()) open({ state: saved })
      },
      dismiss: () => {
        clearMatch(storage)
        cards.close()
      },
    })
  }

  return {
    offerSaved,
    /** Show the setup card. Away from a pitch it offers the nearest. */
    setup() {
      if (active()) return
      const near = pitchNear(p.x, p.z, Infinity)
      freeMouse()
      offered = aside = null
      cards.open(lastChoice(near), { start: begin, close: () => cards.close(), ...roomChoices() })
    },
    // A card goes when the player stops being able to play, as in photo mode or
    // indoors, where it would sit unseen and still take Enter and Escape.
    tidy(could, canPlay) {
      if (could && !canPlay && cards.isOpen) {
        cards.close()
        aside = offered
      } else if (canPlay && aside) {
        offerSaved(aside)
        aside = null
      }
    },
    /** A match has started: nothing is waiting to be offered again. */
    forget() {
      aside = null
      cards.close()
    },
  }
}
