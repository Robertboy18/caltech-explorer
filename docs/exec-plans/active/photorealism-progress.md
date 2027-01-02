# Photorealism progress

## 2026-12-31

- Started from `ccfa87d`.
- First review of the earlier build: no image textures; outdoor light renders in 8 bits with no tone mapping; many factual and visual gaps in recently modelled places.
- Grouped 528 loose files in `src/` (and 90 in `src/world/`) into folders.
- Six independent code reviews returned 68 findings, now being verified.
- Of the 68 code-review findings, 53 held up. The fixes are merged, and a second review round fixed what the first fixes broke.
  Merged result: 6,897 unit, 165 browser and 33 room tests pass, and the build succeeds. Room server changes need a Worker deploy to take effect.
- Left open on purpose:
  - Flight can lift about 0.5 m over roof edges; the chase camera is recomputed more often than needed.
  - A modified client could claim a Catalina walkway height during hide-and-seek. Checking it on the server snapped honest players back, so it was reverted.
  - Hide-and-seek corrects stance changes more often on a poor connection than before.
- Fixes 1-9, 12, 13 and 40 from `photorealism-fixes.md` are merged: shade and ceiling colour, sky, road markings, distant trees, walking clear of the garden hedge, night lamps and windows, olive trees and planting beds.
  Merged result: 6,991 unit, 165 browser and 33 room tests pass. Room surveys rebaked.
- Still imperfect after batch 1:
  - Lamps light through roofs and thin walls in a few places, and night wall lighting is not switched off at low quality.
  - Jorgensen lobby lettering is faint at night; one Browne north door is half lit.
  - Riders have no route from a narrow strip beside the garden hedge.
  - Frame rate was not measured on a weak machine.
- Showcase started on the reading room (`photoreal/showcase`), behind `?ultra`; the normal view is unchanged.
  - Bounced light is path-traced into a 0.4 m grid of ambient cubes (`tools/bake/`), 0.7 MB for the room, about 25 s on an RTX 5090.
  - At run time: shadowed sun through the real window openings, HDR with contact shade, glow and a filmic curve, and box-projected reflections on polished wood.
  - Still wrong against the footage: chair backs need thinner slats and an arched rail, table lamps need stacked copper shades, and there are no seated readers.
  - The vault, end wall and lettering were already modelled. An earlier review reported them missing because its views were on other floors.

## 2027-01-01

- Fixes 10, 11 and 14-25 are merged: focal shapes, parked cars, the South Houses court, the Athenaeum dining room, roofs, seated people and runners, Chen, Resnick, Hale, the athletics areas, the name walls and the East Bridge entrance.
- Walking and riding links rebaked for the first time since the hiding cover went in; until now they led through planters. `tests/bakedLinks.test.js` fails on a stale network. Every listed destination but the private study terrace has a walking and a riding route.
- The tile roofs are now a rose brick red, matched to the drone footage.
- The wider Hale arcade cut the drive to East Bridge: its new railing closed the level end bay the mapped walk and carts used, and its second wall crowded the gallery walk. That bay is open again and the walk runs half a metre further out.
- Still imperfect after batch 2:
  - Hale arcade: the footage shows the level way through the second arch east of the bust and a door in the end bay. The model has steps in the former and passes through the latter.
  - South Houses: the wall above the new stairs is tall and plain, where the footage has a lower scalloped parapet and a roof terrace. It needs its own entry.
  - Resnick flight collision follows the old footprint.
  - Companions and runners pass through carts and bikes. Seated figures keep full detail for a flyer overhead, and terraces draw about 10% more triangles at every quality level.
  - Parked cars add up to 20,000 triangles and 10 draw calls at street views. Chen's windows away from the corner are guessed.
  - Frame rate was not measured for this batch.
- Night and motion recheck added entries 41-51 to the fix list. Not started. Street lamps (entry 30) is the most visible gap at night.
- The room server bundles the room surveys, so a release needs a Worker deploy.

## Baking a room

```
node tools/bake/export-room.mjs <app url> '<view hash>' room.soup
blender -b --factory-startup -P tools/bake/bake_probes.py -- room.soup public/ultra/<room>.light
```

Rebake after moving walls, windows or large furniture. The grid tolerates small changes.
