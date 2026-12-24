# Ground detail and reflecting pools

Checked December 22, 2026 against `29ae9a6`.

## Ground and trees

Run `node scripts/ground-benchmark.mjs` with Node 24. The two builders share one campus survey. After a warm-up the script alternates build order for eleven samples and reports medians. It also counts visible ground triangles at 72 headings around each of six camera positions. Counts exclude buildings, trees, water and shadows.

| Measure | General mesh tiler | Survey grid tiler |
| --- | ---: | ---: |
| Median ground packing on M3 Max | 64.6 ms | 8.7 ms |
| Ground triangles at (80, 60, 172), heading average | 271,946 | 221,776 |
| Ground triangles at (0, 100, 0), heading average | 293,206 | 227,428 |
| Ground index buffers | 7,722,624 bytes | 7,971,648 bytes |
| Ground draws across the six heading averages | 28–32 | 38–40 |

The grid tiler shares the original vertices. It removes interior edges from distant patches only if both surfaces stay within 1 cm of a common plane. Their vertical separation is therefore bounded by 2 cm. Patch boundaries retain every vertex. Nearby ground, Maximum and the collision survey keep the original triangles. Fully visible tree groups skip individual visibility checks. Partial groups still consider reflections.

The extra draws and index storage are tradeoffs. Packing time measures one startup step. Repeated browser timings varied substantially, including runs where the updated scene was slower. Measure frame times on target hardware before attributing any change in overall speed to the ground.

## Pools

For calm rectangular pools the reflector excludes static batches outside the projected water rectangle, with a margin for ripples. It falls back to the full view when a corner crosses the camera plane, when the water sloshes or when the water fills most of the screen. The regular camera, reflected texture size and quality settings stay unchanged.

In local GPU Chrome at High, 1200 × 740, two synchronous draws of each frozen pose with the reflection optimization disabled and enabled had identical RGBA pixels. These are static draws inside the mirror pass alone.

| View | Draws before → after | Triangles before → after |
| --- | ---: | ---: |
| `#institute-pool` | 94 → 64 | 611,730 → 519,474 |
| `#hall` | 108 → 81 | 1,115,271 → 743,149 |
| `#at=-51,-119,0.59,-0.48,21,1` | 108 → 8 | 636,553 → 136,509 |

The four other poses were controls with no change in reflected draws. These checks isolate culling. The art changes below deliberately change pixels. Use `tests/poolView.test.js` for the geometry and visibility restoration checks.

## Gene Pool walk

The [Caltech map](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf) identifies Beckman Institute. Compare the [walk at 4:59](https://www.youtube.com/watch?v=QTBy8gjLvgM&t=299s) with `#at=-89,-171.9,-1.77,0.075,1.7,0,first` for the arcade and path. The video establishes orientation. The [July 3, 2026 photographs](https://walkthroughthecity.com/2026/07/03/a-classic-for-all-ages/) show the stepped strands under the water. Tile count, glaze, individual bends and the camera lens are estimates. The simulator generates the mosaic locally. No source images or video frames ship.

Start at `#institute-pool`. Expand the walking tour, follow **Walk to the Gene Pool bench**, then sit and stand with **E**. The card should identify Beckman Institute on the promenade. Choosing `#beckman` explicitly should still take you to the auditorium. Run `npx playwright test tests/genePool.spec.js` to check this sequence.
