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
| [Goodale landscape plan](https://www.goodalearch.com/caltechhameetmanstudentcenter) and [Dining room reservations](https://dining.caltech.edu/catering/room-reservation-request/hameetman-center) | North is left in the landscape drawing. Scaling the long wall to about 42.3 m puts the second pair of doors about 25.8 m south of the north entrance and the store corner about 1.9 m farther along. Design intent, with furniture and precise openings estimated. The listed 800 ft² lobby is separate from the service counters. |
| [July 2024 queue](https://s10.localdatacdn.com/ca/pasadena/3599667/original/O59TlFOrDa.jpg), [February 2019 service area](https://s9.localdatacdn.com/ca/pasadena/3599667/original/xO1vN62fmR.jpg) and [undated pastry case](https://s7.localdatacdn.com/ca/pasadena/3599667/original/8flJ1It2dq.jpg) via [Restaurantji](https://www.restaurantji.com/ca/pasadena/red-door-cafe-/) | First two dates from EXIF. The later view shows red belts, menu stands, backless gray seats, a drinks cooler, art and ceiling fixtures. These take precedence over the opening photographs for the queue. Case contents rotate. |
| [Moshaal exchange, March 6, 2026](https://magazine.caltech.edu/post/moshaal-open-library-book-exchange-hameetman), [2026 Grad Fair](https://commencement.caltech.edu/news/grad-fair-is-next-week) and [campus store](https://catalog.caltech.edu/current/general-information/student-life/) | Book exchange beside the column between café and glazed store. The fair notice confirms the store patio. Store displays illustrate the view from the lobby. |
| Supplied 2024 Walking Tour, page 6, and Walking Through Caltech, 20:38–21:42, capture date unconfirmed | The portal projects past the glass corner with the white emblem facing the terrace. Walking north from the lawn, the store is on the left, under a stripwood ceiling. The silver doors appear around 20:54, with slatted seating and red umbrellas beyond them. The walk stays outside. |

The model centers the door locally at x = 0, z = 5.38 m. Subtract local x and z from campus (130.2, 30.93) for the outdoor position. The counter footprint of 4.2 × 5.8 m fits the reported area. Aspect ratio, room divisions, staff positions, case contents, signs, furniture counts, stair reveal and courtyard scenery are estimates. Small prints represent the rotating display. Private spaces are omitted. Simulated service takes a few seconds and does not place a real order.

Open `#inside-051`. Walk down the aisle, press E at the till and follow the pickup prompt to the espresso end. Approach a chair on the long table's aisle side or a lounge seat and press E. Stand with E or move. Near the store, look for the black bookshelf and yellow donation box. Walk through either entrance or press Escape to return to the door you used. Start at `#red-door-patio` to try the silver doors.

## Repeatable checks

Use Node 24, installed Playwright Chromium or a local Chrome path in `CHROME_PATH`. Run `node scripts/realism.mjs current` to build an instrumented copy under `.cache/realism/current/`. The normal build contains no camera or renderer inspection hooks. Choose another simple name for a separate run. Set `ROOT` to an archived checkout with compatible entry points and dependencies for comparisons. Set `VISUAL_ONLY=1` to skip timing, `TIMING_ONLY=1` to skip screenshots, or `EXPORT_SCENE=1` to write local meshes and camera matrices for offline comparison.

The benchmark uses a seeded scene, 1200 × 740 CSS pixels and fixed Pasadena times. It advances movement by 1/60 s per frame while measuring real frame intervals. It discards 20 warmup frames per segment. JS submission time includes any driver waits. GPU samples use WebGL timer queries where supported. Startup measures elapsed time to the application ready signal, with transfer sizes from Resource Timing. JS heap estimates fluctuate with garbage collection. Compare retained texture, geometry and shader program counts after repeated exits. These counts do not measure GPU bytes.

Use `AUDIT=1 TIMING_ONLY=1` for a full-scene survey of the mapped path centers at 25 cm intervals or less. In `paths.json`, hits record rider contacts, stretches also include wheel and height checks, and slopes are one-metre height differences including stairs. For each hit, crossings test straight rides forward and backward, starting 1.2 m before and continuing 1.2 m past the obstruction, at offsets of 0, −0.9, +0.9, −1.5 and +1.5 m. These probes exclude moving people and vehicles. Paths can end at a wall, follow a curve or cross an upper landing. Inspect the actual location before changing an object or grade.

## Adaptive graphics

Auto starts at High. As with a video player's Auto setting, quality changes when playback struggles and recovers after it stays smooth. Here the signal is frame time during active rendering. It does not require a connection or send telemetry. Settings shows the current level. Low, Balanced, High and Maximum stay fixed until changed.

The controller uses the median and 85th percentile over at least 1.2 seconds of rendered movement. Two slow windows lower the level. Moving back up requires 5 good windows, or 10 to reach Maximum. A cooldown, longer backoff on a failed promotion, and separate thresholds prevent oscillation. A consistent 30 Hz cadence after a reduction can recover detail more slowly. These are sampling targets, not frame-rate guarantees. Hidden tabs, menus, loading, the initial warmup, isolated stalls and idle canvas reuse do not drive the controller. Resolution changes apply to the 3D buffer. The DOM, collision and interaction data stay independent.

Use `QUALITY=low`, `balanced`, `high`, `maximum` or `auto` to select a level for a benchmark run. Use `TRIALS=1 TIMING_ONLY=1` on the current checkout for isolated changes to pixel ratio, postprocessing, shadows and reflections. Compare both High runs for natural variation. Measurements from an emulated viewport on a desktop GPU do not describe a phone.

### Geometry and reflections

`PROFILE=1` captures the geometry counters in place of a timing run. The byte totals cover unique array buffers attached to the scene at that point. They exclude inactive alternative indices, textures, render targets, the driver and other application memory. Static positions retain 32-bit precision. Signed normalized 16-bit face normals and half-precision linear colors and lamp intensities preserve gradients and highlights. Distant small cylinders reuse eight sides of the original 24, with intact caps. One draw range per tile selects these or the full mesh. The changeover has a distance margin to avoid switching back and forth near a boundary. Water visibility bounds also constrain which trees and terrain tiles are needed for reflections.

### Hameetman windows

The outdoor café preview moves the same furnished mesh group between spaces. A nearby idle request starts the room, a distant jump cancels it, and moving more than 135 m away releases the room. Low and Balanced use a local courtyard inside. The table positions and passage are shared. High and Maximum draw the actual campus through visible glazing, retaining the local scene for the blurred floor reflection. High limits the terrain and tree search through the windows to 184 m and uses the shorter exterior detail ranges. It preserves the full sky and mountain projection. The extra view draws into the same color buffer. A static room with no visible exterior animation reuses its last frame.

Use `WINDOW_TRIALS=counts TIMING_ONLY=1` to compare the work at four headings without using time as a proxy. Use `WINDOW_TRIALS=1 TIMING_ONLY=1` for paired turns and walks. The trial changes only the room's exterior rendering, keeping the drawing-buffer size fixed.

On Balanced, High and Maximum the glass and brushed metal at the counter also use a small six-sided reflection map. It samples the room once per change between daytime and nighttime. The polished floor is excluded during capture to avoid recursive reflections. The mirror and the local probe are disabled on Low. Occupied tables, laptop users and the less crowded evening are illustrative. Neither the occupants nor their schedule describe real people.

Set `EXPORT_SCENE=1 VISUAL_ONLY=1` to save the counter composition, lights, mesh instances and camera under the local run directory. The offline comparison used Blender 4.5.4 Cycles, 32 samples, CPU rendering. It checks light distribution, proportions and contact shadows. The converted materials, sky and reflections differ from the browser, so use the real photos to judge finishes.

## Caltech Hall, ninth floor

Open `#inside-032`. The elevators are behind the wall on the right. Walk forward to the north-facing individual desks and press E at a chair. The eye moves to the desk with a view of campus. E or movement stands up. Turn back toward either elevator or press Escape to return outside.

Checked December 18, 2026. The [library floor plan](https://library.caltech.edu/ld.php?content_id=67021515) on the [Caltech Hall page](https://library.caltech.edu/locations/caltech-hall) establishes the central core, west elevators, east vending, southwest resource room and northern and southern study spaces. [The library's description](https://library.caltech.edu/about/accessibility/caltech-hall) locates the printer, stair access, movable screens, whiteboards and daylight on the north and south. The enclosed resource room and facilities are modeled only where seen from the public floor.

[Library study photographs and equipment list](https://library.caltech.edu/locations/study) show navy study bays, wheeled seating, two north-side booths and a southern 40-seat conference area with 20 movable tables. Photo dates are uncertain. The model gives these images priority for furniture over [Thomas Guignard's July 2024 view](https://thomasguignard.photo/2024/07/20/caltech-hall-millikan-library/), which shows loose desks, the mountain skyline and five rounded windows per bay. The black suspended box, wall lettering and some loose equipment in the earlier photo are unconfirmed in the current layout.

The diagram has no scale bar. Its proportions were fitted separately to the tower's 22 × 14.9 m model, preserving the core and circulation. The carpet is estimated 32.84 m above the building base from the existing exterior sill. Furniture positions, the display wall, movable partitions, shade heights, small notices, carpet pattern and light levels are estimates. The windows look into the actual simulation, with the exterior shell excluded from the eye camera while retained for sunlight. Distant mountains use the regional terrain model.

Use `SCENES=hall VISUAL_ONLY=1` with the camera script for the desk, booths, classroom, elevator and reverse views. The gallery uses selected lenses for the comparison photos. Set `ROOM_TRIALS=1 SCENES=hall` to time first entry, two moving turns and ten return visits. Visit times in milliseconds run from the navigation request to CPU submission of a first matching frame. Compositor presentation and display latency are excluded.

A nearby walker within 11 m of the Hall footprint can prepare its study floor during idle time. A second visit starts at the elevator with the same furnishings in memory. Leaving the surrounding 82 m margin or entering another building clears the slot. The room trial checks each geometry for premature disposal and releases it exactly once on a distant jump. The total number of live campus buffers can rise when other districts come into view for the first time.

## Path and terrain checks

On December 18, 2026, we compared the mesh with classified ground points in the [USGS Los Angeles B23 survey](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json), the [Polytechnic North Campus map](https://www.polytechnic.org/ftpimages/270/download/download_1696164.pdf) and two [NAIP tiles](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip). The tiles were acquired May 6 and 7, 2024 at 60 cm per pixel. The imagery was used for inspection only. The latest campus map takes priority for newer construction.

- Young’s parking drive falls about 1.1 m before rising slightly. The maximum difference at 14 samples was 8 cm from ground medians within 1.5 m. The slope is preserved.
- At the Wilson drive beside Munger, mixed returns from the garage roof level and the sunken lane caused the pavement to climb sharply just before the gate. The revised profile descends 2.33 m over 21 m. The two lanes and retaining edges are visible from above. The grille, finishes, wall heights and divider are estimates. The garage stays closed.
- The Gates Annex approach now meets the stair center. At Avery the centerline turns after the arcade and between the tables. The north Hameetman route skirts the raised landing. A rounded receptacle beside the garden replaces the row across the Browne junction, based on the supplied walk at 21:25.
- Run `AUDIT=1 SCENES=grades node scripts/realism.mjs approaches` to reproduce the scan and views. The 1,052 imported paths include background streets, stairs, walls, and spurs to buildings. Sampling every 25 cm distinguishes a rider collision from a wheel or grade failure. `walking` and `crossings` in paths.json test the same straight approach and departure in each direction, by foot and bike respectively. Lateral offsets are in metres. This checks local clearance, without assuming turns are possible or that an entire route is open.

## Lee F. Browne Dining Hall

The [June 2, 2026 issue of The California Tech](https://tech.caltech.edu/issues/2026-06-02.pdf#page=1), the [2022 north exterior](https://commons.wikimedia.org/wiki/File:Browne_Dining_Hall_Caltech_2022.jpg) and [Facilities sign survey, page 9](https://fpdc.caltech.edu/documents/27670/2024_Caltech_Wayfinding_-_Exterior_Signage.pdf#page=9) show the high stucco portal, side entrance, wall letters, tile slope, glazing and smaller wing. The [May 28, 2024 courtyard view](https://www.restaurantji.com/ca/pasadena/chandler-cafe-/photos/) shows a low flat fascia, recessed windows, timber tables, orange umbrellas and planted bank. In the supplied walking video at 21:25–21:30 the receptacle has two openings, a curved rim behind it and a hedge by the tables.

B23 roof medians are about 4.2–4.3 m above the terrace along the west and 6.0–6.3 m farther east. The roof steps, upper porch cap, glazing sizes, door and fixture heights, plantings and furniture arrangement are fits to these returns and photographs. The model leaves the two stair landings and intersection open. Use `SCENES=browne AUDIT=1 node scripts/realism.mjs browne` to compare eye-level, overhead and night views and resample the paths. `LEAF_TRIALS=1 TIMING_ONLY=1` alternates additional hedge leaves off and on while keeping the opaque shrubs and camera turns identical.

### Public dining room

The [serving line on December 15, 2021](https://cdn7.localdatacdn.com/ca/pasadena/3396278/original/DjHJivoeNg.jpg) places the red beverage machine and coffee at the right of the island. The [May 28, 2024 close-up](https://cdn10.localdatacdn.com/ca/pasadena/3396278/original/0u373mpMDa.jpg) confirms the metal guards, sample dishes, recessed plate stacks and warmers. The [November 2024 ECCO welcome slides, page 7](https://ecco-group.org/docs/DAY_1_01_WELCOME.pdf#page=7) show the checkout rail, staggered tills, angled display, plants and open ceiling. The photo date is unknown. The [2023 self-guided tour, page 8](https://chats.caltech.edu/documents/24581/Caltech_Walking_Tour_2023.pdf#page=8) uses an older image of the seating area. It shows the low partition with vertical fins, steel and wood chairs, small frames, warm lamps and a green pier. [Caltech Dining](https://dining.caltech.edu/where-to-eat-) supports the station names. Screen layouts and dishes are illustrative.

The interior faces east. Convert room coordinates to campus coordinates with X = 164.66 − z and Z = 10.1 + x in metres. The doors align with the terrace at (158.66, 10.10) and the recessed north porch at (163.90, −5.22). These are model coordinates. The survey fixes the roof heights. Fitting the public rooms between the openings, a roughly 0.96 m counter, 0.75 m tables and 0.45 m seats are estimates. The paths between photo groups, spacing, number of tables, seating fabric, art and lamp levels are interpretations. The closed kitchen is a shallow backdrop.

Enter at `#browne-door` or `#browne-porch` with E, or start at `#inside-052`. The building card uses the same entrance. Sit with E at a free chair and step away to stand. Walk back through either pair of doors. Leaving with Escape returns to the entrance used. The terrace and north windows look onto the campus at the current time of day.

With `ROOM_TRIALS=browne TIMING_ONLY=1 node scripts/realism.mjs dining` the isolated browser build counts room constructions, turns past the windows by day and at night, makes ten return visits, crosses the plaza to Red Door and back, then jumps to Bechtel. Both dining rooms should build once while nearby. The check follows each geometry owned by Browne until its single disposal on leaving the district.

## Beckman Institute and the Gene Pool

Reviewed December 18, 2026. Use `#institute-pool` for the long view and `#gene-pool-bench` to sit on the south walk. Run the camera script with `SCENES=institute VISUAL_ONLY=1`. Add `AUDIT=1` to check campus paths, including 97 and 375–377.

- [Caltech's campus photographs](https://thisis.caltech.edu/community) and the [1989 project description](https://calteches.library.caltech.edu/3608/1/Beckman.pdf#page=13) identify the double helix. [Views published July 3, 2026](https://walkthroughthecity.com/2026/07/03/a-classic-for-all-ages/) show the stepped color bands, glassy surface, lamp spacing and limestone edge. The stepped pattern, 7.5 cm tile pitch, 38 cm optical depth and 16 opposing pairs of jets are estimates. The water outline follows the local map, straightened along its long axis.
- The supplied walk at 4:24–5:48 shows a broad level path, leaning pines, benches set into two hedge heights and a band of reddish paving. LA B23 canopy heights guided the trees. Individual trunk angles, timber sections, lamp heights and seat positions are estimates. Test both directions on both sides, including the standing space between each bench and the water.

### Galleries and flight clearance

The May 2024 NAIP aerial and LA B23 lidar cross sections show two raised gallery roofs with lower end bays. The central ridges reach roughly 22.5 m in the simulator datum, about 18.5 m above the adjoining walks. The simulated outer bays drop about 43 cm. Roof pitch and end transitions are fitted to the samples. Both the tiles and flight clearance use the same section.

The [architectural photographs](https://walkthroughthecity.com/2026/07/03/a-classic-for-all-ages/) show the two sets of eleven casements, shell, west bougainvillea and east wisteria. The walk near 5:08 confirms a green canopy over the pool approach. The west elevation keeps the photographed flowering season. Glazing depth, grooves, lettering, foliage density and [nighttime uplighting](https://www.admissions.caltech.edu/visit/message-from-the-dean) are estimates. The lighting uses stored falloff on the arches and piers. The existing dusk control fades it in.

With `SCENES=institute RIDES=1 VISUAL_ONLY=1`, the camera script rides the north and south stairs to the east doors and reverses back down. The `institute.json` log includes the start, intermediate landing, top, return and vertical flight stops at Beckman and Browne. Use these for geometry checks. Repeated pause-and-capture frames do not contribute to the timing comparison.

### Glanville Courtyard

Walk in from the west at `#glanville`. The [Institute's project log](https://beckmaninstitute.caltech.edu/courtyard-repair-and-renovation) records the reopening of the courtyard and fountain on October 23, 2026. It also reports further cleaning and installation of movable furniture and plants during the 2026–27 academic year. The model represents the open courtyard. Temporary access closures and the former raised planting beds are excluded.

- [The March 19 plan, pages 3–4](https://beckmaninstitute.caltech.edu/documents/34382/Beckman_Institute_-_Town_Hall_Presentation_-_03.19.2026.pdf#page=4) locates the drain rows, bands, rectangular panels and twenty inset diamonds. The pitch is fitted to the arcade spacing. The 1.85% crossfall is an estimate using LA B23 approach heights and the ground at the fountain. No as-built grading survey was available.
- Compare the west view with the [Public Art Archive](https://publicartarchive.org/art/The-Snub-Cube/e34192ca) and the close-up with [Caltech Magazine, summer 2019](https://magazine.caltech.edu/post/fountain-of-knowledge). The mapped water measures 2.92 × 2.89 m. A shared outline drives the water, blue tile, coping, map and collisions. The height of about 2.23 m, tile courses and rim width are photo estimates. Water runs down the fixed 38 faces of the granite. The glints use a generated sky and the basin reflects the surrounding building.
- Check the entire mapped loop (path 378) on the bike in both directions and the flanking staircase landings. The entry approach, close-ups, aerial and night view are included in the Institute camera sequence.

The [Institute's patio photo](https://beckmaninstitute.caltech.edu/public-space) and the March plan show an elevated glazed door, lanterns, a railed path along the wall and short stair flights. The west view is the closest fit to the opening, stair direction and three visible piers. The photograph is undated. The camera uses an estimated 44.4° vertical field of view. The number of risers, landing height, railing spacing and unpictured door details are estimates. The new concrete follows the plan even where the older patio photograph shows brick.

The ride log includes four covered patio visits in addition to the two courtyard staircases. At each western landing, cross the opposing short stair flights and check the ramp behind them. At each eastern landing, use either lane of the divided flight. The doorway marks the end of the public model here.

## Beckman Mall

The [2013 view of Baxter Hall](https://commons.wikimedia.org/wiki/File:Baxter_Hall_Caltech_2013.jpg), [Carol Chin’s November 14, 2025 dusk photos](https://www.carolchin.com/new-blog/2025/11/14/campus-architecture-caltech-at-night) and the supplied walk south from the auditorium show long concrete overhangs, repeating fluted recesses over folded wall bays, narrow dark frames and a warm wash across the upper walls. [Caltech’s 2026 commencement](https://www.caltech.edu/about/news/caltech-celebrates-graduates-at-132nd-commencement) confirms the open lawn. Temporary shade and event seating obscure some of the lower walls.

[Caltech’s June 1972 account](https://calteches.library.caltech.edu/2930/01/themonth.pdf) describes Robert Alexander’s biology building as an architectural counterpart to Baxter with three above-ground floors. Its 300 × 100 ft figure refers to the excavation.

The [LA B23 survey](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json) shows roof surfaces near 14.78 m above the simulator datum, parapet returns near 15.18 m, and a low extension at the west service drive near 5.2 m. The 13 solar rows on Baxter follow the sloped returns and gaps visible in the May 2024 NAIP tiles. Heights and plan limits are rounded. Panel subdivisions, equipment housings, ducts, lighting, soffit depth, window heights and the unphotographed backs are estimates. The overhang and service wing are separate from the wall footprint for flight.

Use `SCENES=mall MALL_FLIGHT=1 AUDIT=1 node scripts/realism.mjs mall` to check the crosswalk, both long fronts, reverse views, the two roofs, shadowed eaves, dusk and night. Fly across the low service roof, climb toward the high slab, then reverse. The script records the actual camera elevations in `mall-flight.json`.

### Baxter steps and crosswalk

Approach `#baxter-steps` from the lawn. The [Division of the Humanities and Social Sciences](https://www.hss.caltech.edu/) shows a pair of doors on the left facet, a tall glazed transom, narrow staggered modules, pale caps on the step walls and three lines of lettering on the low stone marker. The picture is undated. Compare with the November 2025 view after dark and the supplied walk around 6:55–7:26. The west building has lighter doors and shallower side lights.

B23 heights on the approach cluster near 1.99 m and rise toward 2.4 m at the landing. Three shallow risers, the 2.47 m landing, planter sizes, individual tile colours, limbs, seating and furniture locations are fitted estimates. The trees share their fork positions with the collision model. The two narrow side caps are usable seats. The entry stops at the exterior doors.

Set `MALL_RIDES=1` alongside `SCENES=mall` to walk and ride up to the doors, reverse over the treads and sit on the capped edge and path bench. See `mall-rides.json` for positions. This option can run alongside the flight check.

### From the Mall to San Pasqual Walk

The supplied walking footage at 7:51–8:28 shows raised planting at the end of the hall, a pale crosswalk and a darker path between the trees. The two large corner beds follow Facilities outlines. The small tree island at the fork is fitted between three mapped paths. Its curb, the position of the bin, the shade trees, and the colours and extent of the different paving surfaces are estimates.

B23 ground returns descend from about 1.3 m at the corner to 0.8 m at the crossing, then about 0.14 m at the east fork. The tree canopies hide parts of the surface. The slopes through the missing sections are interpolated. The two ponds stay level at separate heights. Polygon contacts cover both walls and soil so switching from flight to ground travel cannot strand a visitor in either planter.

`SCENES=ramo POND_RIDES=1 AUDIT=1 node scripts/realism.mjs pond-walk` records both rides, twelve mode changes and the campus path audit. Compare the bend, shade, trees, fork and juncture views in sequence. The ground checks include the San Pasqual path and both diagonals.

### The west pond stairwell

From `#biology-steps`, follow the steps west to the lower court, then up the other side. `#pond-walk` looks south along the Baxter approach. The [Caltech directions for room 24](https://www.its.caltech.edu/~squartz/detailed_directions.htm) show a tall central window, a wide eave and the low wall at the water. The image was last modified in December 2000. The description confirms double doors below. The silhouette and glazing use that historic view. Door finishes and trim are estimates.

The Facilities path polygons include two narrow opposing flights with an opening in the middle. B23 returns along the water drop from roughly 1.1 m on the west and 0.8 m on the east to −2.67 m in front of the doors. This replaces an earlier estimate of a single stair at the rear. The model fits 22 and 21 risers, with squared corners on the end walls. Riser counts, lighting, rails, wall details and the precise breaks in grade are estimates.

Use `POND_RIDES=1` to record both directions, a third-person descent and the return at eye height. The route includes the lower door but stops outside. Raw height flags on these three segments reflect the treads. Check rideability and both wheel contacts before interpreting a flagged gradient as a bad height.

### The lily ponds

[Caltech's Ramo page](https://auditoriums.caltech.edu/ramo-auditorium) looks west along the coping over dense rolled pads. The [spring 2025 magazine photograph](https://magazine.caltech.edu/post/kaleidoscope-vision) shows patches of open water reflecting the entrance. [The California Tech, January 13, 2026](https://tech.caltech.edu/2026/01/13/caltech-wildlife-the-pond-ecosystem/) describes both ponds and the summer blooms. The model approximates one warm-season planting. The clusters, colours, blossom count and water levels are estimates.

The B23 survey returns inside the west and east rectangles have medians of 1.25 and 0.76 m in scene coordinates, including foliage and other returns. Water sits 67 mm below each modelled rim, at 1.168 and 0.748 m respectively. The west water plane clears the interpolated grade at the top of the west flight. The east basin follows the footprint described below.

Run `SCENES=lilies LILY_TRIALS=both node scripts/realism.mjs lilies` to compare the same camera turn and 9.67 m walk with and without the extra reflection pass. The script records effective profiles and counts reflections on rendered frames after warm-up. High and Maximum reflect the nearby scene, fading out beyond 7 m and stopping at 14 m from the padded bounds. Low and Balanced retain the leaf meshes, filtered contact texture and rippled sky colour. Cameras below the surface skip the extra view.

### Ramo entrance and the eastern lily pond

Start at `#ramo-doors` and press E. The two recessed, angled doorways lead to Ramo. The canopy covers a pale central panel with a small service fitting. [Visit Pasadena](https://www.visitpasadena.com/directory/caltech-auditoriums/) shows the dark doors, lettered walls, notice frames and raised planter. The photo filename suggests May 26, 2023. The [2026 workshop directions](https://nexsci.caltech.edu/workshop/2026/proto.shtml) place the auditorium inside Baxter Hall. The [Keck Institute symposium gallery](https://www.kiss.caltech.edu/symposium/exploring-together-us-japan-space-collaboration-symposium/) for January 24, 2025 shows the eastern entrance and its lettering to the right on the rear wall. The western inscription sits to the left. Pulls, finish, tree shape, bin and fixtures are estimates.

B23 points below the eaves locate the central canopy about three metres east of the old plan's central fold. The local comparison fits 14 features of the façade, planter and canopy to the Pasadena image. The resulting camera estimate has about 4 pixels of root mean square error per image coordinate at 800 × 450. This measures agreement with the same points used for fitting. The other two angles use the Caltech photo of the sculpture and the magazine view above the water.

The supplied walk at 8:07–8:11 shows a broad crossing, a tree and a raised pool. B23 returns between 0.73 and 1.0 m end near x = −0.6 m on the west and x = 30.9 m on the east. The imported polygon reached almost six metres too far across the approach at one end and fell short at the other. The new 31.51 × 5.88 m estimate drives water, coping, map, ground travel and planting. The east wall is exposed as the cycleway descends. Three isolated returns between 1.55 and 2.21 m above datum support the position of the bronze. Its section, finish and reverse face are approximate.

Run `SCENES=ramo-doors RAMO_RIDES=1 POND_RIDES=1 AUDIT=1 node scripts/realism.mjs ramo-check` for the walk, flight landings, both stairs, cycleway and entrance checks. The audit samples imported path indices 41 and 515 after moving their shared junction clear of the pond. The remaining grade flags include real stairs.

### Inside Ramo Auditorium

Open `#inside-ramo` or walk through either recessed doorway. Follow the aisle, press E at a numbered seat and press E again or move to stand. Walk out through either rear portal to the pond plaza. Escape returns to the approach. The campus number is shared with Baxter, so `#inside-077` still opens Baxter.

The [public seating and stage page](https://auditoriums.caltech.edu/ramo-auditorium/ramo-stage-seating) and [numbered seating chart](https://events.caltech.edu/documents/6710/seating-chart-ramo-auditorium.pdf) show three banks, rows D through U, two aisles and a rear booth. The detailed drawing counts 371 positions. The [current venue page](https://auditoriums.caltech.edu/ramo-auditorium) lists 351 seats. We follow the numbered drawing including the uneven P row. This is a layout study. Current event capacity and the location of any removed seats remain unresolved.

- The [technical fact sheet](https://www.its.caltech.edu/~ope/techinfo/ramo-fact-sheet.shtml) describes a 60 by 73 foot interior and a four-inch lift to the stage. The stage opening is 32 by 13 feet. The [staging drawing](https://auditoriums.caltech.edu/documents/22758/ramo_staging.pdf) shows the curved lip and the [lighting plot](https://auditoriums.caltech.edu/documents/21598/Ramo-light-plot-2010.pdf) distinguishes the two lighting positions in front of the stage. The [rigging notes](https://auditoriums.caltech.edu/ramo-auditorium/ramo-projection-rigging) describe the burgundy traveler and black legs.
- Scaling the chart and section gives an estimated 0.493 m per chair, 0.844 m row pitch, 0.204 m rise and 1.26 m aisles. Each bank curves on a fitted radius of 21.4 m. The wing walls, speaker positions, booth windows, backstage masking and transitions from the lobby to the two rear portals are approximate. The model ends at the stage edge and excludes backstage circulation.
- Caltech's [rear side view](https://caltechsites-prod-assets.resources.caltech.edu/auditoriums/images/ramo-auditorium-interior.orig.cbf82a37.fill-933x525-c100.jpg) shows tan walls, wood arms, dark backs, red carpet, a white ceiling and a ghost light. That undated photograph guides the work-light scene. The folded cushions, fittings and light intensities are estimates. Integrated shading, shared chair shells and light pools keep the scene independent of live shadow maps.

Run `SCENES=auditorium AUDITORIUM_WALK=1 VISUAL_ONLY=1 node scripts/realism.mjs auditorium`. The two walks enter from the plaza, sit, descend, meet the apron and return to campus. For an earlier generic room omit `AUDITORIUM_WALK`. The camera file records optical centers, headings, pitch and vertical field of view. The arrival image follows the actual door each time. The seated positions and simulated landing heights have separate unit tests.

#### Southern sky projection

At the edge of the stage press E to show the sky for 9 PM Pacific on the simulated date. Walk back to a chair and sit to frame the screen. Adjust the date in the clock menu to compare seasons. The labelled stars use the existing Yale Bright Star Catalogue data, proper motion and Pasadena horizon transform. East is on the left. This flat chart plots compass bearing and geometric elevation down to the mathematical horizon, with a magnitude limit of 5.8. It omits terrain, skyglow, planets and the Moon.

The projection is a simulator activity. The venue's [projection notes](https://auditoriums.caltech.edu/ramo-auditorium/ramo-projection-rigging) give a matte screen up to 25 by 11 feet just behind the opening. The January 2025 [symposium](https://www.kiss.caltech.edu/symposium/exploring-together-us-japan-space-collaboration-symposium/) shows a projected backdrop, wooden lectern and microphone. The model moves the lectern toward the wing to keep the screen visible from the front seats. The stage returns to the work light on exit. Add `SCREEN=1` to the auditorium command for December, July, two seated desktop views and two portrait views. Use `ROOM_TRIALS=ramo` separately for the turn, repeated entry and eviction checks.

## South Houses along Olive Walk

Reviewed December 18, 2026 against the [July campus map](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf), Caltech's [breezeways and walkways](https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/breezeways-and-walkways) and *Walking Through Caltech*, approximately 15:10 to 16:22. The public walk connects Fleming and Ricketts. The photographs show both directions. Their capture dates and the recording date of the supplied video are unknown.

The two outer walls span 27.3 m in the Facilities plan. Eleven candidate shaft returns in B23 give a fitted pitch of 3.106 m for eight bays. The median absolute horizontal residual is about 0.10 m, with a maximum of 0.38 m. The return points are sparse. The model fits the roof ridge at about 6.94 m above the local datum and the eaves near 5.9 m. In contrast, the 2.96 m springing height above the building base, intersecting elliptical profiles, capital carvings, flagstone sizes and lanterns are photo estimates. The timber bench is movable furniture. Its placement on the garden side leaves the openings clear.

At `#cloister` look east from the Fleming end. Use `#cloister-bench` and E to sit facing the arcades. For repeatable comparisons use `SCENES=olive OLIVE_RIDES=1 VISUAL_ONLY=1 AUDIT=1 node scripts/realism.mjs olive`. The browser tests the walk and both wheels through the eight openings, two actual rides, the seated camera and standing up. The camera file includes a fit to the shaft bases and capitals on the filming site. The fit constrains perspective, with remaining differences in terrain, season and vegetation.

### Fleming and Ricketts entrances

The front walls, sign layouts and lights follow Caltech Housing's [Fleming](https://caltechsites-prod-assets.resources.caltech.edu/housing70/images/UG_Fleming.2e16d0ba.fill-990x556-c100.jpg) and [Ricketts](https://caltechsites-prod-assets.resources.caltech.edu/housing70/images/UG_Ricketts.2e16d0ba.fill-990x556-c100.jpg) photographs, viewed December 18, 2026. Neither image supplies a capture date. See also the [South Houses rehabilitation](https://www.wje.com/assets/pdfs/projects/Caltech_South_Undergraduate_Houses.pdf). In *Walking Through Caltech* at 15:16, 15:47, 15:52, 16:16 and 16:28, the walk passes two different panelled doors, a timber gallery, a pair of narrow openings and a right turn to the bike racks.

The notches in Facilities paths 1710 and 1711 establish the lateral openings of about 1.83 m and the east turn. B23 gives low roof samples at 2.14 and 2.05 m in scene coordinates near z=107, with an upper ridge near 7.07 m at the east end. The timber spacing, grille work, carvings, arch profiles, lane furniture, bulb brightness and exact grades are estimated. The common rooms remain representative. Only the covered public routes are reconstructed here.

Start at `#ricketts-east` for the timber ceiling and twin arches or `#ricketts-arcade` for the turn beside the bike racks. The Olive Walk browser run above now checks three house doors and the return from each, both narrow arches, the six realigned public path segments and the eastbound ride around the racks.

### Olive Walk by Fleming

[Fleming House](https://fleming.caltech.edu/fleming-house) locates its cannon on Olive Walk. A [January 29, 2024 photograph](https://swt.org/hssb/2024-0129-JPL/1-caltech/20240129-067.jpg), the Housing view above and the west approach in *Walking Through Caltech* at about 14:56 show the landmark in front of the entrance. Comparing B23 points with the wheel silhouettes and portal gives a scene position near (197.71, 97.81). Wheel diameter about 1.41 m, yaw, surface finishes and smaller details are model estimates. The chain follows the apron in these views. Its exact placement may change.

Use `#fleming-cannon` to approach. E by the wheels opens the existing game. Its delivery marker remains on the main walk. For the fitted camera, movement samples and overhang check use `SCENES=olive-front VISUAL_ONLY=1 OLIVE_FRONT_RIDES=1 AUDIT=1 node scripts/realism.mjs olive-front`. The browser approaches the high end sideways, descends, walks past the wheels, opens and closes the challenge and rides along the walk. Omit `OLIVE_FRONT_RIDES` for comparisons with older versions.

### The two rows of olives

The [2026 campus gathering](https://ion.caltech.edu/past-highlights/president-rosenbaum-celebrates-the-caltech-community), the January photograph above, the supplied walking tour on page 10 and *Walking Through Caltech* at 14:52–15:06 and 19:21–20:05 show two staggered lines of olives. B23 returns and Facilities raised planters 47–59 and 67 guide the stems and soil heights. These indices refer to the checked-in surface array. North beds have red brick edges, south beds have light coping, and the western bed at Page clears the stair landing. The tall return at the east end may belong to an adjacent canopy. Individual forks, lean, pruning, fan palms, lantern proportions and planting densities are estimated. Event banners and temporary signs are omitted.

At `#page-bench`, press E beside the notices, turn toward the board, then stand. The seated camera seeks the open side and the tail folds along the seat. Nearby building cards and labels return when standing. To test all eight arcade openings, the approaches to Fleming and Ricketts and both benches together, use the command above with `OLIVE_RIDES=1` as well.

### Page and Lloyd on Olive Walk

The July 2026 map above and the [Housing directory](https://housing.caltech.edu/undergrads/undergrad-houses-and-residences) identify the two wings. The supplied video shows the bulletin cases from both directions at 14:59 and 20:02. At 19:39–20:00 it shows an ivy-covered terrace, a low wall with a timber noticeboard, a white-faced clock, recessed lights, round columns and a recycling station. These frames guided the colors and spacing. The screen pattern, open passage and stair rail also appear in [The New Student Houses](https://calteches.library.caltech.edu/2018/1/houses.pdf), *Engineering and Science*, October 1960, pages 29–31. That historical photograph does not establish the present furnishings.

The estimated roof spans 45.46 m. B23 points across the join give a median height of 2.99 m above the scene datum, with the outer coping near 3.2–3.3 m. The two sections share a flat seam. Facilities path 1782 and raised planter 67 constrain the approach. Soffit thickness, actual stair and railing dimensions, post locations, the letter boxes behind the screen, door hardware and light levels are estimates. The notices use abstract paper layouts. The hands use the simulator's Pasadena time. Both residential interiors remain representative common rooms.

Try `#porch-clock`, `#page-landing`, `#lloyd-entry` and `#page-bench`. Walk forward from the Page approach and turn right at the top. Use E or the building card at either door. Both return to the same threshold. The card remains available as a map shortcut farther away.

Run `SCENES=north-porch VISUAL_ONLY=1 NORTH_PORCH_RIDES=1 AUDIT=1 node scripts/realism.mjs north-porch` for fixed views, false-entry checks, both entry methods, a bike ascent and descent and the path under the clock. Add `OLIVE_RIDES=1 OLIVE_FRONT_RIDES=1` for adjacent routes. For a visual baseline without the new links, omit all three ride options.
