# Caltech Simulator

- Push to `main` only when a maintainer approves that release in the current session: it publishes the site. Otherwise commit to a branch. Never force-push or deploy a Worker without the same approval.
- Before pushing anything, check the latest remote branches, preserve concurrent edits, and run `npm test` and `npm run build`.
- After an approved push to `main`, check the GitHub Pages deployment and the [live simulator](https://robertboy18.github.io/caltech-explorer/). Report whether the update is live, pending, or blocked.
- Check the latest available 2026 campus photos and official maps when editing locations. Distinguish measured dimensions from estimates and compare the rendered view against the reference.
- When only one side of a building is shown, apply its window and wall pattern to all sides. Follow side-specific references when provided.

## Find your change

Source is grouped by role in `src/`; see [src/AGENTS.md](src/AGENTS.md) for the folders. Plans and progress for larger efforts live in [docs/exec-plans/](docs/exec-plans/).

## Working with other agents

- One worktree and branch per agent. Never edit or clean another agent's worktree, or stop a server you did not start.
- One agent owns each shared file (`src/main.js`, `src/engine/build.js`, `src/app/ui.js`, `src/app/ui.css`) at a time.
- Only the integrator regenerates `rooms/playfield.json`, `rooms/hideSight.json`, `rooms/hideSpots.json` and `rooms/seatPositions.json`.
- Give each running test server its own port. Playwright reuses whatever already answers on its port, which may be another build.
- Reviewers launched with `tools/review/` are read-only and report findings; a finding is acted on once it has been verified.

Use Node 24. Run `npm ci` in a new worktree and `npm run dev` for a local preview. Start with the [developer map](ARCHITECTURE.md) for the relevant code, tests and reference notes.

- [Buildings and interiors](ARCHITECTURE.md#buildings-and-interiors) covers the exterior survey and room models. For another floor or a new visit, follow [multiple spaces in one building](ARCHITECTURE.md#multiple-spaces-in-one-building).
- [Simulation and sound](ARCHITECTURE.md#simulation-and-sound) covers movement, directions and audio.
- [Multiplayer](ARCHITECTURE.md#multiplayer) traces a room action from the browser to the Worker.
- [Performance and release](ARCHITECTURE.md#performance-and-release) covers matched benchmarks, offline builds and browser checks.
- [Documentation maintenance](docs/maintenance.md) describes the gardener's limited role.

Keep reference media and local comparison outputs out of the shipped assets and Git. Check the diff for unrelated edits, especially in a checkout with concurrent work.
