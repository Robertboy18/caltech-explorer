# Caltech World alpha

This work stays on `alpha-features`. It uses the same survey and scene coordinates as the production simulator. Local galleries, test traces, reference photos and video frames stay under the ignored `.cache/realism/` directory.

## Reproduce a comparison

Use Node 24 and an isolated archive of the baseline. Run one timing pass at a time on the same machine. Close the test browser between runs and keep the same Chrome binary. The harness makes its own temporary Vite build, seeds the scene and fixes the clock to December 18, 2026 at 1:30 pm and 9:30 pm Pasadena time.

```sh
mkdir -p .cache/realism/reference
git archive c116ab4 | tar -xf - -C .cache/realism/reference
ln -s "$PWD/node_modules" .cache/realism/reference/node_modules
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export TIMING_ONLY=1 FLY_THROUGH=1 COLLECT_GC=1
ROOT=.cache/realism/reference node scripts/realism.mjs before
node scripts/realism.mjs after
node scripts/compare-realism.mjs before after
```

For a second matched pair, prefix both timing commands with `MOBILE=1 QUALITY=auto` and choose new output names. This emulates a Pixel 7 viewport and touch input on the host GPU. It cannot reproduce a physical phone's thermal limits or WebGL memory budget. A separate run with `TRIALS=1` sweeps internal resolution, reflection passes, postprocessing, shadows and manual quality levels.

Earlier measurements use the corresponding commits in the current branch history. Some were captured before a separate pedestrian experiment was removed. The first-frame comparison below was repeated on the current history.

The long path runs for 710 flying frames followed by a 210-frame camera turn. Shorter active samples exclude 20 warmup frames. GPU timer queries are optional. Entry and exit times cover the input event through submission of the first frame in the new space. Cold and warm transfer refer to the browser's reported subresource bytes from the local test server. A warm load is a reload in the same context. These measurements exclude real internet latency.

## Startup and flight

Recorded December 20, 2026 in Chrome 159 on Apple M3 Max Metal. Matched snapshots compare c116ab4 with the terrain worker, compacted geometry and staged construction before the additional district culling pass. Values are representative paired runs. Frame times are 95th percentiles.

| Metric | Desktop High before | Desktop High after | Mobile Auto before | Mobile Auto after |
| --- | ---: | ---: | ---: | ---: |
| Cold ready, ms | 3554 | 2802 | 2997 | 2507 |
| Warm ready, ms | 3136 | 2559 | 2690 | 2316 |
| Longest recorded startup task, ms | 3256 | 400 | 2750 | 284 |
| Attached geometry, MB | 326.9 | 262.0 | 327.4 | 259.6 |
| Retained backing after ten café returns, MB | 417.1 | 377.3 | 404.1 | 339.2 |
| Bike, ms | 16.8 | 16.7 | 16.8 | 16.7 |
| Flight, ms | 16.7 | 16.8 | 16.8 | 16.7 |
| Interior, ms | 16.8 | 16.8 | 16.7 | 16.7 |
| Night, ms | 16.7 | 16.7 | 16.8 | 16.8 |

The compiled worker adds about 8 kB of cold transfer. The offline snapshot keeps one validated elevation survey, saving the redundant 2,404,402-byte raw file on browsers that decode the packed data. Ten visits added zero renderer geometry or texture objects in the two revised runs. Retained backing comes from Chrome after forced collection. Attached geometry counts shared buffers once and excludes inactive detail levels, textures and render targets. Neither measure captures all GPU allocations.

The worker takes the road coverage buffer and computes edge distances while the main thread builds the campus. Initial trials using OffscreenCanvas stalled on canvas readback. Keeping raster capture on the main thread and waiting briefly for the first worker acknowledgement allowed the distance calculations to overlap construction. The same routines run synchronously if worker startup or delivery fails.

Terrain, entrances, paths and collision remain resident. The renderer shares matching corners only after checking normals, colors, emissive values and glazing. District and foliage culling retain offscreen shadow casters and pool reflections. Room staging and shader warmup remain tied to proximity. No separate network fetch is needed for each district.

A local KTX2 encoding trial used the procedural 512 × 512 four-channel terrain grain. UASTC took 341,798 bytes and ETC1S took 95,514 bytes with mipmaps. The Three.js transcoder adds about 260 kB compressed. The current grain needs no texture download and took about 59 ms to generate in Node. The test did not justify adding a runtime codec for this asset. No decoder or test image ships.

Auto starts at High on desktop and Low on compact devices. It uses sustained frame timing during movement to step down and requires longer stable runs to recover. Like adaptive video quality, it keeps the user's preference separate from the level currently playing. Here the browser changes the rendering work and pixel count. The HUD and controls retain display resolution. Manual settings stay fixed. Maximum is available explicitly, including on mobile where it can exceed the device's memory budget.

On compact displays, Auto can raise resolution above the manual Performance preset while retaining its simpler lighting. A 52.5 s continuous turn in Pixel 7 emulation on the same Mac compared `1ad76ae` to this change. Both runs had 3,152 frames, 16.7 ms p95 and none over 33.5 ms. Both started at 271 × 553 and reached 333 × 679 after 6.1 s. The revision reached 412 × 839 at 19.3 s, 515 × 1048 at 32.4 s and 618 × 1258 at 45.6 s. The last stage had a GPU p95 of 4.2 ms. A physical phone may stay at the first step. The [controller notes](realism.md#adaptive-graphics) cover the limits and backoff.

```sh
MOBILE=1 QUALITY=auto RESOLUTION_TRIALS=1 TIMING_ONLY=1 node scripts/realism.mjs sharpness
```

This saves one matched outdoor, café and flight view before and after the turn. Compare the active intervals in `resolution.stages` and the whole turn's frame statistics in `resolution`. Screen captures happen outside the timed motion.

A separate built-site check delivered every fourth browser animation callback while holding a turn. It left the clock and Auto controller unmodified. The emulated phone returned from 412 × 839 to 271 × 553 in 5.9 s. When normal callbacks resumed, it waited 95.3 s before trying Performance, then 13.2 s before restoring the next resolution step. Manual Maximum held 824 × 1678 through the same slowdown for 11.5 s. This tests the controller under a simulated slowdown. It does not measure thermal performance.

### Exterior surface memory

The large exterior batches repeat 30,680 distinct combinations of paint and illumination on the reference build. They share a [Three.js data texture](https://threejs.org/docs/pages/DataTexture.html) containing their existing half-precision values. A 16-bit finish number replaces four half floats per vertex. Glass and corner information, position and normals stay independent. The shader looks up the finish before interpolating across a triangle. A new district can widen its own indices if the number of finishes passes 65,536.

We tried packing after merging the geometry, then tagging each vertex when the builder reads the painted surface. The latter avoids allocating another large color array. In three alternating starts on the same M3 Max, the median cold launch went from 2,943 to 2,858 ms and the median warm launch from 2,659 to 2,564 ms. The initial post-merge version took longer. The revised version precompiles both opaque blocks and glazing.

| Check against `eab69fa` | High before | High after | Mobile Auto before | Mobile Auto after |
|---|---:|---:|---:|---:|
| Attached geometry, MB | 275.4 | 230.8 | 272.7 | 228.1 |
| Chrome backing storage after ten visits, MB | 393.2 | 346.6 | 355.0 | 308.5 |
| Long flight frames over 50 ms | 0 | 0 | 0 | 0 |

The shared 256 × 120 texture adds 245,760 bytes before driver overhead. The attached geometry count excludes textures. In a separate rendering check the old and new outdoor materials were drawn on the same frame, isolating them from moving people and clouds. All 15,406,904 sampled pixels matched across Red Door, Caltech Hall, a flight above the courts and the gym area at two times, on High, phone-sized Low and Maximum with rain selected. The small WebGL test checks the two finishes on either side of a row boundary.

### Responsive startup and stable tree placement

A second matched pair on December 20 compares `c1b9097` with the revised loader. Chrome 159, M3 Max, 1:30 pm Pacific on December 18 in the simulation, fair weather and the same Red Door camera. Desktop ran at 1200 × 740 High. The slower run used Pixel 7 Auto with `CPU_RATE=4` and the same desktop GPU. These single pairs illustrate performance on this computer. They cannot predict a particular phone's frame rate.

| Launch measurement | Desktop before | Desktop after | Slowed mobile before | Slowed mobile after |
|---|---:|---:|---:|---:|
| Cold ready, ms | 2878 | 2490 | 9488 | 8075 |
| Warm ready, ms | 2568 | 2166 | 8603 | 7134 |
| Longest cold task, ms | 247 | 166 | 917 | 310 |
| Cold time beyond 50 ms per task, ms | 1485 | 307 | 6625 | 2238 |
| Warm time beyond 50 ms per task, ms | 1322 | 236 | 5921 | 1813 |
| Cold transfer, kB | 2193.8 | 2195.3 | 2193.8 | 2195.3 |

Terrain rows, planting beds and walking routes yield between batches. The loader uses [scheduler.yield](https://developer.mozilla.org/en-US/docs/Web/API/Scheduler/yield) or a short-lived [message channel](https://developer.mozilla.org/en-US/docs/Web/API/MessageChannel). A separate WebKit check on the Mac at iPhone 15 Pro dimensions found over 200 ms of waiting across 41–42 consecutive timer breaks. Message delivery brought that down to 44–45 ms. In an intermediate build with the new breaks, three launches took 2264–2272 ms against 2657–2706 ms before this pass. No physical iPhone was measured.

The first-frame test at Red Door used 29 shader programs after the initial draw. Compiling all instanced materials early raised that to 32. Warming representative plant shaders and honoring explicit preparation requests moved four compilations out of the first draw, from 19 down to 15. The final pass prepared 30 programs in total, including both painted car bodies and uncolored trim.

Previously, sampling grass color from different canvas sizes shifted subsequent tree positions, widths and walking clearance. The compact texture changed the radius of a trunk at campus (216, −199) from 0.256 to 0.310 m, blocking one pedestrian sample. Procedural infill now uses a 600-byte map of candidates from the original full-size terrain. The ordinary building, path and spacing checks still apply. These are illustrative trees. The file does not estimate tree locations from photos.

Rebuild candidate bits after an intentional background planting change with `BAKE_TREES=1 VISUAL_ONLY=1 TIMING_ONLY=1 node scripts/realism.mjs tree-layout`. The file lands in `.cache/realism/tree-layout/treeSites.bin`. Compare the new scene with the current one before replacing `src/world/grounds/treeSites.bin` or rebuilding the route network. The same full-size raster regenerated this version byte for byte. Both screen profiles produced the same 2057 tree transforms, 256 pedestrian segments and 169 destination records. All 3090 desktop geometry arrays in the pre-culling comparison matched the baseline. Both profiles routed the same 168 public destinations on foot and bike, with identical distances from the central walk.

### First frame and input during startup

On December 20 we compared `8ba36b9` with `6473513` in alternating order. Each column shows medians of three launches on the M3 Max in Chrome 159. Run `STARTUP_ONLY=1 TIMING_ONLY=1 STARTUP_HOME=1 node scripts/realism.mjs home` for the desktop opening flight on High. Replace `STARTUP_HOME=1` with `MOBILE=1 QUALITY=auto CPU_RATE=4` to start at Red Door in phone emulation. Compare within each pair. The slowdown applies to the browser page and does not simulate a slower worker, GPU or phone memory.

| Launch measurement | Home before | Home after | Red Door before | Red Door after |
|---|---:|---:|---:|---:|
| Cold ready, ms | 2540 | 2477 | 8474 | 8174 |
| Warm ready, ms | 2333 | 2212 | 7710 | 7326 |
| First draw, cold, ms | 215 | 166 | 317 | 258 |
| First draw, warm, ms | 146 | 121 | 195 | 146 |
| Cold time beyond 50 ms per task, ms | 370 | 149 | 2639 | 1936 |
| Warm time beyond 50 ms per task, ms | 291 | 103 | 2093 | 1474 |
| Programs added on first draw | 24 | 13 | 17 | 4 |
| Programs after first draw | 40 | 43 | 32 | 33 |

Total launch time varied between runs. In a separate earlier comparison during heavy background activity, both phone simulations took more than 17 seconds to load. The time spent in long tasks and the cost of the first draw were more consistent indicators than total elapsed time.

The [renderer](https://threejs.org/docs/pages/WebGLRenderer.html) now prepares a sample of the door, signal, horizon and vehicle materials while the scene loads. [Parallel shader compilation](https://developer.mozilla.org/en-US/docs/Web/API/KHR_parallel_shader_compile) depends on browser support. The table counts changes in the program cache. Some prepared programs only become visible later. The increase in total programs and 1.9 kB more cold transfer buy less work in the first draw. That interval ends after submission, before display.

The desktop terrain uploads in four horizontal strips. All 13 texture levels matched the original after WebGL context loss and recovery in Chrome and WebKit on this Mac, comparing each browser against itself. The worker generates the four channels of surface grain, with a main-thread fallback. Terrain normals retain the original face order. Large furniture batches give the browser time for input between complete groups of triangles. Both profiles kept byte-identical geometry, including the near and far post indices, in matched startup captures.

### Seeing the campus through glass

The room camera projects narrow sections of glazing onto the screen. The outdoor visibility search can ignore geometry outside their combined rectangle. The renderer then draws with the original lens. A pane crossing the near plane or a broad wall just grazing the view keeps the full search. This preserves reflections and the outdoor light behind the edges of the frame.

Run `PANE_TRIALS=1 TIMING_ONLY=1 node scripts/realism.mjs panes` for the pixel check. The local build draws the previous and current views in the same animation frame at 24 directions per stop. It checks the RGB channels, verifies that the center pixel changes during each turn and reports total draw calls and triangles in that order. The 20 stops cover Caltech Hall, Red Door, Browne, Cahill and two upper-floor lounges. Below High the café uses a separate patio model.

On December 20, Chrome 159 on an M3 Max produced identical colors in 3,360 pairs. Desktop used a 640 × 390 viewport and phone emulation used 380 × 720. Each row averages all 480 frames, including views facing away from windows.

| Profile | Draws before | Draws after | Triangles before | Triangles after |
|---|---:|---:|---:|---:|
| High | 237 | 206 | 1,337,766 | 1,140,606 |
| Maximum | 383 | 327 | 2,008,458 | 1,696,820 |
| Maximum, rain at night | 384 | 329 | 1,940,076 | 1,628,439 |
| Balanced | 161 | 140 | 961,889 | 835,159 |
| Performance | 150 | 130 | 839,991 | 713,021 |
| Phone Auto and Low, each | 78 | 71 | 507,504 | 447,674 |

For motion use `ROOM_TRIALS=hall TIMING_ONLY=1 COLLECT_GC=1 node scripts/realism.mjs hall` or `ROOM_TRIALS=cafe`. On the full-size High run the 95th percentile GPU time for a daytime turn fell from 8.2 to 7.4 ms in the tower and from 8.8 to 4.8 ms at the café. In phone Auto emulation the tower measured 3.0 and 3.2 ms. These are single matched runs. Frame intervals stayed at 16.7–16.8 ms at the 95th percentile across day and night, with no frames over 33 ms. All 17 and 57 tracked resources respectively were released on eviction in both builds.

### Passing a pedestrian

Walkers keep their routes, conversations and contact checks when the camera turns away. Each camera now builds the visible poses in two batches per detail level. A pool can keep a walker in view through a reflection. The compact campus view through a window also checks for reflections when the graphics preset still shows them.

When a chase or flight camera cuts into a walker, the entire figure fades over the last few centimeters. One fixed pattern covers all the layers, including hair and backpacks. The clearance follows the hips, legs and leaning torso, even partway through a fall. The normal 58 cm walking clearance keeps the tallest standing student opaque.

Run `PANE_TRIALS=walkers VISUAL_ONLY=1 TIMING_ONLY=1 node scripts/realism.mjs walkers` in Chrome. The comparison freezes the pool animation, forces new reflections, then repeats each frame with all nearby poses submitted. It compares RGB values before the simulation advances. Indoor controls must save geometry in at least one room. These checks isolate visibility. A separate near-camera test checks that the walker clears the lens.

| December 20, 2026 | Outdoor pairs with fewer triangles, out of 288 | Indoor pairs with fewer triangles, out of 480 | RGB mismatches |
| --- | ---: | ---: | ---: |
| High, desktop | 264 | 408 | 0 |
| Low, phone | 256 | 208 | 0 |
| Maximum, desktop at night | 286 | 401 | 0 |
| Balanced, phone at night | 287 | 222 | 0 |
| Performance, phone | 256 | 208 | 0 |

The outdoor views are 632 × 378 or 320 × 566. The interior turns use 640 × 390 or 380 × 720. The phone sizes are emulated. In separate full-size paired motion checks on the M3 Max, Maximum submitted an average of 1,675,052 triangles during the 710-frame flight, down from 1,703,109. The 95th percentile frame interval during flight and turning was 16.7–16.8 ms across High, Low and Maximum on both versions. GPU time varied between runs.

### Dining room turns

Each seated guest and each server has a visibility box that extends below the floor to include their reflected image. Turning away can remove their body parts in one batch. The whole-room sort centers stay fixed until daylight changes the number of diners. The street, the counter probe and the offline lighting export still see every occupied seat.

Run `PANE_TRIALS=diners TIMING_ONLY=1 node scripts/realism.mjs diners`. The control draws everyone in exactly the same frame. On December 20, 2026 Chrome 159 returned identical RGB values in 1,680 pairs across Red Door and Browne, including 480 pairs at night. These are average submitted triangles per view before the subsequent furniture pass.

| Preset and viewport | All seats | Visible seats | Reduction |
| --- | ---: | ---: | ---: |
| Maximum, desktop | 2,033,159 | 1,935,992 | 4.8% |
| High, desktop | 1,350,839 | 1,253,672 | 7.2% |
| Balanced, desktop | 859,100 | 761,933 | 11.3% |
| Performance, phone | 408,993 | 349,878 | 14.5% |
| Low, phone | 408,488 | 349,374 | 14.5% |
| High, rainy night, desktop | 1,251,383 | 1,218,795 | 2.6% |
| Auto, night, phone | 359,417 | 339,013 | 5.7% |

Repeat motion with `ROOM_TRIALS=cafe` or `ROOM_TRIALS=browne`. With `MOBILE=1 QUALITY=low CPU_RATE=4` the daytime 95th percentile CPU time went from 1.9 to 1.8 ms in Red Door and stayed at 7.0 ms in Browne. Both kept 16.7–16.8 ms frame intervals at the 95th percentile. The M3 Max still handled the GPU work. This does not measure a phone's graphics performance.

## Public spaces and evidence

Reviewed December 20, 2026 against the [July 16 campus directory](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf) and [Facilities map](https://fpdc.caltech.edu/documents/36041/2026_AiM_Map.pdf). These establish names and relative locations. Linked photos and private tour frames are comparison material only. None are textures in the app. A review date describes when a page was read. It does not establish when a photo was taken.

### Hameetman Center and Red Door · #red-door and #inside-051

The [contractor's cafeteria views 1 and 6](https://www.pankow.com/projects/project-three-sng7y-kn4sc-x26nh-jlg7h) show a fixed glass panel on either side of the two north doors. The [Dining photo](https://dining.caltech.edu/where-to-eat-) and [walking guide, page 6](https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf#page=6) show the projecting red surround from the terrace. The photos have no confirmed capture dates. The December 20, 2026 check also used the east approach in the supplied video at 21:15. That angle shows the emblem and glass corner but hides the recessed leaves.

Using the coordinates in `scripts/roof_survey.py`, the median of the classified ground returns near the entrance was 230.59 m. In a 4.5 × 1.9 m box around the canopy, 15 USGS LA B23 samples between 2.6 and 3.4 m above that level clustered at 2.85–3.00 m. They support the approximate height. The 3.1 m outside width, 1.46 m projection, 0.945 m leaves, color and hardware positions are photo-based estimates. The street, indoor view and local patio reflection share one frame layout. Only the two middle panels lead out to the north terrace.

Run `SCENES=market VISUAL_ONLY=1 node scripts/realism.mjs market` for the entrance in daylight and at night. The island camera was fitted to the visible counter, suspended canopy, doors and glazing. The counter and long lounge views are approximate, with different foreground furniture and people in the simulator. The walk, queue and collection points still follow the more recent register correction.

The [project record](https://fpdc.caltech.edu/capital-projects/recent-past-projects/hameetman-center), [Pankow photos](https://www.pankow.com/projects/project-three-sng7y-kn4sc-x26nh-jlg7h), [current dining listing](https://dining.caltech.edu/where-to-eat-) and [2019 equipment article](https://www.fermag.com/articles/9373-inside-caltechs-ventless-red-door-marketplace/) describe the replacement for Winnett. The reported 262 square feet and three counters describe the service island. The larger public room includes retail shelving, circulation and seating. The private walk around 20:45–21:11 establishes the direction of the terrace view and the orange canopy rhythm. Its recording date is uncertain.

Follow the queue to the side register and pastry case. Order an espresso, watch the preparation and walk to the long counter to collect it. Register placement follows the supplied correction. Equipment spacing and the pickup animation are estimates. Daylight on the furniture uses the window spacing. The east glass samples a procedurally drawn reflection of the terrace with parallax, so looking across several panes does not require rendering the campus again. Thin rainscreen joints fade with distance. Umbrella transmission, tint and surface roughness are visual estimates.

The [June 2019 espresso station](https://www.fermag.com/ext/resources/201906-Features-Images/Kitchen-Design/Caltech-Red-Door-Marketplace-Espresso-Machines.jpg) shows three groups, elevated grating on cylindrical feet, black cups, two wands, pressure dials, a grinder and saucer stacks. I used the three-group dimensions on page 4 of [La Marzocco’s Linea manual](https://lamarzoccousa.com/wp-content/uploads/2012/08/Linea-Classic-Manual-6.0.pdf#page=4) as a size reference. The catalog dimensions are 93 × 56 × 45.5 cm. The exact variant and its current fittings are unconfirmed. Fitting the tray corners, legs, face and cup locations to that scale gives an estimated 17 cm from the worktop to the grate. The diagnostic view faces the red portal from the staff aisle with a 43° vertical field of view. Its position and the folding of the paper bag are estimates.

The barista picks up a pastry bag only for a combined order. Espresso flows into a separate cup, which slides clear of the spouts before the barista turns. The animation compresses service into the existing 5.2 seconds. It uses the ticket timestamp, so returning to the café midway restores the same stage. In `SCENES=counter`, compare `station` and `extraction` on desktop, then `handoff` and `pickup-detail` from the customer side on any viewport.

Through the glass, High and Maximum draw the campus itself. For the three lighter settings and the floor reflection, the courtyard uses the same table, chair, umbrella and passage geometry with a smaller set of trees and building fronts. The outer walls and planters follow the [2026 Facilities aerial](https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider) and the simulator's elevation samples. Distant windows, tree heights, pools of lamplight and reflections of the two indoor lighting rows are estimates. The portal faces now meet at the edge of the entry. No photo or video footage is included in the scene.

On the same M3 Max, direct visits from Caltech Hall took 304–306 ms at High in `1b0e4db` and 177–182 ms after changing how the floor shadows and shaders are prepared. Two matched Pixel 7 Low emulations took 168 ms each before and 122–140 ms after. The gym retains the default canvas backing because it was faster for that large court with few contacts. These measurements end at frame submission and include the room build. Walking in normally lets the browser prepare the room earlier.

Run the following separately, keeping the viewport, browser and quality the same in both versions. Set `ROOT` to the archived checkout for the earlier version. Use `SKIP_GPU_WARMUP=1` on the gate trial to isolate the cost of preparing shaders at entry.

```sh
VISUAL_ONLY=1 SCENES=cafe-patio node scripts/realism.mjs patio
VISUAL_ONLY=1 SCENES=counter node scripts/realism.mjs espresso
VISUAL_ONLY=1 TIMING_ONLY=1 FLOOR_TIMING=1 node scripts/realism.mjs floors
VISUAL_ONLY=1 TIMING_ONLY=1 CAFE_GATE=long node scripts/realism.mjs walk-in
VISUAL_ONLY=1 TIMING_ONLY=1 CAFE_GATE=jump node scripts/realism.mjs plaza-jump
TIMING_ONLY=1 ROOM_TRIALS=cafe COLLECT_GC=1 node scripts/realism.mjs returns
```

The jump check first settles at Caltech Hall, then moves to the plaza and starts recording in the same browser task. It separates the first frame after the jump from the remaining walk. The café builds its contents, furniture batches, courtyard and floor on separate idle callbacks. Visitors who enter partway through finish the same room. The renderer also prepares a small set of shaders for the parked cars, athletics and gym before the first view. They appeared together in a trace of the southward approach.

| Dec 20, Chrome 159 on M3 Max | First interval, ms | Longest later interval, ms | Door to frame submission, ms |
|---|---:|---:|---:|
| High at `7789834`, two runs | 66.7–83.3 | 83.4–100 | 33.4–34.7 |
| High with staged loading, two runs | 50–66.7 | 16.8 | 35.1–36.5 |
| Pixel 7 emulation on Low at `7789834` | 50.1 | 100 | 12.3 |
| Pixel 7 emulation on Low with staged loading | 33.4 | 16.8 | 19.7 |

The improvement was during the approach. The first jump still dropped frames and the door response varies with browser scheduling. A separate trial repeated each interior ten times. The longest re-entry took 19 ms at Red Door and 17 ms at Browne. Leaving the district disposed all 56 and 42 tracked geometry allocations respectively.

The furniture visible from the terrace also serves the indoor camera. It now uses the indoor counter reflection while compiling each program, then clears it before the next outdoor draw. A second comparison against `6a7440c` on the same jump reduced new programs at entry from two to zero. In one pair, the time at the door fell from 43.6 to 22.6 ms on Maximum and from 33.5 to 31.6 ms on High. The first interval after jumping remained about 67 ms, with a maximum of 16.8 ms during the following walk.

#### The café tables and winter window light

In [Pankow’s second, third and fifth cafeteria photos](https://www.pankow.com/projects/project-three-sng7y-kn4sc-x26nh-jlg7h), the communal slab has an uneven edge. Bent plywood chairs face it and the round white tables. View 6 shows high seats with handholds and metal runners. The model uses estimated seat heights of 46 and 76 cm. Collision follows the turned chairs. The seated figures reach their table edges and rest their feet on the floor or rail. Individual grain, numbers, people and exact positions are illustrative. The register and pastry case follow the more recent on-site description even where older photos show other equipment.

The shadows on the floor in view 1 give a median slope of about 0.83 in room coordinates across six segments, using the fitted camera. The simulated sun at 09:02 PST on February 10, 2026 has an azimuth of 129.6° and altitude of 24.7°. This fits the light direction. The photograph’s date is unknown. The browser projects shadows from the posts and furniture. Weather softens them. A single texture carries the floor joints and contact shadows. Only the fine stone grain repeats.

For a second lighting comparison, export a daylight view and render it in a separate Blender 4.5 process. These commands use the same camera, sun direction and generated furniture. The browser image, scene description and offline render stay in the local run directory.

```sh
VISUAL_ONLY=1 SCENES=market EXPORT_SCENE=winter node scripts/realism.mjs market-feb
blender --background --factory-startup -t 6 --python-exit-code 1 -P scripts/market_cycles.py -- .cache/realism/market-feb
```

Compare `winter.jpg` with `cycles.png`. For the table detail use `EXPORT_SCENE=number` and a fresh run name. The private comparison used 48 samples at 1200 × 800. Cycles uses approximate area lights, glass opacity and a local courtyard. Its store and ceiling are brighter and the shadows softer. The original photo shows fewer foreground chairs, a clearer aisle and different stock behind the register. Use the regular eye-height and phone views to check movement.

| Chrome 159 on M3 Max, first entry from Hall | At `f2facb4`, ms | With revised seating, text and grain, ms | Daytime triangles before | After |
|---|---:|---:|---:|---:|
| High | 165 | 148 | 1,361,371 | 1,340,579 |
| Maximum | 167 | 148 | 2,045,630 | 2,024,838 |
| Pixel 7 emulation, Low | 140 | 132 | 229,914 | 224,130 |
| Pixel 7 emulation, Auto | 129 | 115 | 229,914 | 224,130 |

Each row is one matched `ROOM_TRIALS=cafe` pair. Day and night turns stayed within 16.7–16.8 ms at the 95th percentile. The revised room released 63 of 63 tracked resources when evicted. The slowest repeated entry in these four runs took 23 ms. These figures describe this Mac and browser.

### Beckman Auditorium · #inside-091

The [stage section](https://auditoriums.caltech.edu/beckman-auditorium/beckman-stage-seating) gives a 16-inch rise, 43 × 17 ft opening, 24 ft center depth and 8 ft side depth. The [projection specifications](https://auditoriums.caltech.edu/beckman-auditorium/beckman-projection-rigging) give a 30 × 15 ft screen and 60 and 90 ft throws. The model follows the [numbered seating chart](https://auditoriums.caltech.edu/documents/30837/seating-chart-beckman-auditorium.pdf) and [house capacity](https://auditoriums.caltech.edu/beckman-auditorium). There are 836 seats on the floor and 300 above. Rows wrap around four aisles, with rear gaps and a console. The rake, pitch, arc radii and fabric colors are estimates. The balcony is visible only until its approach can be verified. The folded canopy uses 2,880 triangles in place of 10,368 overlapping triangles.

### Beckman Institute · #inside-074

The separate [Institute auditorium](https://beckmaninstitute.caltech.edu/public-space) has a 206-seat capacity, a tiled display and chalkboards. The [lecture hall photographs](https://filming.caltech.edu/photos/indoor-spaces-at-caltech/lecture-halls-and-auditoriums) guide the wood and seat finishes. Ten curved rows are an estimate.

### Sherman Fairchild Library · #sfl-west

Enter at either pair of power doors. Walk to the other pair to leave by the opposite side. **Exit** takes you back to the side you came in. Use **E** near the central stair, north stair or elevator, or choose the floor beside the map. Each transfer starts at the corresponding landing. The stair flights between floors are not continuous. A shared view remembers both the floor and the entrance.

The [library directory](https://library.caltech.edu/locations/sfl) was updated December 18, 2026. The [access guide](https://library.caltech.edu/about/accessibility/sfl) locates the ramps, book returns, stairs, elevator and printers. The diagrams establish relationships between rooms. Their symbols are not survey marks. These models are for simulator exploration.

- [Basement](https://library.caltech.edu/ld.php?content_id=67021247) · `#inside-043-b`. The lower floor extends east beneath the terrace. Three windows face the lawn. Workstations and chairs use the library’s finishes, with positions fitted to the plan. The [library photograph](https://libapps.s3.amazonaws.com/customers/64/images/study-space-SFL-basement.jpg) shows a low navy beanbag, padded chairs and wall lamps. The image file was modified October 26, 2022. Placement near the study tables is estimated.
- [First floor](https://library.caltech.edu/ld.php?content_id=67021168) · `#inside-043-1` from the east. The desk faces the cross passage. The returns are on the west, two printers are on the east and the puzzle table is in the northwest corner. Try sitting inside the open quiet booth on the north side.
- [Second floor](https://library.caltech.edu/ld.php?content_id=67021195) · `#inside-043-2`. A central aisle separates two banks of shelving. [Seth Hansen’s library photograph](https://physics.caltech.edu/academics) guides the pale metal uprights, book labels and workstation beyond an aisle. The metalwork and exact row spacing are estimates.
- [Third floor](https://library.caltech.edu/ld.php?content_id=67021214) · `#inside-043` still opens looking south over the seating. The [dedication notice](https://www.caltech.edu/about/news/state-art-library-be-dedicated-145), [Caltech filming collection](https://filming.caltech.edu/photos/indoor-spaces-at-caltech/libraries-and-reading-rooms) and [2009 reverse view](https://commons.wikimedia.org/wiki/File:Fairchild_Library_Reading_Room.jpg) show the arched cherry ceiling, louvres and north bench. The library’s [window desk](https://libapps.s3.amazonaws.com/customers/64/images/sfl-interior-up-24.jpg) and [stair landing](https://libapps.s3.amazonaws.com/customers/64/images/sfl-interior-up.jpg) have March 31, 2021 image dates. The desk with plants is fitted to a plausible bay. Chair spacing allows visitors to stand up.

The [study guide](https://library.caltech.edu/locations/study) shows the booths, workstations, group rooms and multimedia room. The booth image was last modified March 4, 2024. The other images carry October 26, 2022 dates. These are file dates. The north carrels, paired booths and mobile whiteboards have estimated positions. Room 328 uses the listed 20 seats and 90-inch display. Its desk arrangement, projection direction and nine places in 326 are estimates. The model leaves both rooms open for exploration. Actual reservations and access are separate.

The [May 2019 west elevation](https://commons.wikimedia.org/wiki/File:Sherman_Fairchild_Library_Caltech_2019.jpg) and a private walk-through around 9m25s–9m34s show the arch, split title, flanking lamps, steps, tile inset and the paved bike rack area. The recording date is unknown. The east terrace follows the library photography. No reference pixels are shipped.

The [Facilities 2026 aerial](https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider) and [USGS Los Angeles B23 returns](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json) locate the gable, skylight, end courts and canopy. The fitted roof has a 9.22 × 29.78 m plan with eaves about 13.76 m and ridge about 15.15 m above the simulator datum. The roof is registered to the footprint centreline. The 2.08 × 3.29 m light is offset to the south. Equipment sizes, stem position, level spacing, ramp grades, window reveals, furniture and materials remain estimates.

Only the active level is furnished. Walking up to a door stages construction. During transfers the renderer retains the previous floor’s shared shaders until the first new frame, then releases the previous model. To skip a campus draw for a window behind a shelf, all corners must be hidden by the same opaque object. Frames looking past an end or over a shelf retain the view.

```sh
VISUAL_ONLY=1 SCENES=library node scripts/realism.mjs library
VISUAL_ONLY=1 SCENES=fairchild node scripts/realism.mjs reading
VISUAL_ONLY=1 TIMING_ONLY=1 PANE_TRIALS=library node scripts/realism.mjs check-panes
VISUAL_ONLY=1 TIMING_ONLY=1 ROOM_TRIALS=stacks node scripts/realism.mjs repeat-stacks
VISUAL_ONLY=1 TIMING_ONLY=1 FAIRCHILD_VISITS=1 node scripts/realism.mjs lobby-visits
```

Use `basement`, `service`, `stacks` or `fairchild` for the timed room runs. `FAIRCHILD_VISITS` takes nine trips from the service desk to a different floor, exits to the west and rebuilds the lobby. It records time from button click through the first submitted draw, program count and live geometry and texture counts. The pane check compares pixels with the full scene and records the calls and triangles in both passes.

### Cahill, Browne and Braun

- [Hathaway Dinwiddie](https://www.hathawaydinwiddie.com/project/caltech-cahill-center-for-astronomy-and-astrophysics/) (2018 upload) and [Plus Sum](https://www.plus-sum.com/antecedent-caltech) (undated) show daylight through the grating at the Cahill stair. The return uses a repeated grille. The 13 rises to the first landing, 167 mm rise and 293 mm tread remain estimates.
- The [2021 Browne serving line](https://cdn7.localdatacdn.com/ca/pasadena/3396278/original/DjHJivoeNg.jpg) and [2024 trays](https://cdn10.localdatacdn.com/ca/pasadena/3396278/original/0u373mpMDa.jpg) guide the dispenser finish, taps and hot line. Furniture clearances and nozzle spacing are estimated. Red Door ordering is independent of this room.
- [Braun Gymnasium](https://gocaltech.com/facilities/braun-gymnasium/1) and [December 2, 2026 game coverage](https://gocaltech.com/news/2026/12/2/womens-basketball-phaychanpheng-scores-19-against-chapman.aspx) show backboards and supports. Bracing and net knots are estimates. In practice the two upper clocks show the number of shots remaining, a game convention. They stay dark outside practice. Set `GYM_WALK=1` when capturing `braun` to include the interactive check.

#### Lunch at Browne · #inside-052

The [Caltech walking tour, page 8](https://chats.caltech.edu/documents/24581/Caltech_Walking_Tour_2023.pdf#page=8) shows the north return, paired pictures, wall light, screens, dark chevron carpet and curved plywood backs. The PDF dates to January 2023. The photograph may be older. The [July 2026 campus map](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf) places Browne at D4, building 52. Two [dining photographs](https://www.restaurantji.com/ca/pasadena/chandler-cafe-/photos/) show [yellow dishes on a dark top](https://cdn9.localdatacdn.com/ca/pasadena/3396278/original/v4t62jm1UP.jpg) and [a different table finish](https://cdn9.localdatacdn.com/ca/pasadena/3396278/original/ycufhH9pgr.jpg). Their dates are unknown. Checked December 20, 2026.

Seven background features constrain the camera. The median discrepancy was about eight pixels on the 878 × 593 image with the lens against the glazing. The playable comparison moves the lens into the aisle and keeps the tilt of the photograph. Use `SCENES=browne VISUAL_ONLY=1 node scripts/realism.mjs lunch`. Compare `browne-lunch` for the room, `browne-frames` for the wall and `browne-place` for the window highlights. Frame spacing, sconce height, colors, dishes, crowd and table spacing are estimates. The artwork is abstract. No photograph ships in the scene.

The floor draws a reflection only when the tile beside the servery can be visible. The seat glides and soft contact shadows stay baked into the carpet. `PANE_TRIALS=carpet TIMING_ONLY=1 node scripts/realism.mjs carpet` turns through 48 directions at each of 13 positions and checks the clipped image before drawing the full mirror. All 3,120 comparisons matched across High, phone-sized High, Maximum at night, Balanced in rain and phone-sized Low. The average triangle reduction was 2.5% on desktop High and 4.8% on the narrow High view. Low already skips the mirror.

Use `BROWNE_GATE=jump TIMING_ONLY=1 VISUAL_ONLY=1 node scripts/realism.mjs browne-door` for a 14 m walk from the terrace approach. Preparing geometry, textures and the reflective shader in stages cut time from interaction to the first submitted indoor frame. These are single paired runs against `98dea7f` in Chrome 159 on the M3 Max. The phone uses viewport emulation. A direct indoor link has no approach time.

| View | Before | With preparation | New programs at entry | Approach p95 |
| --- | ---: | ---: | ---: | ---: |
| High | 76.1 ms | 29.1 ms | 12 → 0 | 16.8 ms |
| Low, phone | 73.6 ms | 23.6 ms | 11 → 0 | 16.8 ms |
| Maximum | 74.6 ms | 33.1 ms | 12 → 0 | 16.8 ms |

### The San Gabriel Valley from Caltech Hall and in flight

Checked December 20, 2026 against the [north study view](https://library.caltech.edu/locations/caltech-hall), [study spaces](https://library.caltech.edu/locations/study) and [student handbook](https://orientation.caltech.edu/documents/34671/2026_New_Student_Handbook.pdf#page=21). The old haze ended at a hard rectangular seam. The existing elevation mesh now carries a continuous transition between developed blocks and slopes. The [USGS 2025 surface fractions](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-land-cover-annual-nlcd-collection-1-fractional-impervious) measure the area occupied by impervious surfaces including roads. They do not identify individual buildings. The skyline, tree mix and night lights are illustrative. Distant residential lots still repeat in the band just outside the playable area.

`uv run scripts/valley.py` reads the public-domain [collection 1.2](https://doi.org/10.5066/P14D8CJB) using MRLC WCS and caches the raw GeoTIFF under `.cache`. The shipped field contains two four-bit fractions per byte in 256 × 256 north-first cells across about 15.36 km. The 32 KiB file is bundled locally and feeds one mipmapped texture. A single additional static draw provides foreground silhouettes in front of the terrain. No photo pixels, address data or new online dependencies are used. The playable surface and collision remain unchanged.

### Caltech Hall and the west terrace

Compared on December 20, 2026. The [October 2022 west elevation by Antony-22](https://commons.wikimedia.org/wiki/File:Caltech_Hall_2022a.jpg) shows the concave stone pier, four sconces, individually spaced letters and four clipped shrubs. [Thomas Guignard’s views](https://thomasguignard.photo/2024/07/20/caltech-hall-millikan-library/) date from February 2019 and were published in July 2024. They show both ends. The images are for comparison only.

USGS LA B23 points put the terrace near 234.06 m, main roof near 273.3 m, mechanical room near 276.7–277.1 m and the raised fins near 278.3 m. These are clusters of returns. Panel seams, the intervening storey heights and the ninth-floor sill are estimates. The low pool rotunda has its own flight clearance. The 2020 [TechHub concept](https://library.caltech.edu/techhub) and [Library entrance notes](https://library.caltech.edu/about/accessibility/caltech-hall) support opposed doors at the west end. The southwest approach follows the map, the north offset is mirrored. A [2021 pumpkin drop photo](https://www.caltech.edu/about/news/at-caltech-every-halloween-falls-on-a-splatterday) shows dark frames, a reader and an orange box. The Library places a book return there. The identification of this particular box and its dimensions are estimates.

## Simulator directions

Use Map → Walk, Fly or Bike. Flight uses a compass bearing and horizontal distance to the entrance. Landing reuses your destination and line preference. On the outdoor network, cyan arrows and the map share the same validated path. Routes use the current in-game position, or the landing after leaving a room. Riding costs favor paths with room to turn. A dismount can connect the last few metres. Time estimates assume ordinary game speeds and exclude stops. The game never requests device location. The private study terrace remains a Jump destination.

A chosen destination survives a cart ride. Getting into a cart turns the walk into a drive along the mapped walks and roads, checked against the cart's size and never using stairs; parking plans a walk for the rest. A destination picked at the wheel is planned the same way. A route ends by itself a few steps from the door or viewpoint, when the cart pulls up beside it, or overhead in flight. On a bike it stays at a door until you get off. Photo view hides the line and brings it back. A reload in the same tab, such as the one for an update, keeps the destination; it is stored in that tab only, as a listed place's key. In a shared room, a passenger gets a card naming where the driver is heading. Only the key of a listed place is shared, and only while the seat is taken. Starting a game ends the trip.

The [Caltech campus maps](https://www.caltech.edu/about/visit/campus-maps) and the [Facilities door layer](https://arcgis.facilities.caltech.edu/Server/rest/services/Caltech_Accessibility_Map/FeatureServer/0) checked December 20, 2026 were used as references. The map service item was updated August 6, 2026. Compared 158 door points with footprint edges. Chose nearby walkable landings on the simulated scene, preferring modeled thresholds where a covered arcade or a recessed door differs from the outline. The two buildings numbered 127 and the Baxter and Ramo entrances stay distinct. The video at 6:55 shows the Baxter return and at 11:29 shows the Bridge arcade. Coverage in this revision is 111 potential landings across 70 destinations. Unverified places use an approach or viewpoint. None of these imply public access on campus. The original point layer and reference imagery stay outside the application.

The optional graph uses one metre cells with quarter-metre clearance samples, bidirectional edges and separate walking and riding masks. Travel costs use mapped paths. A lazy worker runs the search. The main thread tests shortcuts in short time slices against the simulator, including both tires and the initial turn. Failed turns or substantial deviations trigger a new search. This is a static network. People and carts may temporarily occupy a path. It does not route between storeys. The indoor line uses a separate walkable grid derived from each room's controller. Destinations include Red Door, Browne, Braun Gym, Cahill, Sherman Fairchild, Caltech Hall, Beckman Auditorium and the Beckman Institute lecture room.

On the M3 Max in Chrome 159, walking and riding trials from the central walk and from Braun Gym each reached 168 of 169 destinations. The only exclusion was the private terrace. Central walk path computation took 20 ms median and 51 ms p95 on foot, 32 and 73 ms by bike. From Braun the corresponding pairs were 34 and 77 ms, 57 and 112 ms. These are elapsed search times including yields, not individual frames. Four position jumps replaced the active line and disposed its texture, geometry and material. A separate controller replay walked up to Red Door, entered, ordered espresso with a croissant, crossed to pickup, collected and exited. The replay directly sets camera yaw and forward input. Only the indoor trials and that sample trip traversed their complete paths with the room or player controller.

After changing collision or grade geometry, regenerate and review the network before replacing `src/wayfinding/links.bin`. Use a distinct output name for each comparison. Run the route checks against the reviewed graph.

```sh
BAKE_WAYS=1 TIMING_ONLY=1 VISUAL_ONLY=1 node scripts/realism.mjs check-links
cmp .cache/realism/check-links/links.bin src/wayfinding/links.bin
export ROUTE_TRIALS=1 STOPS=all TIMING_ONLY=1 VISUAL_ONLY=1
DETOURS=1 ROOM_PATHS=1 node scripts/realism.mjs check-trips
FROM=-172,404.5 ROUTE_WALK=1 node scripts/realism.mjs check-ride
unset ROUTE_TRIALS STOPS TIMING_ONLY VISUAL_ONLY
```

Narration is opt-in per note using an English [local speech voice](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService). Closing the note, dismissing the card, hiding the tab or leaving the stop cancels it. The browser test uses a simulated voice list and checks that a remote default is never selected.

### Camera checks

Run these from the project root in a fresh shell. Use the same scene name and a distinct output directory with `ROOT=.cache/realism/reference` to capture a baseline. Each output contains the camera positions. The arrival view follows the room's spawn when that changes.

```sh
for scene in terrace cafe counter public-rooms cahill browne braun hall horizon landings directions
do
  VISUAL_ONLY=1 SCENES="$scene" node scripts/realism.mjs "review-$scene"
done
```

### Ground cameras

Follow is the default. Select **First person** under **Settings → Ground view**, or use V outdoors. A fixed eye follows the walking surface, bench cushion, bicycle axles or occupied cart seat. Looking to the side on a bicycle keeps the same steering direction. Walking and cycling report links can include the ground camera, and cycling links preserve the look angle independently. Opening a link temporarily overrides the camera until the next mode change. The link cannot change a saved browser preference.

Outdoor reports preserve the standing point as well as the bench or patio chair. The simulator checks what is actually within reach before seating the visitor. A saved driver view reopens in a solo cart that is still parked at the same spot and angle. If the vehicle has moved or the visitor is in a shared room, the view opens on foot. Links cannot move carts or claim shared seats.

The first-person model uses the same geometry as the follow camera. It shows the rider's arms and controls while keeping the head and scarf visible to the shadow camera. In a local room, each player controls their own view. The handlebar fittings are illustrative. The camera and grip positions are animation anchors.

Use `VISUAL_ONLY=1 SCENES=ground node scripts/realism.mjs ground-views` for paired terrace, bench, bridge, shoulder, stairs, driving and night views. Add `MOBILE=1 QUALITY=auto` for a phone viewport. The check verifies the player remains in the same spot and records 120 active frames across the bridge for each camera in `ground.json`. On the north Beckman stairs it also projects the handlebar into the viewport for 62 frames in each direction. The grip follows a filtered slope. Each tyre still uses its own contact with the stair for travel and drops.

### Driving a Facilities cart

Open `#carts`, walk up to a parked vehicle and use **Drive cart** or E. Drag to look around. The camera moves to the occupied seat when an obstruction leaves too little room behind the vehicle. The steering and rolling wheels follow actual travel. The four wheel contacts set the pitch and bank on a slope. Park to resume exploring on foot.

Bikes and carts ease toward 11 simulated metres per second, or 22 with sprint. A full coast from cruising speed covers 1.76 m on the bike and 2.2 m in the cart. Space applies a stronger brake. Pull back or press S to slow down and hold through the brief pause to back up at 5.5 m/s. These are game controls. The real vehicles have different capabilities. The local driver sees the brake lights. With the music on, the local driver or passenger hears a quiet hum while the cart moves. It plays through the soundtrack’s output, so there is no cart sound without music.

Use `MOBILE=1 QUALITY=auto VEHICLE_TRIALS=1 RIDES=1 VISUAL_ONLY=1 TIMING_ONLY=1 node scripts/realism.mjs vehicle-check` to repeat the fixed-input rides and touch cancellation in mobile emulation. After 0.5 s of forward input from rest, bike and cart both covered 5.50 m including the coast. Braking instead stopped them at 4.55 m and 4.25 m respectively. The separate timing comparison starts at cruise to measure the same bridge segment across builds.

The `boarding` entry in `vehicle-controls.json` measures the first 700 ms from the Drive cart click. Opening the default speaker used to stall that click. Browsers supporting [asynchronous Web Audio output selection](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/setSinkId) can open the speaker while the first frames draw. Playback waits for the default output. The app never requests device names or microphone access. Other browsers use their normal audio constructor. In one paired Chrome 159 run on the M3 Max, the longest gap went from 176 to 42 ms on desktop High and from 175 to 45 ms in Pixel 7 emulation on Auto. These measure frame delivery. They do not measure speaker latency or physical phones.

- A private campus walk shows the sloping windshield and inset lamps at 11:31, the side rails and Facilities lettering at 17:50–17:52, and a ladder rack at 20:10–20:11. The recording date is unknown. The roof, front wheel and tail positions in the side view informed the length of the cargo bed. The [Facilities orientation slides](https://facilities.caltech.edu/documents/16357/Final_New_Employee_Indoc_August_19_2020.pdf#page=41) from August 2020 show a second cab with a pale roof, a single central headlamp and thin posts. The [Buildings and Grounds page](https://facilitiesoperations.caltech.edu/facilities-operations-homepage---draft/guide-services-tester/buildings--grounds) reuses that photo. Artwork, photos and video frames stay outside the build.
- The 3.58 by 1.46 m clearance, 1.64 m wheelbase, 0.88 m seat, canopy height of 2.06 m and ladder height of 2.14 m are estimates fitted to the simulator. The [2026 Facilities aerials](https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider) and mapped planting beds informed parking at Chen, Moore, Arms and the Beckman Laboratories of Behavioral Biology. The 11 spawns and the mix of carts are gameplay choices. Check date was December 20, 2026.
- At a distance the chassis shares its vertex buffers with a single draw containing simple wheels. Maximum keeps full detail. When a vehicle leaves the static outdoor shadow map, the cart and the local rider share a small moving sun map. The underbody contact patches remain on Low. Lights on the local vehicle use a short fan of visibility samples, so narrow posts and shapes between samples can cast approximate shadows. Occupied peer vehicles show their running lights. Only the local vehicle casts a beam.
- Repeat with `SCENES=carts VISUAL_ONLY=1 node scripts/realism.mjs cart-views`. The check tries every bay against the built campus in 12.5 cm steps up to five metres, checks dismounts, captures the driver's view behind another cart, drives at night, parks and looks back at the original shadow. The unit tests also check paving, through paths, seat height, turning wheels and camera clearance.

### Parked cars and the first trip across campus

The [July 2026 campus map](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf) identifies the parking areas. Car models, colors and occupancy are illustrative. The placement and collision rectangles are unchanged. The enamel, seals, glass and tires of each body style share an instance transform. A single generated 512 × 256 texture supplies the wheel spokes, lenses, grilles and door seams. The plate has no identifying marks. Closed panels let the shadow renderer use the far side of each car, avoiding stripes on the sunward faces.

Reproduce the views and the two short drives with separate output names. The first command includes photos at the Steele lot, close views of the lamps, doors and tires, a look down the aisle, and a night view. The second clicks the cart control, then flies down an aisle and turns past the parked cars. The last jumps from the Hall pool to a walk toward Red Door and enters the café.

```sh
VISUAL_ONLY=1 SCENES=parking node scripts/realism.mjs parking-views
VISUAL_ONLY=1 TIMING_ONLY=1 PARKING_PASS=1 node scripts/realism.mjs cart-start
VISUAL_ONLY=1 TIMING_ONLY=1 CAFE_GATE=jump node scripts/realism.mjs cafe-jump
```

These medians come from three alternating pairs per preset in Chrome 159 on an M3 Max on December 20, 2026. Low uses Pixel 7 emulation. Desktop uses 1200 × 740. The click time starts during event capture and ends when the first outdoor frame has been submitted. GPU completion, display and audio latency are outside that measurement. The jump column measures the first two animation timestamps on the approach. Indoor entry includes any wait for the next frame.

| Preset | Cart click, ms | New cart programs | Draws during turn | Map jump, ms | Indoor entry, ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| High | 69.0 → 59.5 | 4 → 0 | 288 → 274 | 50.0 → 16.7 | 23.2 → 32.8 |
| Low, phone | 55.5 → 53.9 | 2 → 0 | 135 → 129 | 33.4 → 16.7 | 18.7 → 19.9 |
| Maximum | 69.9 → 61.7 | 4 → 0 | 330 → 315 | 66.6 → 33.3 | 32.7 → 23.6 |

The 272 parked cars used 106 batches and 343,576 triangles before this change. They use 53 batches and 149,738 triangles now. Instance matrices went from 34,816 to 17,408 bytes. The new material adds a three-byte attribute per mesh vertex and one shared texture. P95 during the flight and turn remained 16.7–16.8 ms. GPU time was variable, especially on Maximum.

A small offscreen shadow pass during loading exercises the rider and vehicle programs. The place card and exit button share the interface's arrow icon. This avoids the first fallback-font lookup when the walker approaches a building. A Chrome trace under phone emulation showed 17 ms of text shaping on the old card.

High showed a slower indoor entry in the first three pairs. Four more alternating High pairs separated the work. Median time in the first indoor frame rose from 18.3 to 19.4 ms. The wait between the command handler and that frame ranged from 0 to 16.4 ms. The median including both the command and the wait went from 22.3 to 23.9 ms. The improvement at the map jump does not imply a faster room transition.

## Cloudflare practice

The practice client runs at [127.0.0.1:4202](http://127.0.0.1:4202/). Use Node 24 and run `npm run rooms:cloud` in the configured checkout. The **Play together** panel explains that worlds are saved online. The connected panel is titled **Private room**. Create a private room, copy its invitation and open it in another browser on the same machine. Choose **Join room**. A second trusted computer needs its own configured loopback preview at the same address. Never send the gateway key with an invitation. The invitation contains guest access. Owner access lives in the creator's browser profile on that exact origin.

The local gateway serves the practice build and forwards only same-origin loopback room upgrades over TLS. It has no database. The deployed `caltech-world-rooms-practice` Worker checks the gateway credential before routing each room to its own SQLite-backed `CampusRoom`. The same room implementation runs locally on port 4201 with completely separate storage. Neither preview reads the other's saved worlds. No remote fallback exists for the local emulator and no local fallback exists for practice. The default static build and GitHub Pages stay solo. Cloudflare has its own optional hosted build. No website build contains gateway credentials.

### Practice operations

- `rooms/practice/.env` is an ignored, owner-readable file. Keep it outside the static build. It contains `PRACTICE_GATE` (a dedicated random 32-byte value encoded as hex) and `PRACTICE_HOST` (the bare hostname `caltech-world-rooms-practice.<account-subdomain>.workers.dev`). Use the existing private configuration when starting another authorized gateway. A new random key requires a coordinated Worker redeploy. Never use a Cloudflare account token as the gateway key.
- For a backend release, verify the intended account with `npx wrangler@4.176.0 whoami`. Run `npm run deploy:practice -- --dry-run` before `npm run deploy:practice`. Wrangler uploads all values from this file as secrets, so put only the two practice values in it. The remote configuration has no static assets, DNS routes or Pages changes. Redeploy backend changes separately from restarting the preview. A normal Git push does neither.
- With the preview already running, `npm run test:practice` exercises the deployed Worker with synthetic participants. It checks the Worker identity, location code and protocol before creating any worlds. It then checks eight visitors, delayed updates, reconnects, collision recovery, buddies, map jumps, shared objects, café orders, moderation and reopening an empty world. These tests use real Cloudflare resources and delete their fresh test worlds on success. Avoid traces containing invitations or room credentials.
- Leave the room when done. The active simulation ticks while occupied and pauses when empty. Cloudflare usage counts against the account's [Durable Objects allowances](https://developers.cloudflare.com/durable-objects/platform/pricing/). Use **Delete world** as owner to remove saved world state. **Forget** only removes that browser's owner credentials. Clearing browser storage also loses owner access.
- To return to entirely local play, stop the practice gateway and use `npm run rooms`. This does not remove the remote Worker or saved rooms.

## Local multiplayer

Run `npm run rooms` under Node 24. The first run may fetch the pinned Wrangler CLI. It builds a separate site under `.cache/rooms` and runs the Worker, room objects and assets on [127.0.0.1:4201](http://127.0.0.1:4201/) with local storage. The standard build keeps solo play and offline installation. It omits the multiplayer client and has no room endpoint.

- Open **Play together** beside Settings. Create a room and copy its link into another browser profile or tab on the same machine. Press **Join room** there. Try [the parked carts](http://127.0.0.1:4201/#carts) and [Red Door](http://127.0.0.1:4201/#inside-051) by changing the fragment in each connected tab. An invitation grants guest access, even in another tab of the owner’s browser.
- **Find your group** with the scarf colours on the top compass and minimap. Circles show ground players and diamonds show flyers. An arrow on the minimap rim gives a direction once someone moves outside the map. Press **M** for their campus position. A shared pin counts nearby players. Select a group on the full map to pick one visitor. On a supporting Worker the host can also choose **People → Pin meeting here** outdoors. The room takes the host’s last accepted position. **Clear meeting pin** removes it for everyone. Indoor visitors appear at their building, with the floor shown at Fairchild. Indoor plans show people on your floor.
- A distant name follows the player's position in the scene. When they leave the frame, the arrow shows which way to turn or tilt. Distances are straight-line simulator metres. The markers reuse room movement updates and never request device location.
- **Play together → People** lets you pick a scarf and enter a display name. Choose **Save name** to share it with this room, or **Reset** to restore the assigned name. Names are optional, unique within the room, and limited to 14 characters. Leave and rejoin to start with a default name. A brief reconnect keeps your name.
- **People** also controls invitations, muting, removal and locking. Removing someone also closes admission. The driver chooses **Drive cart** and the second player chooses **Ride along**. A passenger can step off independently. Parking or losing the driver ends both rides.
- **Teleport to a teammate** by opening the full map and choosing their name or coloured pin. Pick the individual if the pin groups several people. The room checks the latest location before placing you on foot nearby, including on the same indoor floor or on open ground beneath a flyer. Stand up or leave your cart first.
- **Walking buddies** use the same student IDs as solo play. Two different topics unlock **Make friends**. Friendship stays on your device, as do the friend pins on the minimap and campus map and each friend’s own greeting. The room is never told who your friends are. Choosing **Walk with me** requests one companion from the room. Guests see the same timed walking segments. Companions wait outside, resume after a fall and return to their original path after dismissal or expiry of the reconnect window.
- **Nearby** reaches other players within 18 simulated metres in the same space. Preset replies and reactions go directly. The host sees a guest’s typed message before sharing it. Drafts expire after 30 seconds or on host departure. The log shows at most 12 messages for one minute.
- In **Games** the host starts the Ditch Day switches or a four-stop relay. Anyone can work a switch. Follow the optional relay route outdoors and check in on foot or by bike within seven simulated metres. Flight and instant map jumps still work. After using them or riding in a cart, approach again from outside the seven-metre circle.
- The room host can lead a **walking tour** from the **Tour** tab: the 21-stop Caltech walk or up to twenty chosen stops. Others get a card to join. The room counts who is at the current stop, on foot, by bike or in a cart, or inside that building; flyers do not count. Members get a line to each stop unless they are already following a route of their own, and can **Catch up** to the guide. The guide can go back, pause, hand over or end it.
- **Phone** holds private texts. Both people must accept first. Texts are not saved by the room, only shown on the two devices until they leave. Either can block the other without them being told, muted visitors cannot send, and the host can turn phones off for everyone. Texts do not pass through host review.
- **Races** sit under the **Games** tab: a dash down the south straight of the track on foot, a lap of the track by bike, a cart run from the Industrial Area to Moore, and a Quantum Hoops shoot-out where everyone who joins shoots five at the gym station in turn and the most baskets wins. Anyone can open one, others join from a card, and its starter or the host calls the start. The room checks who is on the line, counts gates in order and times each finisher. A map jump, flying, going indoors, changing how you travel in a foot race, quitting or losing the link ends your race; being knocked off a bike does not. Your own route comes back afterwards. If something else takes the race’s line down, its card offers **Show route**. In a shoot-out the station waits three minutes for the first to arrive and 90 seconds between turns; whoever has not come by then is marked as not having shot.
- **Happening now**, at the top of **People**, lists a match, tour, race, shared game or station turn in progress, with a way to open or join it.
- At a window with a live campus view, watch another visitor walk or drive past. Their name and chat stay outside. Outdoor movement refreshes the window up to ten times a second when the viewer is still. The lightweight Red Door patio on lower settings has no live campus pass.
- Test with `npx playwright test -c rooms/playwright.config.js`. Set `USE_LOCAL_ROOMS=1` to reuse the local Worker after `npm run build:rooms`. The room protocol and browser walkthroughs run separately from the static site’s CI.

### Returning to a world

Choose **Play together → Reopen world** in the browser profile that created it. The original invitation continues working for guests unless the room is locked or full. The owner can reclaim hosting and **Delete world** permanently disconnects everyone. **Forget** only removes this browser’s copy of owner access. Clearing browser storage or using a private window can lose that access. There is no account recovery.

The local Worker keeps worlds in `.cache/rooms/state`. With everyone away, the simulation pauses. A live Pasadena clock catches up to the current date when someone returns. A dropped seat is promised for 45 seconds and kept for up to 30 minutes, so a locked phone or a sleeping laptop returns to the same seat. After 45 seconds an absent host's controls pass to someone present, and a full room gives the longest-absent seat to a new visitor. Seats and vehicles are released on disconnect. A voluntary departure also ends personal orders and transfers host controls. A returning owner reclaims hosting when a slot is available. An eighth visitor is never evicted to admit an owner. A room with eight present or recently dropped visitors must first lose one. Leaving restores solo sky and environmental settings.

### What the room shares

- Try tipping the Fleming cannon in one tab and lifting it in another. A student can come help. The server computes walking schedules, pauses, impacts and recoveries, including for visitors arriving midway through a fall.
- A seat has one occupant. Red Door has one order queue, barista and pickup counter. Select items at either side register and collect them around the corner. Only the ordering visitor can collect a ready ticket. The two espresso shortcuts still send `order`. A room advertising `menu: 1` on join also accepts `orderMenu` with one to eight item codes from `src/shared/contracts/marketMenu.js`. Preserve the order of existing choices when extending an option. Each digit is a choice index. The Worker validates codes, counter position and ownership. Older clients show only the generic espresso or pastry description. With an older Worker the new client offers quick orders only. Nearby opens the same moderated conversation while standing or seated. Fairchild’s lift and the Ramo projector are shared too.
- The host sets the sky clock, weather, wind and the historical year in the Throop viewer. The year changes that reconstruction only. Visitors keep their own camera, sound, telescope, graphics, directions, tour booklet and clue progress. A solved clue shares a discovery with the room.
- The scoreboard, Ditch Day switches, optics bench, Fleming cart challenge, rocket launches, basketball practice, track sprint, tower lights, pumpkin drop and quake replays share the room timeline. Independent activities can run together.

### Hide-and-seek

Practise alone from **Games → Hide-and-seek**, seeking computer beavers or hiding from one. In a private room, start a round from the panel's **Games** tab; everyone else gets an invitation and is moved to the area when hiding starts. Hiders have 30 seconds, then the seeker has three minutes to find them and tag within 5 m. C crouches. During a round everyone walks, in first person, inside the area.

The room never sends a seeker the position of a hider they could not see (`rooms/hideView.js`), judged from `rooms/hideSight.json`. Extra planting that makes hiding places is listed in `src/gameplay/hideCover.json`. After changing campus solids or cover, rebuild the walking and visibility data before deriving hiding spots. The spot generator checks both saved surveys.

```sh
node scripts/bake-room-motion.mjs
node scripts/bake-hide-sight.mjs
node scripts/hide-spots.mjs
node scripts/hide-cover.mjs --check
```

If a trip endpoint moved, also run `UPDATE_TOUR_STOPS=1 npx vitest run tests/tourStops.test.js` and inspect the changed positions. Verify the room tests before updating the room server, then the page.

### Runtime boundary

A [Durable Object](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) per room uses [SQLite-backed storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) for world state, vehicles, membership and admission secrets. Socket attachments carry current poses, limits and pending review requests. Chat text stays out of persistent world snapshots. The invitation fragment is removed before joining. Local logs may include random room identifiers. Keep invitation links private.

The server runs a 50 ms simulation step while occupied. Clients predict movement, submit numbered poses and accept corrections. The Worker checks travel budgets, surfaces, obstacles, interaction ranges and occupancy. It resolves impacts and activity outcomes. Clients interpolate nearby players and reconstruct animation from timestamps, with slower updates beyond 110 m. Membership changes and resyncs send full snapshots. Other world changes send revised sections. Checkpoints also run every five seconds while occupied to limit lost time on a hard restart.

This eight-person prototype accepts map jumps and uses simplified collision data. It cannot guarantee cheat prevention or identical pixel-level animation. Background tabs may throttle. When walkable geometry changes, regenerate the survey with `node scripts/bake-room-motion.mjs` and refresh seat positions with `UPDATE_SHARED_SEATS=1 npx vitest run tests/seatManifest.test.js`. The static build omits both manifests.

A flight can round a corner between network updates. The client sends at most eight intermediate positions with a bent flight sample. Straight flight keeps the usual payload. The room verifies each segment and counts the total distance and climb against the existing speed budget. If two updates arrive together, the room preserves the shared turn. Peers receive only the accepted pose.

At narrow exterior entrances, the survey samples a 12.5 cm grid. A position chosen by the room must clear all four corners. Bike arrivals also check the wheel positions. The flight survey retains individual wall and ceiling heights at Fleming’s west passage and the stepped edges of Bechtel, where metre cells alone miss the wall. Rebuild the route graph along with the outdoor survey so that buddies and visitors share the new detours.

Indoor movement and arrival use different checks on the same quarter-metre grid. A person can walk along the open edge of a cell beside a chair. When two people arrive at the same spot, the server moves the second person to a clear cell connected to the entrance. It avoids automatic exit triggers and closed partitions. If the usual rings miss a narrow aisle, the server checks nearby cell centers within four metres. Teammate jumps also require clear space. These checks leave exact movement and detailed geometry in the browser.

A seat beside a partition can restrict which side offers the prompt. The shared seat list stores the optional approach rectangle after the two seat coordinates, all in millimetres. Refresh that list with `UPDATE_SHARED_SEATS=1 npx vitest run tests/seatManifest.test.js` whenever a seat or its approach moves. Check both sides of the partition and confirm that a second player can sit after the first stands.

After an indoor layout change, `node scripts/bake-room-motion.mjs --interiors` updates both indoor masks without replacing outdoor measurements. Check the new arrivals, seat positions and room keys with `npx vitest run tests/{diningArrivals,roomMasks,roomMotion,seatManifest,teleport}.test.js`. The room server and client should use the same survey revision.

### Optional interiors in shared rooms

The Worker advertises its available spaces when you join. A v2 server with `buildingSpaces` can offer the original Bechtel and Hameetman rooms. Later spaces require an additional match. For example, the CAST lobby can be unavailable while the Von Kármán lecture hall still works.

| Feature | Destinations |
| --- | --- |
| `librarySpaces` | Both Dabney Library levels and Avery Library |
| `techHub` | Caltech Hall first floor |
| `castGallery` | CAST Aerodrome lobby |
| `lloydDining` | Lloyd dining hall |
| `eastBridge` | Feynman Lecture Hall, East Bridge 201. On older hosts, the portal stays exterior-only. |
| `extendedVisits` | Fleming beyond the dining arches, using the existing room key |

The client includes mutually supported flags when asking to catch up to another player. The server refuses an unsupported Catch up request. Keep the capability list in `src/together/protocol.js` aligned with the baked arrivals and check `tests/visitSurvey.test.js`, `tests/teleport.test.js` and `rooms/teleport.spec.js`. The current Worker has 72 indoor keys, counting the [69 indexed visits](campus-coverage.md) and three additional Fairchild levels.

### Hosted rooms on Pages

GitHub Pages stays solo. Only the exact HTTPS origins `caltech.world`, `www.caltech.world` and `caltech-world.pages.dev` can show **Play together** on a hosted build. The site checks `/_room/status` in parallel with loading. A missing binding, offline connection, redirect, HTML fallback or protocol mismatch keeps the button hidden. The room client loads after a successful response. The offline installer stays available.

The production Worker is `caltech-world-rooms-site` with its own SQLite-backed CampusRoom namespace and no public Worker URL. Never bind the practice namespace. The production Pages project binds this namespace as `SITE_ROOMS`. The main workflow always builds and checks a solo artifact for GitHub Pages. With repository variable `CAMPUS_ROOMS=enabled`, it builds a second, hosted artifact and packages the Function only for Cloudflare. Only requests under `/_room/` use the Function. With Node 24 and the intended account verified, release compatible backend changes separately with `npx wrangler@4.176.0 deploy --config rooms/wrangler.site.jsonc`. Run with `--dry-run` first. Deploy the compatible backend before the client.

Each world accepts eight players. Only creation passes through a shared counter. It allows an initial burst of 100 creations, refills one every ten seconds, and allows up to 500 attempts per UTC day. Existing world joins and returns skip this counter. Each running room has a separate guest admission bucket of 16 attempts, replenishing one per second. It resets on process restart. Owner and return attempts use their own membership checks. It stores no user identifiers. Keep the link private. The owner can delete a world, and chat is excluded from saved worlds.

For a local capacity check run `npm run build:rooms` and `X_LOCAL_OBSERVABILITY=false X_LOCAL_EXPLORER=false npm run serve:rooms`. In a second terminal run `node scripts/room-capacity.mjs` with Playwright Chromium installed or CHROME_PATH set. This creates 100 loopback sockets in 13 temporary worlds for 30 seconds, checks position convergence, measures admission and relay times in milliseconds (p50, p95, p99), then deletes those worlds. It measures the local simulation and protocol, not public network latency or 100 graphical clients.

The creation cap does not reserve account-wide compute. At 100 continuously moving visitors sending 10 updates per second, movement alone uses about 50 Durable Object request units per second at Cloudflare's [20-to-1 rate](https://developers.cloudflare.com/durable-objects/platform/pricing/). The 100,000 daily free request allowance would last about 33 minutes at that rate before other traffic. Storage writes and active duration have their own limits. If a free limit runs out, rooms may stop working until the quota resets. Static solo play remains independent.

Verify the direct JSON response and two independent invite sessions on the same origin. Check owner deletion, reconnect, the offline installer and a fresh GitHub Pages load with no room request. Turn off the variable and redeploy to remove the gateway and UI. Removing the binding blocks new connections on redeploy. Neither step erases stored worlds. Keep the loopback practice service independent.

### Protocol and recovery

The wire protocol remains `campus-room-v2`. Old v2 clients receive individual movements until they opt in to batching. New clients can still join old v2 rooms. A missing meeting field hides the new pin control. Hosted clients check the service identity and protocol before loading multiplayer. A different advertised room version prompts a reload. A missing binding, HTML response or ordinary 404 leaves the site solo. The Worker checks the offered version before opening a world. A cached legacy client that lacks these diagnostics can still show its original generic connection error.

Membership, carts and games advance the same revision as world changes. Clients discard older snapshots and request a fresh snapshot when the eight-second clock check detects a missed revision. A resync flushes all movement already received. Different sockets can still have inputs in transit. Movement sequences reject stale input. New client commands include an increasing number to suppress duplicates. Command checks also run for older clients, which cannot supply replay protection for unnumbered commands. WebSockets preserve order per connection.

When connectivity drops, retries back off to five seconds for up to 30 minutes. If the seat is gone, the client joins again with the same invitation, and a creator returns as owner. This browser also offers the last joined world for rejoining. A pending earlier socket cannot create a second member. Offline clients try again on the online event. In the room panel, locked, full, removed, expired and deleted have separate messages on updated Workers. Exit to solo at any time. Use Tab, Enter and Escape to operate the panel. The server remains responsible for the 30-second review deadline even when a guest or host clock differs.

### Saved worlds and deletion

These rules apply after the corresponding Worker release. Snapshots use schema 2. Compatible untagged snapshots and schema 1 can be restored. Unknown formats are refused without overwriting the stored world. The owner can explicitly delete a world immediately. After the last disconnect the server starts a 30-day inactivity clock. A successful entry cancels it. Alarms process the earliest outstanding reservation, review deadline or idle expiry. Restarts preserve that deadline. An expired empty world is also removed when accessed. Previously dormant rooms without an alarm require a wakeup before this policy applies. Changing a Pages build alone cannot schedule those alarms.

Guest messages are excluded from persisted world records. A pending review can be held in a live socket attachment. Connected aliases live on the socket. The alias of a disconnected player can be held as long as the seat is. A hard loss of the live attachment can reset an alias. Credentials for rejoining and world ownership are private to the room and creator browser. Forgetting a browser entry is local only. Never publish diagnostic traces containing room links, browser storage or WebSocket headers.

### Capacity planning

Estimate for one hour with eight continuously moving visitors per room, ten moves per second, a client clock message every eight seconds, eight initial status probes, eight socket upgrades and a creation reservation. One room generates about 291,600 incoming application messages per hour. At the [Durable Objects billing ratio](https://developers.cloudflare.com/durable-objects/platform/pricing/) of 20 incoming messages per request unit, that is about 14,600 request units including startup. Outgoing frames cost no request units. Batching reduces decoding and bandwidth. It does not reduce the number of incoming movements.

| Occupied rooms | Visitors | Request units per hour | Duration allowance needed per hour, GB-s | Periodic saves per hour | Example snapshot payload |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 8 | 14,600 | 461 | 720 | 2,397 B |
| 10 | 80 | 146,000 | 4,608 | 7,200 | 23,970 B |
| 100 | 800 | 1,460,000 | 46,080 | 72,000 | 239,700 B |

Duration uses a conservative 0.128 GB per occupied room for 3,600 seconds. Cloudflare bills the allocation for each object even if objects share an isolate. Occupied rooms schedule ticks, so hibernation savings are excluded. The five-second checkpoint overwrites a single snapshot per world. Joins, departures, game events, changes, alarms and indexes can add writes. A read-only SQLite measurement during the eight-player local flight run found one 2,397-byte value and six 4,096-byte pages in its database. The table scales that example value. It excludes SQLite overhead, backups, attachments and additional progress in busy worlds. Use actual storage analytics before sizing a deployment.

On 2026-12-22 the published Free allowances were 100,000 Durable Object request units, 13,000 GB-s, five million rows read and 100,000 rows written per UTC day, with 5 GB total storage. [Workers request limits](https://developers.cloudflare.com/workers/platform/limits/) also apply to the Pages gateway. The free tier has no overage budget here. At these rates the request allowance alone covers approximately 6 h 51 min, 41 min or 4 min respectively, before other account usage. Limits can interrupt rooms. Solo play stays available. Do not treat short local load runs as a sustained production capacity guarantee.

### Reproduce the release checks

Use Node 24 and point `CHROME_PATH` at Google Chrome. Run `npm test`, `npm run build`, `node scripts/verify-solo.mjs` and `npm run e2e`. Build the second artifact with `VITE_SITE_ROOMS=enabled npm run build -- --outDir dist-hosted`. Run `node scripts/room-build-check.mjs` to serve both artifacts through local browser interception. This command does not change a repository variable or contact the public room backend.

Run `npx playwright test -c rooms/playwright.config.js` for room behavior. After the room build, `node scripts/room-restart.mjs` uses a disposable local Worker on port 4205, restarts it with its database intact and verifies the two occupants can recover without a stuck cart. This POSIX-only test deletes its temporary world and database. For measurements, start the local server with the capacity instructions above. In a different terminal use `node scripts/room-frames.mjs --pair`, `node scripts/room-frames.mjs --webkit` and `node scripts/room-frames.mjs`. The last command uses eight isolated browser contexts on one GPU. It measures requestAnimationFrame intervals while rotating with low quality locked and counts application payload bytes. Use `node scripts/room-frames.mjs --control` to repeat with one rendered view and seven moving socket peers. This separates the cost of a full room from the cost of rendering eight windows on the same machine. Run `ROOM_BENCH=1 npx vitest run tests/roomRuntime.test.js --silent=false --reporter=verbose` for the 1,200-tick Node simulation with in-memory storage doubles. Run `node scripts/room-soak.mjs 1800` for eight local WebSockets with randomized reconnects. Capture process memory separately. The browser heap, local process RSS and Cloudflare billing memory represent different quantities.

### Local measurements on 22 December 2026

Chrome 159 used ANGLE Metal on an Apple M3 Max. Each sample covers ten seconds of active rotation at the parked carts with low quality locked. The table reports median / p95 frame intervals and received / sent application bytes per second for the foreground client. The phone viewport uses touch emulation at 390 × 844. Desktop uses 1280 × 760.

| Test | Solo, ms | Eight players, ms | Eight players, B/s | Solo → eight, frames/s |
| --- | ---: | ---: | ---: | ---: |
| Desktop, one view plus seven socket peers | 16.7 / 66.6 | 33.3 / 66.6 | 5,410 / 1,385 | 34.3 → 32.4 |
| Phone viewport, one view plus seven socket peers | 16.7 / 50.0 | 16.7 / 50.0 | 5,396 / 1,387 | 41.6 → 37.0 |
| Desktop, eight rendered profiles | 33.3 / 66.6 | 66.6 / 366.8 | 1,468 / 820 | 30.0 → 9.4 |
| Phone viewport, eight rendered profiles | 33.3 / 50.1 | 183.4 / 333.3 | 2,758 / 742 | 35.5 → 5.0 |

All eight profiles shared one GPU. With only one campus rendering, the p95 penalty disappeared and average frame rate fell 6–11%. This points to local rendering contention as a major contributor. The socket peers also send different traffic from throttled browser tabs. These short samples cannot predict a physical phone's GPU performance or internet latency.

With eight moving players, 1,200 local simulated Worker callbacks took 0.203 ms median and 0.442 ms p95 on a 50 ms schedule. This measures the Node callback with in-memory storage doubles. It excludes network and real edge storage time.

A 30-minute eight-socket flight run exposed pending movement missed during resync and disconnect. After fixing those boundaries, a run concurrent with browser suites still had two stale views at one sample. They agreed at the next sample. The same thresholds in isolation passed 61 checkpoints with 137,864 moves, 92 random returns and a maximum 6 ms spread between snapshot timestamps. Local workerd RSS peaked at 136.4 MiB and settled near 117 MiB. The soak checks unoccupied carts. Separate gameplay and restart tests exercise occupied ones.

### Release and rollback

1. Record the previous site commit, site Worker version, binding and practice version. Run the checks above. Keep the practice namespace separate.
2. Obtain approval for each infrastructure change. Deploy the compatible practice Worker first if required, confirm its status protocol and run the practice checks. Stop on any identity mismatch.
3. With separate approval, dry-run and release the site Worker. Confirm its private SQLite namespace. Bind only that namespace to production if needed. Keep preview environments unbound.
4. After approval to expose rooms, check the existing repository flag and production binding. Enable only if absent and authorized. Publish the tested artifacts. Verify create, invite, owner recovery and deletion with disposable browsers. Confirm GitHub Pages makes no room requests and can reload offline.
5. Monitor daily quotas and room errors. To roll back with approval, disable the hosted flag and republish the solo build. Existing sockets can remain active. Restore the previous compatible site Worker version separately if necessary. Preserve namespaces, saved worlds and practice configuration. Recheck both origins and cached clients.

## Weather and local sound

The clock menu controls scattered clouds, clear sky, a low marine layer, rain and wet ground after a shower. Wind moves the leaves and cloud field and changes the direction of the rain. Clear sky in the stargazing controls also clears the weather. The digital clock can pause without freezing the simulated breeze. These are illustrative presets, independent of actual conditions in Pasadena. The [National Weather Service description of coastal Southern California](https://www.weather.gov/media/wrh/online_publications/TMs/TM-261.pdf#page=23) and the [Caltech Astronomy weather cameras](https://www.astro.caltech.edu/outreach/weather-forecast) informed the cloud cover and horizon. The private comparison sheet uses the north camera at 23:38 Pacific on December 19, 2026 as a rough sight line only. Solar elevation and azimuth follow the selected date.

Rain adds a single group of line segments. A moving 48 m square field samples the model at 1 m intervals and checks roofs above arcades separately from walking clearance. The view through a live window uses the window camera. On Balanced, Performance and Low, a separate local group of streaks stays outside Red Door’s glazed walls. Both versions suppress projected sunlight under a heavy cloud layer. Narrow overhangs, tree cover and umbrellas can still let rain through. A thin layer of water on terrain uses existing grain and planting masks. Balanced and higher can also reflect nearby surfaces in the color and depth images of the same frame. At screen edges and on lower settings the material uses an approximate sky reflection. Water on steps, indoor puddles and drainage are outside this model.

**Settings → Listening preferences** saves music volume and ratings in this browser. Choose **Favorite** or **Play less** while a track plays. Automatic selection follows the sky and can favor a track after 20 seconds in a café, library or athletic area. It also considers local games and traditions. Changing area leaves the current track playing. Switching the music off clears the current area preference. Music preferences store no location history.

Campus sounds start on a user gesture, independently of the music control. A generated noise buffer drives wind, rain, fountain spray, footsteps and espresso steam. Panning follows the camera and distance includes height. The café sound follows the same order timer and group head as the animated cup. No microphone, audio download, device location or remote forecast is involved.

Run `VISUAL_ONLY=1 SCENES=climate node scripts/realism.mjs weather-views` for fixed daylight, season, weather and indoor window comparisons. Pass `WEATHER=rain` for a rainy benchmark or `STARTUP_ONLY=1` for just cold and warm startup. In the final loading sequence, the browser can repaint before and after uploading the completed terrain texture. [Three.js shader preparation](https://threejs.org/docs/pages/WebGLRenderer.html#compileAsync) overlaps the remaining scenery work. A single earlier upload without yielding moved the longest desktop stall into landscape construction and was discarded.

December 20, Chrome 159 on the same M3 Max, same 1200 × 740 High and Pixel 7 Auto (Low) paths. Each row is a single paired cold and warm launch. Startup is sensitive to driver caches and background scheduling. The first new-shader trial before splitting the upload had an 864 ms task and subsequent trials were shorter. The result here is a reduction in the length of uninterrupted work. Total readiness is similar.

| View | Weather | Cold / warm ready, ms | Longest task, ms | First draw, ms | Flight calls | Flight p95, ms | Retained backing, MB |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Desktop e4cc00b | Default | 2898 / 2700 | 408 | 376 | 434 | 16.7 | 391.0 |
| Desktop | Scattered | 2880 / 2671 | 248 | 216 | 434 | 16.7 | 391.0 |
| Desktop | Rain | 2871 / 2687 | 249 | 216 | 435 | 16.7 | 391.1 |
| Mobile emulation e4cc00b | Default | 2589 / 2393 | 304 | 213 | 175 | 16.7 | 352.9 |
| Mobile emulation | Scattered | 2606 / 2364 | 224 | 141 | 175 | 16.7 | 352.9 |
| Mobile emulation | Rain | 2548 / 2380 | 220 | 137 | 176 | 16.7 | 353.0 |

All six runs had the same triangle counts in flight within each profile. No new renderer textures or geometries accumulated across ten café transitions. The 95th percentile for cycling, turning, viewing the café and nighttime was at most 16.8 ms. GPU timer samples vary even across repeated passes. The rainy run used more GPU time in some views. These numbers do not establish performance on phone hardware.

## Pasadena telescope

Open the clock menu or visit `#telescope`. At 9:30 pm Pasadena time on December 18, 2026, the Moon is about 52° above the southwest horizon. Switch on **North up** to compare its position angle with a chart. Select Jupiter and step forward three hours to bring the 2025 map's Great Red Spot near the center of the disk. Step forward another hour and zoom out to see the four Galilean moons. **Sky & time** returns to the clock without changing the campus time. **View from campus** uses the chosen hour and aims above the main campus. Star names and planet labels are subject to sky brightness, obstructions and available screen space.

The finder and outdoor camera use the same star catalogue, terrestrial coordinates, proper motions and Pacific clock. Telescope coordinates describe a geometric line of sight without refraction, from 34.1377° N, 118.1253° W at 230 m. The finder projects angular separations onto a tangent plane. Faint stars and satellites have a minimum dot size. The field can show objects below the horizon as a preview. Solar System disks include phase, pole orientation and rotation after light travel time. Satellites behind Jupiter are occluded. Their mutual eclipses, cast shadows and interactions with the Sun's glare are omitted. Magnitudes are approximate. The colors of Venus, Saturn, Uranus and Neptune are illustrative. Saturn uses [Cassini ring radii](https://science.nasa.gov/wp-content/uploads/2023/09/cassini.pdf#page=12).

### When to look

Choose **When to look** to see the local sky from noon to the following noon. Solid orange means the object is above the geometric horizon. The dotted curve is below it. Drag the chart, use the arrow keys for minutes or tap a time. The finder follows on release. **Coordinates** returns to the measurements. Only **View from campus** changes the outdoor clock.

**Night high** finds the greatest positive altitude while the Sun is at least 6° below the horizon. This uses the same twilight threshold as the finder. If the object only clears the horizon in daylight or twilight, **Day high** gives its highest position. Rise and set jump to the first and last whole minutes above a level horizon, using the center of the disk. A dash means that event is absent in this window. On a long night with two occurrences, the jump uses the first. Actual sightings depend on terrain, buildings, weather and brightness. [Conventional sunrise and moonrise](https://aa.usno.navy.mil/faq/RST_defs) include atmospheric refraction and the top of the disk, which can change the times.

The chart follows Pacific time through both clock changes, including the two 1 am hours in November. The plotted times are local calculations. The initial campus load does no chart work. The chart retains one night for the active target and releases it with the instrument. In `tests/night.test.js`, independent offline Astropy AltAz results for December 18 and June 20, 2026 agree to within a minute for the tested rises, maxima and sets. The tests also check Polaris, a star that never rises here, a brief horizon crossing between samples and the limits of the 1900–2100 date control.

### Surface maps

The following scientific data products are separate from campus photo references. They are resized, converted to WebP and shaded locally. No images are requested from observatories or third-party sites while playing. The installer includes the maps for offline use. The telescope decodes each target when needed and sends the maps to a dedicated painter. If the worker is unavailable the main thread draws a smaller disk. Closing the dialog or changing menus releases the maps and worker.

- The Moon uses [NASA Goddard Scientific Visualization Studio's CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) by Ernie Wright, with Noah Petro. LRO Camera WAC color data from NASA / GSFC / Arizona State University, December 2025 treatment, and Lunar Orbiter Laser Altimeter elevation from NASA / GSFC, 2019 gridded product. The two 2048 × 1024 maps approximate shading from the local slope. The height encoding clips beyond about ±6.14 km. Polar color coverage is incomplete. The [2026 lunar animation](https://science.nasa.gov/svs/moon-phase-and-libration-2026/) supplies a geocentric check. A ground observer sees slightly different phase, size and libration.
- [Mercury MDIS, May 2013](https://astrogeology.usgs.gov/search/map/mercury_messenger_mdis_global_mosaic_250m) and the [Mars Viking color mosaic](https://astrogeology.usgs.gov/search/map/mars_viking_global_color_mosaic_925m) are 1024-pixel derivatives of USGS Astrogeology public-domain products from NASA MESSENGER and Viking. Longitude runs east from a central meridian of zero. The gamma adjustments favor legibility. Shadows in the source images and historical ice coverage persist at other simulation times.
- Jupiter uses the [first color mosaic from December 11, 2025](https://archive.stsci.edu/hlsp/opal/opal-jupiter-cycle-32), 395/502/631 nm, rotated to center System III zero longitude. [NASA/ESA Hubble OPAL](https://doi.org/10.17909/T9G593), PI Amy Simon, archived by the Space Telescope Science Institute operated by AURA under NASA contract NAS 5-26555. [STScI content use policy](https://www.stsci.edu/copyright). The belts and Great Red Spot rotate with this fixed map. Their actual longitudes and shape change with time. Planetographic latitude stops at ±80° where coverage runs out.

Recreate the converted files with Node 24, curl and ImageMagick 7 Q16 using `node scripts/observatory-maps.mjs`. This optional step downloads the originals into the ignored cache and checks their hashes before conversion. The normal build uses the checked-in derivatives.

### Check the view

Run `VISUAL_ONLY=1 SCENES=telescope node scripts/realism.mjs sky`. A pre-telescope reference checkout displays the same target and time at the regular outdoor field of view. The script records the camera and eyepiece field separately. Reference imagery stays private.

[Horizons observer tables](https://ssd.jpl.nasa.gov/horizons/manual.html) for December 19, 2026 at 05:30 UT check the Moon, Mercury, Mars, Jupiter and Saturn. Use Earth geodetic coordinates as above and quantities 4, 9, 10, 13, 14, 15, 17 and 20. The regression allows 0.006° in altitude and azimuth and 0.02 percentage points in illuminated fraction. At 09:30 UT the four Galilean satellite offsets relative to Jupiter agree within 0.55 arcsecond per coordinate. These tolerances describe the tested instants only.

## On foot and at Fox Stanton

Walk up to either end of the south sprint lanes, choose **Games → Fox Stanton · 100 m**, or open `#sprint`. Wait for **Go!**, then tap **Stride** or press Space each time the dot reaches the orange band. Two beats per second build speed. A held key gives one push, then the runner coasts. The 13 s target, acceleration and beat windows are game rules. Escape or **End game** returns control where you stop. No score leaves the browser.

- [Caltech Athletics](https://gocaltech.com/sports/2023/4/13/fox-stanton-track-south-field.aspx) confirms a 400 m track. The [2018 reopening photo](https://www.caltech.edu/about/news/fox-stanton-track-reopens-south-field-83285) shows lane numbers, staggered markings and the orange polyurethane surface. The two facility photos have February 2023 filenames. The [April 2026 map](https://www.caltech.edu/documents/14/2026_Accessibility_Map.pdf) locates the oval. Visiting teams’ photos from 2026 were not used to measure the home venue.
- Relative to the existing rotated oval, the May 2024 USDA NAIP image has a strong cross-track stripe around +36 m, with faint marks near −64 and −73 m. Treat the new finish as an estimate. The USGS B23 intensity returns did not reliably resolve individual painted stripes. A 100 m straight and 110 m start follow from the estimated finish. The six lap starts use the difference in arc length, including starts that still fall on the straight. No reference pixels ship in the simulator.
- The camera looks west over the finish in the comparison. Font, weathering and exact colors are estimates. The line shader uses ground coordinates and filtered stripe coverage. The numbered stencils fit into unused space on the existing decal. The small map keeps just the finish numbers.
- Walkers ease through turns, slow down for brief pauses and can give way to someone catching up from behind. How many are out follows Pacific time: all 80 from 10 am to 5 pm, thinning through the evening (about 30 at 9:30 pm) to a handful overnight, then filling again through the morning. Nobody appears or leaves within sight as the hours pass; setting the time by hand changes the crowd at once, and a private room changes it on the hour. A conversation pauses the walker clock. The visitor's planted paw stays still relative to flat ground at constant speed. Moving shadows use the existing bike depth pass at higher quality and local contact shading at all levels.

Use `STRIDE_TRIALS=1 TIMING_ONLY=1 node scripts/realism.mjs lane` and add `QUALITY=low MOBILE=1` for touch emulation. Each pass covers the same 20 m down lane four. The first 20 frames are warm-up. The motion strip, finish and overview are captured outside the timing window.

| Chrome on M3 Max, Dec 20 | Walk p95 | Sprint p95 | Median draw calls, walk / sprint |
| --- | ---: | ---: | ---: |
| High at 2996c9b | 16.7 ms | 16.7 ms | 170 / 170 |
| High with shadows and striping | 16.7 ms | 16.8 ms | 188 / 188 |
| Low phone emulation at 2996c9b | 16.7 ms | 16.8 ms | 70 / 70 |
| Low phone emulation with contact shading and striping | 16.7 ms | 16.8 ms | 70 / 70 |

There were no frames over 33.5 ms in those windows. This tests browser layout on a desktop GPU. A physical phone can have different memory, thermal and frame-rate limits.

### South Field from the stands

Open `#south-field` or walk up to the front row on the north apron. The three seating banks face the track. The western throwing net is open toward the field. Both runways and the vault landing lie south of the eight sprint lanes.

- The [2026 aerial](https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider), [Athletics overview](https://gocaltech.com/sports/2023/4/13/fox-stanton-track-south-field.aspx) and [USGS Los Angeles B23](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json) locate the bends, aprons, net, pads and tree clusters. The three north masts reach roughly 15 m above the track, the three southern clusters about 14 m. The western net reaches about 6.3 m. The fit of the camera, lamp spread and brightness, gate locations, plank supports, tree species and trunk positions are estimates. The simulation retains the soccer layout. Movable equipment, dry turf and the paint seen on a particular date can differ.
- `VISUAL_ONLY=1 SCENES=stadium node scripts/realism.mjs field` includes a desktop view fitted to both visible pole tops and bases in the Athletics photo. Compare the white lines after dusk and the runway at Low. Thin markings and runways share a terrain-aligned decal. All six lights are baked into the existing night map. The fence and net use the same mesh as the court nets. No additional dynamic lights are required.
- In the original field comparison, the navigation grid added the equipment. Its only changes away from the field were 20 cells at two palms on Wilson. Those palms use the same narrow trunk test as the rest of the palms, in place of a branching broadleaf collider.
- The [pool deck photos](https://gocaltech.com/sports/2023/4/13/pools.aspx) and 2026 roof outlines separate the short white service wing from the main gym. Along the drive, B23 roof samples cluster around elevations 230.5–231.1 m, compared with about 237.3 m for the adjoining roof. A shallow plane fits the low wing and also sets flight clearance. Cladding, seams and the gate crossing remain estimates. The map still uses the same ground footprint.

### Michelson lab

Open Games → Michelson lab or [the bench](../#interferometer). Slide the upper mirror until the two beams add at the output, then find the next dark fringe. Repeat with a different color. The live traces show the two returning fields and their sum. A 1 nm step on the slider represents 2 nm of round-trip path change.

The layout follows the [October 2025 tabletop demonstration](https://dcc.ligo-wa.caltech.edu/LIGO-G2502341/public) and [Caltech LIGO's explanation](https://www.ligo.caltech.edu/page/what-is-interferometer). It models an ideal balanced splitter with equal return amplitudes. Relative power at the initially dark port is sin²(2π ΔL/λ). Mirror travel, beam widths, animation speed and laser colors are illustrations. The [observatories](https://www.ligo.caltech.edu/page/ligos-ifo) have additional optical cavities. No video or remote services are needed to play.

### Hall traditions

Compared December 20, 2026 with [Caltech Admissions](https://www.admissions.caltech.edu/why-caltech/student-life/traditions-pranks), the [2021 pumpkin drop account](https://www.caltech.edu/about/news/at-caltech-every-halloween-falls-on-a-splatterday) and [Lloyd House's winter photograph](https://lloyd.caltech.edu/lloyd/index). The house photograph is undated and shows vertical gold lettering with two illuminated borders. At [the Light Tree](../#light-tree), use **See Lloyd lettering** to switch between this design and the tree described by Admissions. The cables, colors, star and bulb spacing are interpretations. The light strings clear the raised stone front and use the main tower's terrace as the height reference. [Pumpkin Drop](../#pumpkin-drop) starts at the main roof. The precise throwing spot, flash and debris are illustrations. The view at the pool switches to eye height while either event is active.

### Self-guided campus hunts

Open Games → Campus hunts or use [the shortcut](../#hunts). Choose a chapter, read the clue, then walk or bike. Tap Games when its number turns green. **Show hint** offers a jump to the view or a map preview. Only starting the route replaces another trip. For a close look on phones, tap the small place name to expand the full visit. **Pause hunt** returns to the chapters and keeps the count. Settings can erase progress together with the regular walk and café order.

Both chapters use public outdoor viewpoints. The clues follow the [2024 walking tour](https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf) on spreads 3, 4, 6, 8–10, [the cannon's return](https://www.caltech.edu/about/news/caltechs-cannon-headed-back-pasadena-mit-1128), and [Lloyd's display](https://lloyd.caltech.edu/lloyd/index). Compared the cannon with private video at 14:58–15:08 and the North Houses porch at 19:56 on December 20, 2026. The star is part of the simulated tree. The clues ask about what you can see in the simulation. Answer areas and viewing directions are estimates.

A directory-scoped SameSite=Lax cookie called `caltech_hunts_v1` holds the active chapter and two counts for up to 180 days. Guesses, timestamps, movement and routes are excluded. Progress stays in memory if the browser blocks cookies. As with walk progress, the cookie may accompany requests to the site. There is no separate score service.

## Local performance and update recovery

Open **Settings → Performance and offline copies**. The sample holds up to 180 consecutive-motion intervals in fixed-size buffers. It skips the first 1.2 seconds after startup and breaks the chain across menus, hidden tabs and idle draws. A quality change, a different rendering context, entering or leaving a room, or **Clear sample** starts a fresh window. Calls and triangles include the preceding frame's rendering passes. The transfer estimate uses positive same-directory Resource Timing entries reported to this page. It excludes the worker's background downloads, the document itself and anything the browser omitted. Cache hits often report zero. Counts of textures and geometries are separate from byte estimates. Nothing is logged or transmitted. **Copy numbers** includes no camera, device identifier, invitation or address.

The production solo worker keeps the current and last complete compatible build in this project's browser storage. Activation waits for old windows to close. The worker checks every data and asset download against the final build manifest and checks the release stamp of the document itself. It keeps either packed heights or the raw grid per edition. A failed install leaves the active copy in place. The installer needs temporary room for an additional copy while updating. Storage limits, clearing site data and private sessions can remove earlier versions.

**Open previous version** chooses a saved build for this tab, keeping the fragment and other query parameters. **Return to current version** removes the selection. Missing or superseded choices fall back to the current release. If the current document is missing, a complete previous document takes precedence. A long load offers the same recovery control independently of the game code. When online, **Repair offline copy** requests only missing files that match the current version. If the host has already updated and a required file has changed, close all tabs and visit online for the new version. Simulation cookies, settings and other local data keep their existing values when changing builds. Recovery uses only compatible releases with a verified manifest. It cannot restore a build installed before this worker shipped.

Run `npm run build` and `npx playwright test tests/diagnostics.spec.js tests/install.spec.js tests/versions.spec.js`. The version test runs a temporary loopback site with distinct data, application entry points and game chunks under a project path. It checks interrupted or inconsistent downloads, two active tabs, eviction and repair, selection offline, pruning and preservation of other project caches.

## Reviewing a photo or location

Choose **Settings → Report a fix → Save or review on this device**. The text in the original form is copied into a separate local draft. Edits in Local review stay out of the GitHub form. Add a note and optionally one campus photo you have permission to share. Give the date and location, check the preview for faces, names and private details, then save. The position comes from the simulator. No device location is requested.

Each report starts pending. Select one to compare the view with the photo and revisit the simulated location. **Approve for export** enables separate downloads of the report, screenshot and optional reference photo. Approval is a local decision by the person at this browser. It gives no project endorsement or publishing rights. Reopen to withdraw approval. Decline or delete to remove a draft and its copies, after confirmation. This does not remove files already downloaded. If the browser denies storage you can still save your unsaved note as text.

Only this browser profile at this site and project path sees the review queue. It is shared with other people using that profile and can be lost when the browser clears site data. Keep private material out. Originals are decoded and redrawn to JPEG, with a 1440 px long side for references and 1024 px for the simulator. This discards the original file metadata and name. It leaves any visible identifying details in the image. Files over 15 MB are rejected. The image budget is 10 MiB total with eight reports at most. An IndexedDB write transaction checks duplicates and limits together. The local copy retains a view fragment and descriptive fields. Downloads reconstruct the address without query parameters. A local tab notification contains only a request to refresh.

Some WebKit profiles rejected a JPEG Blob in IndexedDB during testing. The simulator retries with the same redrawn JPEG as [binary data](https://developer.mozilla.org/en-US/docs/Web/API/Blob/arrayBuffer) when that happens. It also handles older drafts when reviewing or withdrawing approval. Both formats count toward the same limit. Each retry checks the latest queue inside a new transaction. Browser storage and private browsing limits still apply.

The public GitHub draft and the system share sheet remain separate, deliberate handoffs from the original form. There is no new endpoint, server-side moderation, account or automatic issue submission. Local decisions do not consume the public draft-opening allowance.

## Campus reconstruction index

Open **Settings → Campus reconstruction**. The searchable map reads the [exterior ledger](exterior-ledger.md) when opened and links each record to the unmerged survey polygon, before the Broad Café and scenery edits. The first number is the campus directory code. Detached structures can share a number, so the second identifies a single polygon. For example, `#reconstruction-127-55` opens Keck and `#reconstruction-127-159` opens Tolman-Bacher. Ramo and Baxter share a footprint and have separate rooms.

The index covers 194 footprints across 150 codes. Of these, 192 have a dominant laser return. There are 46 main visits across 44 footprints, including the illustrated Page hall. A roof sample may include mechanical equipment, canopy or multiple roof levels. It measures height above the modeled base, excludes some modeled roof details in the comparison and may predate the current building. The filters expose gaps in the source material. These counts track documentation and do not grade fidelity or authorize access.

The canvas, notes, cameras and room links use the local build. The build extracts search terms and local cameras from the development records and omits comparison links.

## Surviving parts of Throop Hall

Try `#throop-clock`, `#throop-rocks`, `#pond-bridges` and `#calder-arches`. Use `SCENES=garden VISUAL_ONLY=1 node scripts/realism.mjs garden` to repeat the outdoor views. The check also samples the path lines at bike width against scene contacts, including the transformed forks of trees. The 1,355 sampled points cover the garden between the north and south crossings.

- [Memories of Throop](https://magazine.caltech.edu/esblog/memories-of-throop), March 23, 2015, shows the new pale clock face at Kellogg. [Caltech's Throop Hall](https://authors.library.caltech.edu/records/edd1h-nt173), Goodstein and Stone, 1981, pages 24 and 49, dates the clock to 1941 and the students' reinstallation to 1975. The simulated hands use Pasadena time. The panel size, elevation and spacing of the pilasters are estimates.
- The [2024 walking tour](https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf#page=7) shows reflective panes and raised figures above the passage connecting Church and Crellin. Pages 8–9 of the 1981 booklet and its later jacket show the spandrels before and after the 1986 move. The new reliefs approximate the silhouettes and emblems at walking scale. They are interpretive geometry, with simplified poses and ornament.
- [Throop Rocks](https://magazine.caltech.edu/esblog/throop-rocks), April 27, 2015, and a private walk from 10:06 through 11:26 show the east marker, low hedges, path lights, a fork around a planted island, a shaded south bank and an open view toward the pond. The plaques show the approximate relief of the lines. The inscription is omitted.
- [Caltech Facilities aerials](https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider), 2026 layer, and [USGS Los Angeles B23](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json) show groups of high canopy returns around the two basins. The heights are approximate above locally fitted ground. Stems, species and precise branches are estimates inside mapped beds. All four source sets were checked December 20, 2026. The source images remain private references.

Rebuilding the network changed 283 cells around the garden. From the approach at (31.5, 90.25), the same 168 of 169 stops have walking and cycling solutions as at the original test origin. The study terrace at Bechtel is still isolated. The room controller reached its nine targets across eight interiors.

## Throop through time

Choose **Caltech stories → Compare years** or open the walking note at Turtle Pond, stop 18. `#throop` starts in 1957. Share a different date with `#throop-1910` or `#throop-2026`. Select **Plan** to put north at the top. The dashed rectangle estimates the former hall’s footprint. Change years without resetting the view, hide the trees to compare the façades or use the arrows and + / − while the model has focus. Home returns to the lawn. The links below the view go to the present-day clock, arches and garden in the simulator.

- [Caltech Archives](https://library.caltech.edu/blogs/news/The-Campus-turns-100) dates the dedication to June 1910. [A New Campus](https://caltech.omeka.net/exhibits/show/becoming/becoming/campus) documents the building, its first name and the architects. The small scene shows this site only. It omits other buildings, temporary installations and changing uses of the grounds.
- Goodstein and Stone’s [1981 booklet](https://authors.library.caltech.edu/records/edd1h-nt173) includes an elevation drawing. Page 16 shows the orange grove, the tracks to the east doors and the roof lights. Page 18 shows Calder’s arches above the steps. Pages 24 and 39 show the west gable before and after the 1941 clock. The time on this model illustrates hand placement. The hands at Kellogg use simulator time.
- The [Facilities comparison](https://fpdc.caltech.edu/maps-and-facts/campus-maps-slider) anchors the 1957 and 2026 plan views. At about 7.56 pixels per metre, four pixels of ambiguity at each roof edge alone can shift a dimension by about a metre. The 62 by 22 m envelope, 26 m lantern height, 3.8 m change of grade, windows, roof pitch, stonework, orchard rows and colours are estimates. The modern model uses the simulator's surveyed terrain, path and bed polygons, water levels, bridge deck and canopy positions. Tree shapes are illustrative. No archive or aerial pixels are included.
- `SCENES=throop VISUAL_ONLY=1 node scripts/realism.mjs eras` takes 15 views, observes nine year changes and checks idle draws and context release. In Chrome 159 on the M3 Max, three cycles in High desktop and three in Low phone emulation each returned to the same WebGL buffer count. Calls to switch years took 16–20 ms on desktop and 17–26 ms under emulation. The interval through two animation frames took 49–64 ms. These are short samples. They exclude opening the viewer and do not measure physical phone performance.
