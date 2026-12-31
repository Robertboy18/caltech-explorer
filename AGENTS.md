# Caltech Simulator

- Push tested changes directly to `main` unless Robert explicitly requests another workflow. Skip feature branches and pull requests by default.
- Check the latest remote `main` before pushing. Preserve concurrent edits and never force-push.
- Run `npm test` and `npm run build` before pushing.
- After pushing, check the GitHub Pages deployment and the [live simulator](https://robertboy18.github.io/caltech-explorer/). Report whether the update is live, pending, or blocked.
- Check the latest available 2026 campus photos and official maps when editing locations. Distinguish measured dimensions from estimates and compare the rendered view against the reference.
- When only one side of a building is shown, apply its window and wall pattern to all sides. Follow side-specific references when provided.

## Find your change

Use Node 24. Run `npm ci` in a new worktree and `npm run dev` for a local preview. Start with the [developer map](ARCHITECTURE.md) for the relevant code, tests and reference notes.

- [Buildings and interiors](ARCHITECTURE.md#buildings-and-interiors) covers the exterior survey and room models. For another floor or a new visit, follow [multiple spaces in one building](ARCHITECTURE.md#multiple-spaces-in-one-building).
- [Simulation and sound](ARCHITECTURE.md#simulation-and-sound) covers movement, directions and audio.
- [Multiplayer](ARCHITECTURE.md#multiplayer) traces a room action from the browser to the Worker.
- [Performance and release](ARCHITECTURE.md#performance-and-release) covers matched benchmarks, offline builds and browser checks.
- [Documentation maintenance](docs/maintenance.md) describes the gardener's limited role.

Keep reference media and local comparison outputs out of the shipped assets and Git. Check the diff for unrelated edits, especially in a checkout with concurrent work.
