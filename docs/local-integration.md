# Working on the unified local preview

The current preview is the last working combination of the campus, soccer, shared games and soundtrack. Start by identifying what the preview actually serves. The primary checkout, newest branch, installed app and running room process can each have a different revision.

## Coordination

Use `git worktree list`, check the owners of ports 4192 and 4292 and compare the served release ID with the on-disk index, worker manifest and last integration record. Check dirty files in the relevant worktrees. Stop on an ambiguous baseline. Preserve all worktrees, branches, local libraries and running sessions.

Resolve the same ignored directory in every linked checkout with

```sh
root=$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")
coord="$root/.cache/realism/coordination"
```

Confirm this path is ignored from the primary checkout. Use separate worktrees under `.worktrees/`. Read `OWNERSHIP.md` and `CONTRACTS.md` there before editing. Each owner maintains `sessions/<owner>.md` and submits a handoff in `handoffs/<owner>-<sha>.md`. Include base, branch, tested SHA, dependencies, paths, requested hooks, behavior, test commands and results, performance impact, compatibility, open issues and next action. Keep media and screenshots private. Only the integrator writes `INTEGRATION.md` and `PUBLICATION.md`.

The integrator owns the single local branch `local/world-integration`, main loop, build, places, shared UI, scene registries, rendering, lifecycle hooks and preview infrastructure. The feature owner controls gameplay and authoritative rooms. The music owner controls playback and soundtrack. Agree on small data contracts and cancellation semantics before editing. Owners submit feature modules separately from shared-file wiring. Integrate tested dependencies first, apply hooks once and run combined regressions. Leave unfinished work in its own checkout. Local branches stay local. Any later GitHub review should use explicitly approved non-main branches grouped by dependency. This workflow never pushes main or opens PRs automatically.

## Incremental organization

Keep the existing stack and public import paths. Move only a touched responsibility with a test and a compatibility export for any existing consumers.

| Area | Boundary |
| --- | --- |
| `src/app` | Initialization, feature composition and disposal. Keep `src/main.js` as the entry. |
| `src/engine` | Rendering, quality and resource lifetimes, such as the deferred sky guide. |
| `src/world` | Geometry and place-specific content such as Pasadena windows. |
| `src/gameplay` | Local player actions and simulations. Keep existing shared rules deterministic. |
| `src/multiplayer` | Client adapters around `src/together`. The server stays in `rooms/`. |
| `src/audio` | Playback and assets. Keep current soundtrack entry points. |
| `src/ui` | Presentation such as clock and compass updates. |
| `src/shared/contracts` | Small shared data formats without DOM, sound, renderer or server imports. |

These are destinations for incremental work. Keep distributable assets in `public/`, tooling in `scripts/`, tests in `tests/` and `rooms/`, evidence notes in `docs/` and automation in `.github/`. Do not add empty directories or duplicate existing registries.

## Candidate and rollback

1. Check for another publisher and recheck the preview head. Use Node 24 and existing dependencies. In the clean integration worktree set `LOCAL_SITE` to the absolute root used by the running preview. Record `readlink "$LOCAL_SITE/current"`. Verify the private listening library resolves to the same files.
2. Run `npm test`, `npm run build`, `node scripts/verify-solo.mjs`, `npm run e2e` and the room Playwright config separately. Use the real local Worker and fresh, isolated test storage. Check client and server capabilities against the running version. Coordinate backend changes separately. Switching the frontend does not update the Worker.
3. Use `node scripts/local-site/publish.mjs stage`. Record the JSON result with SHA, release, previous link and revision. This builds into a new directory. For a different free candidate port set `CANDIDATE_PORT` before building.
4. Point an isolated site's current link at that exact build. Run the local server with the isolated `LOCAL_SITE`, `PORT` and `ROOM_PORT`. Use free ports, typically 4193 and 4293. Keep the existing servers running. Test multiple clients, reload and offline behavior, soccer, music, navigation and the changed camera views. Compare identical device, quality, time, weather and route samples without concurrent heavy jobs. Investigate repeatable regressions over 5%.
5. Rehearse switching and rolling back using private release copies. Check two open tabs show **Update ready · Reload**. Reload one by choice and open a lazy scene in the other. Keep old chunks and the previous release.
6. Only the integrator acting as the single publisher runs `node scripts/local-site/publish.mjs switch releases/<expected> <tested-name>` against the original site. Check the expected link against the recorded value, even after resuming. A changed link or occupied lock stops publication. Identify the owner and reconcile rather than deleting a lock. The switch rechecks integrity and swaps one symlink atomically.
7. Verify 4192 serves the tested revision, the listening library, old lazy assets and the room status endpoint. Log the previous link, exact release, SHA and checks. If verification fails, switch back using `switch releases/<tested-name> <previous-name>` after confirming the active release. Preserve old assets for open tabs. Never force a browser reload.

### Running the room tests without installing anything

Check port 4201 is unused and reserve it for the test run. If busy, coordinate with its owner and wait. The specs rely on this address. Set `WRANGLER_JS` to an absolute path to an existing Wrangler 4.176.0 CLI entry point. Stop if unavailable. From the integration checkout, use a fresh directory for each run.

```sh
npm run build:rooms &&
  mkdir -p .cache/rooms &&
  state=$(mktemp -d "$PWD/.cache/rooms/test-state.XXXXXX") &&
  (cd rooms && WRANGLER_SEND_METRICS=false node "${WRANGLER_JS:?existing Wrangler required}" dev --local \
    --ip 127.0.0.1 --port 4201 --inspector-port 0 --persist-to "$state" --show-interactive-dev-session=false)
```

In another terminal verify that this instance owns 4201 and its site responds, then run
`USE_LOCAL_ROOMS=1 npm_config_offline=true ./node_modules/.bin/playwright test -c rooms/playwright.config.js`.
Stop only your test process afterwards. The default room command can fetch Wrangler and reuse earlier room state. Do not use it for this isolated check.

### Recovering a missing local room server

Run `node scripts/local-site/health.mjs` in the checkout that matches the preview. It reads the frontend release and checks the gateway and direct Worker against the checkout’s protocol without creating a room. For the candidate use `PORT=4193 ROOM_PORT=4293`. A working homepage alone does not establish that rooms work.

If the gateway returns 502, confirm the direct check fails and check the actual listener and owner of 4292. Coordinate with the room owner. Leave a running server alone. For a stopped Worker, identify the matching Worker revision, local config and original persistence directory from the publication record. Verify that no process is using the database. Make and compare a private cold copy before recovery. Stop if the path or revision is uncertain. From that matching checkout, use an existing CLI and a dedicated supervised terminal for the local Worker.

```sh
test -d "${LOCAL_SITE:?}/state" &&
  WRANGLER_SEND_METRICS=false node "${WRANGLER_JS:?}" dev --local \
    --config scripts/local-site/wrangler.jsonc --ip 127.0.0.1 --port 4292 \
    --inspector-port 0 --persist-to "$LOCAL_SITE/state" --show-interactive-dev-session=false
```

Recheck health and the expected revision. Never copy a backup over a running database. Keep soak, restart and browser tests on their own ports and disposable storage.

For a separate front end, run `LOCAL_SITE=/absolute/path/to/candidate PORT=4193 ROOM_PORT=4293 node scripts/local-site/serve.mjs`. Check both ports for listeners first. The build embeds both 4192 and the candidate port, so use the same candidate port at staging and rehearsal. The switch changes the frontend release only. Record its SHA, old and new link, retained assets, Worker revision and checks in the private `PUBLICATION.md`.
