# Realism checks

## Red Door Marketplace, Hameetman Center

Reviewed on December 18, 2026. The references show the public café and student lounge in the building that replaced Winnett. Original geometry and generated textures ship with the game. The photos are for comparison only.

| Reference | Evidence and limitations |
| --- | --- |
| [Campus map, July 2026](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf) and [Facilities](https://arcgis.facilities.caltech.edu/Server/rest/services/Hosted/Sara_Building_Info/FeatureServer/0) | Building 51 and the L-shaped footprint. The north wing is approximately 17.9 m across at the café. These are exterior measurements. |
| [Opening coverage, 2019](https://www.caltech.edu/about/news/campus-celebrates-opening-hameetman-center) and [Facilities gallery](https://fpdc.caltech.edu/capital-projects/recent-past-projects/hameetman-center) | Dark exposed deck, red portal, white island, open lobby and modular seating. The door is at the north end, with the island on the right as you enter. |
| [Foodservice Equipment Reports, June 2019](https://www.fermag.com/articles/9373-inside-caltechs-ventless-red-door-marketplace/) | The reported 262 ft² working island is about 24.34 m². Three work lines, two front tills, glass guards about 61 cm high, pickup by the espresso station, a rear till, perpendicular shelves and a refrigerator wall. The article's larger 2,116 ft² figure includes service space. |
| [Pankow Builders portfolio](https://www.pankow.com/projects/project-three-sng7y-kn4sc-x26nh-jlg7h) | Cafeteria 1 and 2 give opposite diagonals across the front counter, with the live-edge slab and angled menu between the doors and lounge. Cafeteria 3, 5 and 6 show the ceiling, glazing, tall tables and sofas. Lounge 1–3 establish the long sight line back to the entrance. Capture dates unverified. |
| [Caltech Magazine barista portrait](https://magazine.caltech.edu/post/socaltech-vincent-lopez) and [current Dining listing](https://dining.caltech.edu/where-to-eat-) | A register and service staff, espresso, pastries, a store and number-based collection. No confirmation of every equipment location in 2026. |

The model centers the door locally at x = 0, z = 5.38 m. Subtract local x and z from campus (130.2, 30.93) for the outdoor position. The counter footprint of 4.2 × 5.8 m fits the reported area. Aspect ratio, room divisions, staff positions, case contents, signs, furniture counts, stair reveal and courtyard scenery are estimates. Small prints represent the rotating display. Private spaces are omitted. Simulated service takes a few seconds and does not place a real order.

Open `#inside-051`. Walk down the aisle, press E at the till and follow the pickup prompt to the espresso end. Approach a chair on the long table's aisle side or a lounge seat and press E. Stand with E or move. Walk back through the red doors or press Escape to return to the terrace.

## Repeatable checks

Use Node 24, installed Playwright Chromium or a local Chrome path in `CHROME_PATH`. Run `node scripts/realism.mjs current` to build an instrumented copy under `.cache/realism/current/`. The normal build contains no camera or renderer inspection hooks. Choose another simple name for a separate run. Set `ROOT` to an archived checkout with compatible entry points and dependencies for comparisons. Set `VISUAL_ONLY=1` to skip timing, `TIMING_ONLY=1` to skip screenshots, or `EXPORT_SCENE=1` to write local meshes and camera matrices for offline comparison.

The benchmark uses a seeded scene, 1200 × 740 CSS pixels and fixed Pasadena times. It advances movement by 1/60 s per frame while measuring real frame intervals. It discards 20 warmup frames per segment. JS submission time includes any driver waits. GPU samples use WebGL timer queries where supported. Startup measures elapsed time to the application ready signal, with transfer sizes from Resource Timing. JS heap estimates fluctuate with garbage collection. Compare retained texture, geometry and shader program counts after repeated exits. These counts do not measure GPU bytes.

## Adaptive graphics

Auto starts at High. As with a video player's Auto setting, quality changes when playback struggles and recovers after it stays smooth. Here the signal is frame time during active rendering. It does not require a connection or send telemetry. Settings shows the current level. Low, Balanced, High and Maximum stay fixed until changed.

The controller uses the median and 85th percentile over at least 1.2 seconds of rendered movement. Two slow windows lower the level. Moving back up requires 5 good windows, or 10 to reach Maximum. A cooldown, longer backoff on a failed promotion, and separate thresholds prevent oscillation. A consistent 30 Hz cadence after a reduction can recover detail more slowly. These are sampling targets, not frame-rate guarantees. Hidden tabs, menus, loading, the initial warmup, isolated stalls and idle canvas reuse do not drive the controller. Resolution changes apply to the 3D buffer. The DOM, collision and interaction data stay independent.

Use `QUALITY=low`, `balanced`, `high`, `maximum` or `auto` to select a level for a benchmark run. Use `TRIALS=1 TIMING_ONLY=1` on the current checkout for isolated changes to pixel ratio, postprocessing, shadows and reflections. Compare both High runs for natural variation. Measurements from an emulated viewport on a desktop GPU do not describe a phone.

### Geometry and reflections

`PROFILE=1` captures the geometry counters in place of a timing run. The byte totals cover unique array buffers attached to the scene at that point. They exclude inactive alternative indices, textures, render targets, the driver and other application memory. Static positions retain 32-bit precision. Signed normalized 16-bit face normals and half-precision linear colors and lamp intensities preserve gradients and highlights. Distant small cylinders reuse eight sides of the original 24, with intact caps. One draw range per tile selects these or the full mesh. The changeover has a distance margin to avoid switching back and forth near a boundary. Water visibility bounds also constrain which trees and terrain tiles are needed for reflections.
