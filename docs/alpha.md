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

## Public spaces and evidence

Reviewed December 20, 2026 against the [July 16 campus directory](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf) and [Facilities map](https://fpdc.caltech.edu/documents/36041/2026_AiM_Map.pdf). These establish names and relative locations. Linked photos and private tour frames are comparison material only. None are textures in the app. A review date describes when a page was read. It does not establish when a photo was taken.

### Hameetman Center and Red Door · #red-door and #inside-051

The [project record](https://fpdc.caltech.edu/capital-projects/recent-past-projects/hameetman-center), [Pankow photos](https://www.pankow.com/projects/project-three-sng7y-kn4sc-x26nh-jlg7h), [current dining listing](https://dining.caltech.edu/where-to-eat-) and [2019 equipment article](https://www.fermag.com/articles/9373-inside-caltechs-ventless-red-door-marketplace/) describe the replacement for Winnett. The reported 262 square feet and three counters describe the service island. The larger public room includes retail shelving, circulation and seating. The private walk around 20:45–21:11 establishes the direction of the terrace view and the orange canopy rhythm. Its recording date is uncertain.

Follow the queue to the side register and pastry case. Order an espresso, watch the preparation and walk to the long counter to collect it. Register placement follows the supplied correction. Equipment spacing and the pickup animation are estimates. Daylight on the furniture uses the window spacing. The east glass samples a procedurally drawn reflection of the terrace with parallax, so looking across several panes does not require rendering the campus again. Thin rainscreen joints fade with distance. Umbrella transmission, tint and surface roughness are visual estimates.

### Beckman Auditorium · #inside-091

The [stage section](https://auditoriums.caltech.edu/beckman-auditorium/beckman-stage-seating) gives a 16-inch rise, 43 × 17 ft opening, 24 ft center depth and 8 ft side depth. The [projection specifications](https://auditoriums.caltech.edu/beckman-auditorium/beckman-projection-rigging) give a 30 × 15 ft screen and 60 and 90 ft throws. The model follows the [numbered seating chart](https://auditoriums.caltech.edu/documents/30837/seating-chart-beckman-auditorium.pdf) and [house capacity](https://auditoriums.caltech.edu/beckman-auditorium). There are 836 seats on the floor and 300 above. Rows wrap around four aisles, with rear gaps and a console. The rake, pitch, arc radii and fabric colors are estimates. The balcony is visible only until its approach can be verified. The folded canopy uses 2,880 triangles in place of 10,368 overlapping triangles.

### Beckman Institute and Sherman Fairchild Library · #inside-074 and #inside-043

The separate [Institute auditorium](https://beckmaninstitute.caltech.edu/public-space) has a 206-seat capacity, a tiled display and chalkboards. The [lecture hall photographs](https://filming.caltech.edu/photos/indoor-spaces-at-caltech/lecture-halls-and-auditoriums) guide the wood and seat finishes. Ten curved rows are an estimate. The library uses [library information](https://library.caltech.edu/locations/sfl) and [reading room photographs](https://filming.caltech.edu/photos/indoor-spaces-at-caltech/libraries-and-reading-rooms) for the cove lighting and furniture. The chair gap was checked for movement. Other floors remain outside this reconstruction.

### Cahill, Browne and Braun

- [Hathaway Dinwiddie](https://www.hathawaydinwiddie.com/project/caltech-cahill-center-for-astronomy-and-astrophysics/) (2018 upload) and [Plus Sum](https://www.plus-sum.com/antecedent-caltech) (undated) show daylight through the grating at the Cahill stair. The return uses a repeated grille. The 13 rises to the first landing, 167 mm rise and 293 mm tread remain estimates.
- The [2021 Browne serving line](https://cdn7.localdatacdn.com/ca/pasadena/3396278/original/DjHJivoeNg.jpg) and [2024 trays](https://cdn10.localdatacdn.com/ca/pasadena/3396278/original/0u373mpMDa.jpg) guide the dispenser finish, taps and hot line. Furniture clearances and nozzle spacing are estimated. Red Door ordering is independent of this room.
- [Braun Gymnasium](https://gocaltech.com/facilities/braun-gymnasium/1) and [December 2, 2026 game coverage](https://gocaltech.com/news/2026/12/2/womens-basketball-phaychanpheng-scores-19-against-chapman.aspx) show backboards and supports. Bracing and net knots are estimates. In practice the two upper clocks show the number of shots remaining, a game convention. They stay dark outside practice. Set `GYM_WALK=1` when capturing `braun` to include the interactive check.

### The San Gabriel Valley from Caltech Hall and in flight

Checked December 20, 2026 against the [north study view](https://library.caltech.edu/locations/caltech-hall), [study spaces](https://library.caltech.edu/locations/study) and [student handbook](https://orientation.caltech.edu/documents/34671/2026_New_Student_Handbook.pdf#page=21). The old haze ended at a hard rectangular seam. The existing elevation mesh now carries a continuous transition between developed blocks and slopes. The [USGS 2025 surface fractions](https://www.usgs.gov/centers/eros/science/usgs-eros-archive-land-cover-annual-nlcd-collection-1-fractional-impervious) measure the area occupied by impervious surfaces including roads. They do not identify individual buildings. The skyline, tree mix and night lights are illustrative. Distant residential lots still repeat in the band just outside the playable area.

`uv run scripts/valley.py` reads the public-domain [collection 1.2](https://doi.org/10.5066/P14D8CJB) using MRLC WCS and caches the raw GeoTIFF under `.cache`. The shipped field contains two four-bit fractions per byte in 256 × 256 north-first cells across about 15.36 km. The 32 KiB file is bundled locally and feeds one mipmapped texture. A single additional static draw provides foreground silhouettes in front of the terrain. No photo pixels, address data or new online dependencies are used. The playable surface and collision remain unchanged.

### Camera checks

Run these from the project root in a fresh shell. Use the same scene name and a distinct output directory with `ROOT=.cache/realism/reference` to capture a baseline. Each output contains the camera positions. The arrival view follows the room's spawn when that changes.

```sh
for scene in terrace cafe counter public-rooms cahill browne braun hall horizon
do
  VISUAL_ONLY=1 SCENES="$scene" node scripts/realism.mjs "review-$scene"
done
```
