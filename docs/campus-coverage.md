# Campus coverage

Open **Settings → Campus reconstruction** or `#reconstruction`. Search by
name, campus number, room title or scene key. The map lists 194 footprints
under 150 campus numbers. The interior filter selects 44 footprints with 46
main visits. [Seven buildings](interior-references.md#buildings-with-multiple-spaces)
add 23 more spaces, for 69 indexed visits. One visit can depict only part of a floor.

Open a footprint and choose **Enter** for the main visit. Under **Other
spaces**, open a named link or copy it. For example, `#inside-014-8`
is a representative twelve-bedroom suite, and `#inside-051-1` is the store.
The final number identifies a scene. Shared rooms offer [visits understood by both sides](alpha.md#optional-interiors-in-shared-rooms). Everything in the index uses local data and cached scenes.

## Why the counts differ

[Original survey](campus-review.md#exterior-coverage) ·
[Exterior ledger](exterior-ledger.md) ·
[Rendering rules](../src/world/broad/broadCafe.js)

Use the zero-based index in `public/data/campus.json` before filtering. The
201 outlines in the original review covered 174 numbered polygons, 22 Catalina
components and five unnumbered outlines. Cross-checking the original review CSV
against the ledger at `6dedd3a` gives these seven differences.

| Raw ID | Current treatment |
| --- | --- |
| 73 | Broad substation 275 is landscaped at grade. |
| 76 | Broad Café 096C shares the rebuilt outline at 75. |
| 355, 356, 357, 685 | Unnumbered Hill outbuildings remain in the context model. |
| 440 | Caltech Postdoc Housing remains in the context model. |

The same exclusions reduce 198 usable roof samples to 192 because 73 had no
sample. The [roof notes](exteriors.md#reading-the-heights) describe the two
remaining gaps. A dominant laser return alone cannot confirm a wall height.

Across all 887 imported polygons the two Broad changes leave 885 room-index
slots. The renderer also drops 20 exact duplicate scenery polygons, leaving
865 rendered footprints, including 194 in the index and 671 in context.
The exterior pass at `50b9046` filtered duplicates. Revision `56c104c`
preserved the pre-deduplication slots for saved visits. Keep the five
unnumbered campus assets in the review queue even though the player index
uses numbered buildings.

## Private review

From the project root with Node 24 and dependencies installed, run

```sh
node scripts/campus-coverage.mjs
npx vitest run tests/coverage.test.js tests/campusCoverage.test.js
npx playwright test tests/coverage.spec.js tests/buildingSpaces.spec.js
```

The first command writes `.cache/realism/campus-coverage.json`. It reads the
repository offline. It does not need the original CSV or private video cache.
Each raw ID occurs once in `footprints` or `excluded`. Start with
`014/37` or `051/4` and open the local `view` fragment. Look up that ID in
the exterior ledger for possible references. A link alone proves no match.

| Record | Baseline and interpretation |
| --- | --- |
| Footprints | Use the parent ID to record a separate check of the outline and height. The status does not propagate to individual sides or rooms. |
| Faces | 2,573 nonzero perimeter and courtyard edges. Ring 0 is the exterior. Orientations use the nearest compass octant, with north at negative z. Some edges can be hidden or span several surfaces. Confirm visibility against a render first. |
| Entrances | 111 distinct simulator entrance targets on 69 footprints. Associate a target with its nearest same-code footprint. Confirm the side, position, approach and actual door in context. |
| Rooms | 69 indexed visits. The Page hall and meditation shell have no verified visual layout. Other scenes remain estimates, including sample plans and shared photographic examples. |
| Floors | The three additional Fairchild views use IDs such as `043/152/floor/043-b`. The reading room stays under `rooms`. Check a level separately from the link that leads there. |
| Links | 111 entrance approaches, 82 general viewpoints, three additional library floor links, five modeled connections and 18 picker-only destinations. The connections are the shop doors, TechHub lift, Dabney north door, Dabney library stair and Avery court door. These describe simulator access. No walkable corridor is inferred from a picker. |
| Gaps | No sample, entrance target, indexed room or approach means more evidence is needed. Absence from the inventory does not show that a real feature is absent. |

The default report awards **zero verified** features. Estimated means some
basis exists for a model. Unverified means direct evidence is missing.
Excluded items remain visible separately. The date is the documented
review date when available. A null date means unknown. Keep any actual
capture date, timecode and viewing angle in the observation.

For a recheck, create a separate private JSON object keyed by exact feature
ID. Include the tested commit under `revision` when evaluating a render.
The following example records a gap in the initial evidence.

```json
{
  "014/37/face/0/0": {
    "status": "unverified",
    "source": "docs/exterior-ledger.md, 014/37",
    "date": "2026-12-27",
    "revision": "6dedd3a",
    "confidence": "low",
    "observation": "The ledger does not identify this individual edge.",
    "next": "Check visibility and find a matching north-facing elevation."
  }
}
```

Run `node scripts/campus-coverage.mjs .cache/realism/campus-reviews.json`.
Use `low`, `medium` or `high` confidence. A `verified` record also requires
an `artifact` string identifying the checked render or test. The script checks
fields and IDs. A reviewer must inspect the evidence, record the tested
revision and confirm that endpoints still match after polygon changes.
Individual reviews never automatically mark a whole footprint verified.
Keep the evidence, private images and observations out of shipped assets.
