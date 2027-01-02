// What is going on in the room, and the card for a game that has just begun.
const fields = ['North Field', 'South Field']
const turns = [
  ['hunt', 'Fleming cannon'],
  ['rocket', 'GALCIT rocket test'],
  ['hoops', 'Quantum Hoops'],
  ['sprint', '100 m sprint'],
]
const shared = {
  relay: ['Campus relay', (g) => `${g.stamps.length} of 4 stops found`],
  lights: ['Ditch Day stack', (g) => `House ${g.stage + 1} of 3`],
}

function soccer(record, { match, actions }) {
  if (!record || record.phase === 'done') return
  return {
    title: 'Soccer',
    detail: `${record.format} a side on ${fields[record.pitch]}`,
    button: match.role === 'play' ? undefined : { label: 'Show', press: actions.showMatch },
  }
}

function walk(tour, actions) {
  if (!tour) return
  return {
    title: 'Walking tour',
    detail: `Stop ${tour.index + 1} of ${tour.total} · ${tour.name}`,
    button: tour.member
      ? { label: 'Show route', press: actions.show }
      : { label: 'Join', press: actions.join },
  }
}

function racing(race, actions) {
  if (!race || race.phase === 'done') return
  const open = race.phase === 'open'
  return {
    title: race.name,
    detail: open ? `${race.entrants.length} waiting` : 'Under way',
    button: open && !race.in ? { label: 'Join', press: actions.race } : undefined,
  }
}

// The room's round of hide-and-seek. Never anything about where people are.
function hiding(round, actions) {
  if (!round || round.phase === 'ended') return
  const lobby = round.phase === 'lobby'
  return {
    title: 'Hide-and-seek',
    detail: `${round.area.name} · ${lobby ? `${round.players.length} waiting` : 'under way'}`,
    button: !lobby
      ? undefined
      : round.in
        ? { label: 'Open', press: actions.hideOpen }
        : { label: 'Join', press: actions.hideJoin },
  }
}

function game(g, actions) {
  if (!g || g.done || !shared[g.name]) return
  const [title, detail] = shared[g.name]
  return { title, detail: detail(g), button: { label: 'Open', press: actions.openGames } }
}

/**
 * @param {{state:{world:object, game:object|null}, match:{role:string|null}, tour:object|null,
 *   race?:object|null, hide?:object|null,
 *   name(id:number):string, actions:object}} c
 * @returns {{title:string, detail:string, button?:{label:string, press():void}}[]}
 */
export function happening(c) {
  const { world } = c.state
  return [
    soccer(world.football, c),
    hiding(c.hide, c.actions),
    walk(c.tour, c.actions),
    racing(c.race, c.actions),
    game(c.state.game, c.actions),
    ...turns.map(([key, title]) => {
      const turn = world.activities?.[key]
      return turn && { title, detail: `${c.name(turn.id)} is playing` }
    }),
  ].filter(Boolean)
}

/** The host started a game everyone can play. Null once seen or under way. */
export function gameCard(g, { host, self, name, dismissed, actions }) {
  const begun = g?.name === 'relay' ? !g.stamps.length : g?.stage === 0
  if (!g || g.done || !shared[g.name] || !begun || host === self || dismissed === g.name) return null
  return {
    key: `game-${g.name}`,
    title: `${name(host)} started ${shared[g.name][0]}`,
    lines: ['Everyone in the room can play.'],
    buttons: [
      { label: 'Open', primary: true, press: actions.openGames },
      { label: '×', name: 'Dismiss', small: true, press: actions.dismissGame },
    ],
  }
}
