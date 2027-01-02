import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { createContacts } from '../src/gameplay/contacts'
import { buildingIndex } from '../src/gameplay/geo'
import { obstruction } from '../src/gameplay/navigation'
import { keckBuilding, keckCourt } from '../src/world/keck/keck'
import { tolmanTables } from '../src/world/tolman/tolmanTables'
import { tolmanShades } from '../src/world/tolman/tolmanShades'
import { stepIndex } from '../src/gameplay/stairs'
import { Batch } from '../src/engine/build'
import { walk, grid } from './terrainFixture'
import { data } from './visitFixture'
import { journey, clearance, heading, lengthOf, progress, lookAhead } from '../src/wayfinding/journey'
import { planner } from '../src/wayfinding/search'
import { expand } from '../src/wayfinding/grid'
import { alignPaths } from '../src/world/grounds/alignPaths'

const contacts = createContacts()
const floor = Object.assign((x, z) => walk(x, z), {
  contacts,
  solids: walk.solids,
  railBlocked: walk.railBlocked,
})
const group = data.buildings.filter((o) => o.code === '127')
const at = buildingIndex(group)
const b = new Batch(
  Object.assign(stepIndex(), {
    contacts,
    shrubs: [],
    blooms: [],
    bench(x, z, y, w, d, a) {
      contacts.box(x, z, w, d, a, y - 0.65, y + 0.05)
    },
  }),
  [],
)
for (const o of group) keckBuilding(b, o)
keckCourt(b, grid.elevation)
tolmanTables(b, grid.elevation)
tolmanShades(b, grid.elevation)
const links = expand(readFileSync('src/wayfinding/links.bin'))
const engine = { links, search: planner(links, alignPaths(data.paths)) }
const dry = () => false
const west = { position: [-91, -233.25] }
test.each([false, true])(
  'leave the narrow lane beside the tables before turning back to Tolman (shared %s)',
  async (shared) => {
    const world = {
      ground: floor,
      blocked: (x, z) => !!obstruction(at, dry, floor, x, z),
      bikeBlocked: (x, z, w) =>
        !!obstruction(
          at,
          dry,
          floor,
          x,
          z,
          undefined,
          !w,
          w,
          undefined,
          undefined,
          undefined,
          shared,
        ),
      yaw: Math.PI,
    }
    const fits = clearance(world, true)
    for (const z of [-225, -224, -223]) {
      const start = [-97, z]
      const path = await journey(engine, world, start, [west], true)
      expect(path?.bike, String(z)).toBe(true)
      expect(path.finish).toBeUndefined()
      expect(path.line[0]).toEqual(start)
      expect(path.line.at(-1)).toEqual(west.position)
      expect(path.metres).toBeCloseTo(lengthOf(path.line), 5)
      if (z <= -224) {
        // The bike cannot yet turn across the bench. Hold the departure
        // direction until there is room to swing through the hairpin.
        const point = [-97, -223.45]
        const aim = where => lookAhead(progress(path.line, where).rest, where, true, false)
        expect(heading(point, aim(point))).toBeCloseTo(Math.PI, 4)
        const turn = [-97, -222.3]
        expect(Math.abs(heading(turn, aim(turn)))).toBeLessThan(Math.PI / 2)
      }
      let yaw = world.yaw
      for (let i = 1; i < path.line.length; i++) {
        const a = path.line[i - 1],
          q = path.line[i]
        expect(fits(a, q, yaw)).toBe(true)
        yaw = heading(a, q)
      }
    }
  },
)
