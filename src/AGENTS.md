# Source folders

`main.js` is the entry point and wires the rest together. Everything else is grouped by role.

| Folder | What goes there |
| --- | --- |
| `app/` | Startup, page UI, settings, saved state, install and offline, diagnostics, reports |
| `engine/` | Renderer, lights, shadows, sky and weather, post effects, culling, batching, quality tiers |
| `engine/ultra/` | The opt-in showcase look (`?ultra`): baked light, HDR pipeline, reflections. Loaded only on request |
| `materials/` | Surface finishes and textures: finish tables, texture generation, glazing and paving shading |
| `interiors/` | The shared room system. One building's own rooms belong with that building |
| `world/<area>/` | One building or district, with its rooms and furniture |
| `world/grounds/` | Paths, lawns, planting, trees, water and site furniture |
| `world/kit/` | Parts many buildings share: roofs, foundations, profiles, signs |
| `world/city/` | Pasadena and the mountains beyond campus |
| `gameplay/` | Walking, stairs, collisions, vehicles, walkers, sports and activities |
| `map/` | Place directory, maps, atlas, pins, photo catalogue |
| `audio/`, `soundtrack/` | Sound effects and music |
| `together/`, `rules/`, `shared/` | Multiplayer client and the rules it shares with `rooms/` |

New graphics work goes in `engine/` and `materials/`. Keep each material family in its own module so people can work on them side by side.

World construction depends on call order: moving or reordering calls in `engine/build.js` can shift collisions and seats. After changing anything solid, the integrator rebakes the room surveys (see `AGENTS.md`).
