# Caltech Explorer developer map

Start with the [setup instructions](README.md#run) or the [illustrated player guide](docs/README.md). The [agent instructions](AGENTS.md) cover collaboration and release checks. See [local integration](docs/local-integration.md) for worktree ownership, preview checks and rollback.

Vite loads [index.html](index.html) and [src/main.js](src/main.js). The main loop connects the Three.js scene, input and simulation. Look for the feature module before changing the loop. Paths below start at the repository root.

## Buildings and interiors

| Change | Start here | Evidence and checks |
| --- | --- | --- |
| Exterior | Locate the footprint in `public/data/campus.json`. Follow its code through `src/engine/build.js` to a model such as `src/world/bechtel/bechtel.js`. Check shared details in `src/world/houses/facades.js`. | [Exterior survey](docs/exteriors.md), [building ledger](docs/exterior-ledger.md), `tests/exteriors.test.js` |
| Terrain and trees | Check `src/engine/heights.js`, `src/engine/terrainGrid.js` and `src/world/grounds/planting.js`. Check data sources in `scripts/` before editing generated files. | [Ground and pools](docs/ground-and-pools.md), `tests/elevation.test.js` |
| Pasadena | `scripts/pasadena.py` and `scripts/pasadena_skyline.py` build `src/world/pasadena.png` and `src/world/skyline.bin`. Follow `src/world/city/valleyEdge.js` to `src/world/city/skyline.js` and `src/world/city/civicHall.js`. `src/engine/build.js` places the South Lake blocks in `src/world/city/officeCourt.js`. | [District survey](docs/pasadena.md), `tests/pasadenaSkyline.test.js`, `tests/skylineVisibility.test.js`, `tests/officeCourt.test.js` |
| Entry or interior | `src/map/places.js` manages transitions. `src/interiors/interiors.js` selects the model. `src/interiors/campusRooms.js` registers shared room plans, including Bechtel's dining pavilion. `src/interiors/roomKit.js` supplies common geometry and materials. | [Interior references](docs/interior-references.md), `tests/interiors.test.js`, `tests/roomLink.spec.js` |
| Red Door | `src/world/hameetman/hameetman.js` models the exterior. `src/world/hameetman/redDoor.js` assembles the café. Check `src/interiors/cafeView.js` for street views. `src/world/hameetman/storeLobby.js` builds the side queue and `orderDesk` in `serviceLine`. `src/world/hameetman/market.js` places both registers and pastries there and builds the main pickup island. `src/gameplay/roomRules.js` defines both action areas and `src/gameplay/counterService.js` animates the barista. | [Camera and source notes](docs/realism.md#red-door-marketplace-hameetman-center), `tests/play.spec.js` |

For a café change, compare the same approach and reverse view, then walk through the queue, order, collect and exit. Run `npm test -- tests/interiors.test.js` for geometry and `npm run e2e -- tests/play.spec.js -g "Red Door"` for the interaction after rebuilding.

Record the source date, camera angle and estimates alongside the relevant survey. The in-game reconstruction index lives in `src/evidence/`. For private feature-level reviews see the [campus inventory](docs/campus-coverage.md). Put private captures under `.cache/realism/`. Vite copies `public/` to the deployed site. Keep original photos, video and permission correspondence outside it.

## Simulation and sound

- **Movement.** Start with `src/gameplay/motion.js`, `src/gameplay/bike.js` and `src/gameplay/carts.js`. Check `tests/motion.test.js` and `tests/vehicles.spec.js`.
- **Directions.** Trace routes in `src/wayfinding/directions.js` and indoor targets in `src/wayfinding/indoors.js`. For the last stretch from a cart bay to a door, see `src/wayfinding/cartAccess.js` and `tests/braunArrival.test.js`. See [simulator directions](docs/alpha.md#simulator-directions), `tests/wayfinding.test.js` and `tests/directions.spec.js`.
- **Audio.** Use `src/audio/soundscape.js` for ambient effects. `src/audio/music.js` coordinates playback, `src/audio/musicControls.js` handles controls and `src/soundtrack/` selects, loads and plays tracks. See [music credits](docs/music-credits.md) and `tests/music.spec.js`. Follow `src/audio/cartMotor.js` for a sound imported from `src/audio/`. Verify that disabled audio stays quiet. See [local sound](docs/alpha.md#weather-and-local-sound) and `tests/cartMotor.test.js`.

## Multiplayer

For a new shared action, trace the client in `src/together/`, the message format in `src/together/protocol.js` and dispatch in `rooms/state.js`. Keep decisions on the server. For example, `rooms/activities.js` applies actions while `src/together/activities.js` presents the resulting state. Shared simulation rules live in `src/rules/`.

For two visitors claiming the same chair, trace `src/together/objects.js` to `rooms/objects.js`. The server checks the room and coordinates against `rooms/seatPositions.json`. Run `tests/sharedObjects.test.js` for claims, `tests/seatManifest.test.js` for geometry and `rooms/objects.spec.js` for two players using the same outdoor bench. The bench positions come from `rooms/playfield.json`.

For sports facilities, check `scripts/field-panels.mjs` and `scripts/bake-room-motion.mjs` with the owner of `rooms/motion.js` and `rooms/playfield.js`. Check `tests/fieldPanels.test.js`, `tests/roomMotion.test.js` and `tests/athleticsShared.test.js`. For hedges, trace the visual batches in `src/engine/hedgeCrowns.js` separately from collisions in the playfield. See `tests/coverBatches.test.js`.

For shared activities, run `npm test -- tests/sharedActivities.test.js` and `npx playwright test -c rooms/playwright.config.js rooms/activity.spec.js`. The room suite launches a local Worker. Check [local multiplayer](docs/alpha.md#local-multiplayer) for broader coverage and [hosted operations](docs/alpha.md#hosted-rooms-on-pages) for the separate Pages gateway at `functions/_room/[id].js`. GitHub Pages and offline play remain solo.

## Performance and release

- Add a benchmark scene in `scripts/realism.mjs`. Keep measurement hooks in the temporary build. Check `tests/realismMarks.test.js` if changing instrumentation. Follow [repeatable checks](docs/realism.md#repeatable-checks) and run `node scripts/compare-realism.mjs before after` on matching runs. Keep the device, quality and route fixed and pause competing work on the test device.
- Vitest runs `tests/*.test.js` with `npm test`. Playwright runs `tests/*.spec.js` with `npm run e2e`. Build first with `npm run build` and ensure port 4173 is free or serving that build. The default Playwright config can reuse an existing server.
- For offline behavior, check `src/app/offline-worker.js`, `tests/install.spec.js` and `node scripts/verify-solo.mjs` after the static build. [CI and deployment](.github/workflows/check.yml) and [browser checks](.github/workflows/browser.yml) define the automated coverage.

## Multiple spaces in one building

Keep room IDs stable in `src/interiors/buildingSpaces.js`. Follow the [Bechtel survey](docs/bechtel-residence.md) or [Hameetman survey](docs/hameetman-center.md) to add a model to the appropriate room module. Test the room picker, shared links and exits in `tests/buildingSpaces.spec.js`. Rebuild only indoor collision and arrival data with `node scripts/bake-room-motion.mjs --interiors`, then run `UPDATE_SHARED_SEATS=1 npx vitest run tests/seatManifest.test.js`. Review the generated diff and test again without the flag. Use `src/together/protocol.js` and `tests/visitSurvey.test.js` to check which [visits the Worker and browser support together](docs/alpha.md#optional-interiors-in-shared-rooms). See [room links and reference limits](docs/interior-references.md#buildings-with-multiple-spaces).
