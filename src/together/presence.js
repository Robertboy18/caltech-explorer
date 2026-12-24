/**
 * Say who arrives and who drops out. Someone who is back within `wait`
 * only blinked, so nothing is said about them.
 * @param {(text: string) => void} announce
 * @param {number} [wait] milliseconds
 */
export function presence(announce, wait = 5000) {
  const here = new Map(), leaving = new Map()
  let found = false
  return {
    /**
     * @param {Array<{id:string, away?:boolean}>} players
     * @param {string} self
     * @param {(id:string) => string} name
     */
    update(players, self, name) {
      const present = new Set(players.filter((p) => p.id !== self && !p.away).map((p) => p.id))
      for (const id of present) {
        clearTimeout(leaving.get(id))
        leaving.delete(id)
        if (found && !here.has(id)) announce(name(id) + ' joined')
        here.set(id, name(id))
      }
      for (const [id, last] of here)
        if (!present.has(id) && !leaving.has(id))
          leaving.set(id, setTimeout(() => {
            here.delete(id)
            leaving.delete(id)
            announce(last + ' left')
          }, wait))
      found = true
    },
    // Our own connection dropped. Take the room as we find it next.
    reset() {
      for (const timer of leaving.values()) clearTimeout(timer)
      here.clear()
      leaving.clear()
      found = false
    },
  }
}
