// Offline collision survey for the local room worker. Run from the checkout
// after changing campus solids, footways or bench placement. No renderer or
// source photos ship with the Worker.
import { build, preview } from 'vite'
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'

const outDir = '.cache/room-motion'
const hooks = {
  name: 'room-motion-survey',
  enforce: 'pre',
  transform(code, file) {
    // Inspect the exact solids used for outdoor flight. The extra
    // accessor exists only in this offline bake, never the game.
    if (file.endsWith('/src/gameplay/contacts.js')) {
      const anchor='return { circle, box, polygon,'
      if(!code.includes(anchor))throw Error('Missing outdoor contacts')
      return code.replace(anchor,'return { surveyCells: cells, circle, box, polygon,')
    }
    if (file.endsWith('/src/engine/build.js'))
      return "import { surveyTrunks } from '../../scripts/room-stems.mjs'\n" + code.replace(
        'const stemContacts = steps.contacts',
        'const stemContacts = surveyTrunks(steps.contacts, ground, window.roomStems = [])',
      )
    if (file.endsWith('/src/world/fleming/fleming.js'))
      return code.replace('const site = {', 'const site = window.gunSite = {')
    if (file.endsWith('/src/gameplay/walkers.js'))
      return code.replace(
        'const shifts = campusShifts(people, routes)',
        '$&; window.population = {people, shifts}',
      )
    if (file.endsWith('/src/main.js'))
      return (
        `
        import { flightPanels } from '../scripts/flight-panels.mjs'
        import { fieldPanels } from '../scripts/field-panels.mjs'
        import { railRegions, seatRegions } from '../scripts/rail-regions.mjs'
        import { roomMasks } from '../scripts/room-masks.mjs'
        import { roofAt } from './gameplay/geo'
        import { northStair as bakeNorth } from './world/bechtel/northResidence'
        import { westStair as bakeWest } from './world/bechtel/pavilionPlan'
        import { registerSpaces, spaceAt as bakeSpace } from './interiors/buildingSpaces'
        import { catalog as bakeCatalog, interior as bakeInterior } from './interiors/interiors'
        import { gymPlan as bakeGym } from './world/braun/braunCourt'
        import { libraryFloors as bakeFloors } from './world/fairchild/fairchildPlan'
      ` +
        code.replace(
          'const crew = cannonCrew',
          `
        const lowerSteps = []
        const addStep = (x,v,z,w,h,d) => lowerSteps.push({ x, z, w:w/2, d:d/2, y:v+h/2 })
        bakeWest(()=>{},addStep)
        bakeNorth(()=>{},addStep)
        window.field = { flightPanels, fieldPanels, railRegions, seatRegions, roomMasks, lowerSteps, registerSpaces, spaceAt: bakeSpace, ground, wet, buildingAt, obstruction, data, roofAt, bakeCatalog, bakeInterior, bakeGym, bakeFloors }
        await new Promise(() => {})
        const crew = cannonCrew`,
        )
      )
  },
}
await build({ logLevel: 'error', plugins: [hooks], build: { outDir } })
const server = await preview({ build: { outDir }, preview: { host: '127.0.0.1', port: 43977 } })
try {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 400, height: 310 } })
    page.on('pageerror', (e) => console.error(e.message))
    await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => !!window.field, null, { timeout: 90000 })
    const data = await page.evaluate(() => {
      const { people, shifts } = window.population
      const { ground } = window.field
      const { drop, y } = window.gunSite
      const routes = people.map(({ id, name, size, speed, phase }) => ({
        id,
        name,
        size,
        speed,
        phase,
        paths: shifts.map((list) => {
          const { x, z, dx, dz, length } = list[id]
          return { x, z, dx, dz, length, moved: list[id] !== people[id] }
        }),
      }))
      const benches = [...ground.benches, ...ground.chairs].map(({ x, z, y }) => [x, z, y])
      return { routes, drop, y, benches }
    })
    if (!data.routes.length || !data.benches.length || !data.drop)
      throw Error('Incomplete motion data')
    console.log(
      'NPCs',
      data.routes.length,
      'benches',
      data.benches.length,
      'cannon',
      data.y,
      data.drop,
    )
    const bits = await page.evaluate(() => {
      const { ground, wet, buildingAt, obstruction } = window.field
      const solid = (x, z) => !!obstruction(buildingAt, wet, ground, x, z)
      const mask = new Uint8Array((2000 * 2304) / 8)
      const heights = new Uint8Array(501 * 577)
      for (let j = 0; j <= 576; j++)
        for (let i = 0; i <= 500; i++)
          heights[j * 501 + i] = Math.max(
            0,
            Math.min(255, Math.round(ground(i * 2 - 500, j * 2 - 576) * 3 + 128)),
          )
      // Mark half-metre cells whose four corners are all impassable.
      // Favor playability along obstacle edges, where the client does
      // exact swept collision with the full geometry.
      let prev = new Uint8Array(2001),
        row = new Uint8Array(2001)
      for (let j = 0; j <= 2304; j++) {
        for (let i = 0; i <= 2000; i++) {
          row[i] = solid(i / 2 - 500, j / 2 - 576)
          if (i && j && row[i] && prev[i] && row[i - 1] && prev[i - 1]) {
            const bit = (j - 1) * 2000 + i - 1
            mask[bit >> 3] |= 1 << (bit & 7)
          }
        }
        ;[prev, row] = [row, prev]
      }
      // Run lengths as base-128 varints followed by one byte of value.
      function pack(bytes) {
        let raw = ''
        for (let i = 0; i < bytes.length; ) {
          const v = bytes[i++]
          let run = 1
          while (i < bytes.length && bytes[i] === v) {
            i++
            run++
          }
          while (run > 127) {
            raw += String.fromCharCode((run & 127) | 128)
            run >>= 7
          }
          raw += String.fromCharCode(run, v)
        }
        return btoa(raw)
      }
      // A half-metre cell cannot reliably hold both an individual bicycle
      // hoop and the gap beside it. Sample the same client obstruction at
      // 12.5 cm in small areas with rails, tables and narrow posts.
      function clearance(x,z) {
        const bike = obstruction(buildingAt, wet, ground, x, z, undefined, true) ||
          obstruction(buildingAt, wet, ground, x, z, undefined, true, true)
        return (solid(x, z) ? 1 : 0) | (bike ? 2 : 0)
      }
      const details = new Map()
      for (const [left, north, right, south] of [
        [132, 10, 138, 15], // Dining court planter and the west return
        [85, -45, 87, -42], // Conifer inside the Powell-Booth fork
        [283, -3, 292, 3], [275, 11, 277, 13], // Athenaeum gate, curb returns and lamp
        [279, 5, 281, 7], [298, 4, 301, 6], [292, -7, 294, -6], // Court trees
        [358, -24, 362, -2], [378, -24, 383, -2], // Hill crossing posts
        [-47, 189, -40, 191], [-58, 206, -57, 208], [-34, 206, -33, 208],
        [-40, 365, -33, 381], [-40, 391, -36, 399], // Tennis rail, crossing and verge
        [-126, 401, -112, 411], [-110, 410, -72, 416], // Pavilion, hedge and gym piers
        [117, -28, 124, -23], [121, -19, 126, -18], // West steps and name board
        [125, -33, 148, -23], // Jorgensen porch and inclined rails
        [-221, -267, -219, -259], // Wilson posts across Broad Walk
        [-212, -261, -173, -257], // Broad Walk lights and tree braces
        [-197, -253, -186, -246], // Broad Center doorway and turn under the hood
        [-218, -251, -212, -246], // Broad northwest steps and glass return
        [-166, -267, -157, -254], // Corner seat wall, shade tree and two disc lamps
        [-164, -247, -159, -237], [-148, -248, -140, -241], // Broad café lawn
        [-69, -268, -62, -245], [-102, -211, -98, -209], // Keck crossings
        [-38, 63, -26, 70], [-258, 186, -255, 190], // Pool terrace and Wilson signal
        [-46, 48, -34, 57], [-44, -61, -39, -53], [34, 64, 37, 75], // Gallery, Biology and Gates stairs
        [-33, 54, -31, 56], // Hale plinth, including the shoulder across the tile boundary
        [9, 56, 12, 61], [-5, 102, -2, 105], // Dabney and Throop lamps
        [-111, -223, -99, -217], [-98, -237, -89, -212], // Keck post, Tolman arcade and court
        [-171, -302, -160, -286], // Chen passage
        [-155, 114, -149, 121], // Oak, planter, bench and carved stone at #024
        [-155, 184, -151, 187], // California Boulevard marker at the south end of Linde
        [-160, 121, -145, 128], // North landing, crossing and lower court
        [-149, 130, -135, 144], // Linde terrace
        [-86, 4, -82, 31], [-70, 4, -65, 31], // Gates Annex trees
        [-136, 144, -131, 148], [-124, 144, -117, 148], // West Bridge tree beds
        [-134, 139, -121, 145], [-121, 132, -119, 137], // Arms steps, guard and low return
        [-115, 144, -111, 165], // West Bridge rails, curb walls and hedge
        [-128, 78, -103, 89], [-131, 93, -106, 105], // Merkin oak, bin and braced tree on the south lawn
        [-184, 4, -167, 8], // Church racks
        [-35, 460, -3, 473], // Barn doors, sail posts and weight racks
        [-38, 215, -35, 218], // Welcome pylon on the athletics walk
        [-235,394,-231,398], // Wilson board and bus arrow
        [-204,337,-200,370], [-210,370,-200,381], // West fence and bleachers
        [-204,378,-194,388], [-195,385,-161,388], // Home plate and portable stand
        [-214,390,-196,394], [-193,388,-182,400], // Braun guards, hoops and raised bed
        [-60, 276, -51, 289], // P3 northeast stair and rail return
        [-100, 394, -49, 411], // P3 driveway
        [-176, 413, -110, 416], // North pool rail and banner poles
        [-65, 409, -39, 419], // North gym border, including the east side of the last palm
        [-215.7, 38.7, -211.5, 45.3], [-216.7, 17.1, -211.7, 23.6],
        [-215.5, 62.5, -212.1, 66.6], [-230.4, 180, -226, 184.3], // Wilson flight rails
        [-236.95, 469.6, -233.2, 473.9], // Morrisroe entrance
        [-86, -38, -75.5, -20], // Schlinger bridge and bank trees
        [99, 33, 114, 45], [85, 29, 100, 33], // Hameetman trees, lamps and hedge
        [97, 46, 106, 70], [110, 62, 115, 68], // West hedge and hydrant
        [122, 72, 123, 73], [129, 77, 130, 78], // Diagonal walk by the store
        [149, 56, 156, 60], [120, 97, 123, 100], [204, -28, 216, -21], // East Hameetman racks, Firestone valve and Browne lawn
        [-129, -15, -125, -10], [-109, -14, -103, -9], [-80, -13, -75, -9], // Cycleway lamps and phone
        [148, 19, 155, 24.1], // Dining terrace rails and tyre clearance around the lower light
        [156, 50, 159, 57], [157, 22, 162, 39], // Browne return, raised strip and Page gate
        [255, 71, 258, 77], [268, 83, 271, 86], [274, 68, 279, 81], // Lloyd posts, seats and conifer
        [146, 25, 152, 33], // Shaded tables and slope tree near Red Door
        [109, 41, 115, 62], // Hameetman cycle stands, bollard and stair guard
        [-8, 103, -6, 104], // Throop Garden phone
        [35, -290, 58, -285], [41, -310, 81, -287], [71, -325, 76, -319], // Bechtel terrace and both stairs
        [40, -317, 72, -312], [80, -322, 96, -315], // Bechtel path lamps and trees
        [298, 82, 313, 89], // Athenaeum court ramp, trunk and turn
        [308, 87, 313, 104], [315, 113, 329, 130], // Athenaeum arcade and side drive
        [297, 134, 303, 139], // Short guard between the turning lanes
        [281, 45, 309, 71], // Dining terrace, furniture and gate
        [140, -279, 198, -272.1], // Avery arcade and Moore Walk piers
        [93, -279, 117, -266], // Bechtel service link and east approach
        [148, -295, 167, -281], // Avery terrace, both rows of chairs and planter
        [137, -245, 157, -243], // Annenberg north porch
        [17, -256, 164, -246], [29, -257, 31, -256], // Moore Walk trees
        [41, -204, 68, -200], // Moore lane lamps, traffic sign and bollards
        [35, -218, 43, -210], [69, -218, 76, -210], // Moore arches and return walls
        [54, -282, 70, -266], // Moore Walk, the raised beds and recessed gate
        [19, -274, 47, -266], [18, -319, 22, -314], // Bechtel trees and west recess
        [17, -337, 72, -332], [71, -343, 117, -333], // Del Mar recesses and landing return
        [199, -194, 216, -182], // Engineering switchback, handrails and bench
        [64, -167, 74, -137], [74, -149, 91, -135], // Watson lobby, piers and south approach
        [196, -227, 198, -223], // Steele porch, both sides of the tile edge
        [-232, -348, -229, -338], // Chen inscription, including the thin west edge
        [-41, -99, -39, -91], // Behavioral Biology entry
        [167, 103, 180, 110], // Fleming raised windows and the west passage
        [216, 109, 220, 111], [210, 115, 226, 128], // Cloister seats and both rows of trees
        [-156, 78, -119, 86], // Merkin planter, sorting station, hedges and benches
        [-180, 96, -177, 99], // South-side tree well
        [-63.5, 99, -62, 101], [-62, 81, -60, 83], // Lamps by the west pool stairs
        [-37, 81, -35, 83], [-37, 100, -35, 102], // Lamps near the bridge
        [58, -81, 67, -63], // Keck entrance and raised borders
        [34, 114, 38, 124], [90, 75, 93, 78], [100, 4, 104, 12], // Pond, Gates south and Spalding east
        [3, 123, 13.5, 127.8], // Linde end pier, arch and Kellogg rails
        [53, 75, 61, 79], // Gates–Thomas walls and stair
        [-43, 132, -18, 150], [-43, 164, -22, 166], // Bridge court, Linde apron and rose beds
        [-81, 38, -80, 39], [-144, -45, -143, -44], [266, -33, 267, -32], // Neighbouring landings
        [-97, 104, -95, 105], // End of the Caltech Hall return
        [-144, -132, -140, -130], // Beckman lower landing beside the south stair
        ...window.field.railRegions(ground.railBlocked),
        ...window.field.seatRegions(ground),
        [164, 62, 168, 66], [163, 74, 168, 77], [177, 74, 180, 77], // Page court trees
        [174, 59, 179, 63], // Page stair and bollard
        [151, 84, 187, 98], [263, 91, 276, 97], // Olive Walk
      ]) {
        for (let tx = Math.floor(left / 8); tx < right / 8; tx++)
          for (let tz = Math.floor(north / 8); tz < south / 8; tz++) {
            const key = tx * 1024 + tz
            if (details.has(key)) continue
            const cells = new Uint8Array(512), walk = new Uint8Array(512), ride = new Uint8Array(512)
            // A thin curved obstacle can intersect just the middle of an
            // edge. Share samples between adjacent cells and keep the
            // corner-only mask for clients that sweep their own movement.
            let prev = new Uint8Array(129), row = new Uint8Array(129)
            const vertical = new Uint8Array(65)
            for (let j = 0; j <= 64; j++) {
              const z = tz * 8 + j / 8
              for (let i = 0; i <= 128; i++) {
                const x = tx * 8 + i / 16
                row[i] = clearance(x, z)
                if (!(i & 1) && j) vertical[i/2] = clearance(x, z - 1/16)
              }
              if (j) for (let i = 1; i <= 64; i++) {
                const bit = (j-1) * 64 + i-1, flag = 1 << (bit & 7)
                const a = 2*i-2, b = 2*i
                if (prev[a] & prev[b] & row[a] & row[b] & 1) cells[bit >> 3] |= flag
                const any = prev[a] | prev[b] | row[a] | row[b] |
                  prev[a+1] | row[a+1] | vertical[i-1] | vertical[i]
                if (any & 1) walk[bit >> 3] |= flag
                if (any & 2) ride[bit >> 3] |= flag
              }
              ;[prev,row] = [row,prev]
            }
            details.set(key, [pack(cells), pack(walk), pack(ride)])
          }
      }
      // The return flights pass within the same coarse
      // height cell. At each landing, sample the walking surface directly
      // rather than averaging it with the pavement one floor below.
      const levels = []
      for (const [tx, first, last] of [
        [4, 0, 1], [4, 14, 15], [11, 9, 9], [12, 0, 1], // Olive Walk and Spalding landings
        [0, 15, 15], [1, 15, 15], // Kellogg landing and east stair
        [-5, 43, 46], [-4, 45, 46], [-3, 45, 46], [-2, 45, 46], [-1, 45, 46], // Tennis approach
        [14, -4, -4], [15, -5, -4], [16, -5, -4], [17, -5, -4], [18, -4, -4], // Lab approaches
        [-28, -32, -31], [-27, -32, -31], // Broad northwest landing
        [-18, -23, -23], [-16, -23, -23], [-17, -23, -20], // Beckman two-level returns
        [-18, -20, -20], [-16, -20, -20],
        [-20, -17, -17], [-19, -17, -16], [-15, -17, -16], // South terrace
        [-20, -20, -20], // Upper landing on the west side of Beckman
        [-10, 4, 4], // Chemistry court
        [-9, 10, 10], [-8, 10, 10], [-9, 12, 12], [-8, 12, 12], // Reflecting pool landings
        [-11, -5, -4], [-10, -4, -3], // Schlinger bridge and stairs
        [-29, 22, 23], [-27, 2, 2], [-27, 5, 5], [-27, 7, 8], // Wilson approaches
        [-9, -5, -4], [-8, -5, -4], [-7, -5, -4], [-6, -5, -4], // Lily pond approaches
        [12, -5, -4], [13, -5, -4], // Wilson labs
        [12, -35, -34], [13, -35, -34], // Bechtel, east Moore Walk steps
        [18, 2, 2], [19, 2, 2], // Lower and upper flights to Browne
        [24, 10, 10], // Page west landing and six treads
        [-17, 17, 17], [-16, 17, 17], // Arms side flights
        [-15, 18, 18], [-14, 18, 18], // West Bridge service lane
        [-6, 18, 18], [-3, 18, 18], // Bridge and Linde entrances
        [4, -37, -36], [5, -37, -36], [6, -37, -36], [7, -37, -36], // west
        [8, -41, -40], [9, -41, -40], // north
        [4, -28, -27], [5, -28, -27], [8, -28, -27], [9, -28, -27], // Moore south flights
        [24, -25, -24], [25, -25, -24], [26, -25, -24], // CES
        [37, 10, 10], [38, 10, 11], // Sloping side approach and high landing
        [37, 8, 8], // Four rises to the north dining terrace
        [39, 14, 14], [40, 14, 14], // Athenaeum porch steps
        [18, -37, -35], [19, -37, -35], [20, -37, -35], [21, -37, -35], // Avery court
        [-8, 35, 35], [-7, 35, 35], // Both arms of the recessed P3 stair
        ...Array.from({length:7},(_,i)=>[i-13,49,51]), // Two lanes below the pitch
      ]) {
        for (let tz = first; tz <= last; tz++) {
          const cells = new Int16Array(64 * 64)
          for (let j = 0; j < 64; j++)
            for (let i = 0; i < 64; i++) {
              const x = tx * 8 + (i + .5) / 8, z = tz * 8 + (j + .5) / 8
              cells[j * 64 + i] = Math.round(ground(x, z) * 40)
            }
          const base = Math.min(...cells)
          if (Math.max(...cells) - base > 255) throw Error('Stair tile spans more than 6.375 m')
          levels.push([tx * 1024 + tz, base, pack(Uint8Array.from(cells, n => n - base))])
        }
      }
      const { data, roofAt, bakeCatalog, bakeInterior, bakeGym, bakeFloors } = window.field
      const roofs = new Uint8Array(1000 * 1152)
      function height(x, z) {
        const h = ground(x, z)
        const b = buildingAt(x, z, h + 1.5)
        return b ? Math.max(0, Math.floor(roofAt(b, x, z, h + 1.5) - h)) : 0
      }
      for (let j = 0; j < 1152; j++)
        for (let i = 0; i < 1000; i++) {
          const x = i - 500,
            z = j - 576
          const h = height(x, z)
          if (h)
            roofs[j * 1000 + i] = Math.min(
              h,
              height(x + 1, z),
              height(x, z + 1),
              height(x + 1, z + 1),
            )
        }
      // A narrow gap between higher roofs can fall between all four corners.
      const panels = window.field.flightPanels(data.buildings, ground, (x, z, gap) => {
        const cell = (z + 576) * 1000 + x + 500
        roofs[cell] = Math.min(roofs[cell], height(x, gap), height(x + 1, gap))
      })
      // Mirror the catalog and floor keys in places.js, including repeated codes.
      const contacts=[...ground.contacts.surveyCells.values()].flat()
      panels.push(...window.field.fieldPanels(contacts,ground.terrain))
      const list = bakeCatalog(data.roomFootprints, data.visits)
      const ramo = list.find((item) => item.code === '077' && item.visit)
      const roomKeys = new Map()
      for (const item of list) {
        const key = item === ramo ? 'ramo' : (item.variant ?? item.code)
        roomKeys.set(
          key && /^[a-zA-Z0-9-]+$/.test(key) && !roomKeys.has(key) ? key : 'building-' + item.id,
          item,
        )
      }
      const library = roomKeys.get('043')
      if (library) for (const { key, level } of bakeFloors) roomKeys.set(key, { ...library, level })
      window.field.registerSpaces(roomKeys)
      const interiors = {}, roomExits = {}
      const layouts = [], arrivals = []
      for (const [key, item] of roomKeys) {
        const space = window.field.spaceAt(key)
        const model = key === '003' ? bakeGym() : bakeInterior(space ? {...item, level: space.index} : item)
        if (!model) continue // Exterior-only footprints retain IDs without room collisions.
        // East Bridge is a single-room visit with a pair of side exits.
        if ((space || key === '033E') && model.exitZone) roomExits[key] = model.exitZone
        const { cells, landings } = window.field.roomMasks((x, z) => model.blocked(x, z), model)
        model.dispose?.()
        const packed = pack(cells), safe = pack(landings)
        let index = layouts.findIndex((value, n) => value === packed && arrivals[n] === safe)
        if (index === -1) {
          index = layouts.push(packed) - 1
          arrivals.push(safe)
        }
        interiors[key] = index
      }
      // In the rest of campus, use centimetre discs instead of hundreds
      // of full resolution tiles. Keep any disc that crosses a tile edge.
      if (!window.roomStems?.length) throw Error('No trunk survey')
      const stems = window.roomStems.filter(([x,z,r]) => {
        const span = r + 38
        for (let i=Math.floor((x-span)/800); i<=Math.floor((x+span)/800); i++)
          for (let j=Math.floor((z-span)/800); j<=Math.floor((z+span)/800); j++)
            if (!details.has(i*1024+j)) return true
        return false
      })
      return {
        stems,
        northDeck: ground.northDeck, westDeck: ground.westDeck, lowerSteps: window.field.lowerSteps,
        engineeringDeck: ground.engineeringDeck,
        mask: pack(mask), details: Array.from(details, ([key, masks]) => [key, ...masks]),
        panels,
        levels, heights: pack(heights), roofs: pack(roofs), interiors, layouts, arrivals, roomExits,
      }
    })
    // Interior-only changes must not replace independent outdoor survey data.
    const next = process.argv.includes('--interiors')
      ? { ...JSON.parse(await readFile('rooms/playfield.json','utf8')), interiors: bits.interiors, layouts: bits.layouts, arrivals: bits.arrivals, roomExits: bits.roomExits }
      : { ...data, ...bits }
    await writeFile('rooms/playfield.json', JSON.stringify(next) + '\n')
  } finally {
    await browser.close()
  }
} finally {
  await server.close()
}
