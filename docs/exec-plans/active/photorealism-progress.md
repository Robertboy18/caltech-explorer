# Photorealism progress

## 2026-12-31

- Started from `ccfa87d`.
- First review of the earlier build: no image textures; outdoor light renders in 8 bits with no tone mapping; many factual and visual gaps in recently modelled places.
- Grouped 528 loose files in `src/` (and 90 in `src/world/`) into folders.
- Six independent code reviews returned 68 findings, now being verified.
- Showcase started on the reading room (`photoreal/showcase`), behind `?ultra`; the normal view is unchanged.
  - Bounced light is path-traced into a 0.4 m grid of ambient cubes (`tools/bake/`), 0.7 MB for the room, about 25 s on an RTX 5090.
  - At run time: shadowed sun through the real window openings, HDR with contact shade, glow and a filmic curve, and box-projected reflections on polished wood.
  - Still wrong against the footage: chair backs need thinner slats and an arched rail, table lamps need stacked copper shades, and there are no seated readers.
  - The vault, end wall and lettering were already modelled. An earlier review reported them missing because its views were on other floors.

## Baking a room

```
node tools/bake/export-room.mjs <app url> '<view hash>' room.soup
blender -b --factory-startup -P tools/bake/bake_probes.py -- room.soup public/ultra/<room>.light
```

Rebake after moving walls, windows or large furniture. The grid tolerates small changes.
