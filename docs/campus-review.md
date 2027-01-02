# Caltech Explorer campus review

The review used a local before-and-after gallery and a table of campus outlines. Those snapshots and the downloaded reference photos stay outside the repository and web build. The source links and survey scripts below provide the underlying references.

## What changed

The simulator builds a campus in metres from map polygons, terrain samples and hand-authored landmarks. The Vite app renders it with Three.js. The same scene now supplies a spatial index for physical props, a separate set of stair supports, and oriented obstacles with vertical limits. Walking, cycling and camera clearance use those queries. Campus data, meshes, astronomical positions and conversations run locally.

| Add to the local URL | Try this |
| --- | --- |
| `#beckman-institute` | Ride the two courtyard stairs. Turn on the landing, try the side rails and back out. |
| `#steele-alley` | Ride east along the lane between Steele, the substation and Jorgensen toward the parking area. |
| `#holliston-signs` | Inspect the paired blades for San Pasqual Street and Holliston Avenue. |
| `#building-083` and `#building-084` | Approach Facilities or HR on foot or by bike. Walk up the steps and compare the card with the door prompt. |
| `#red-door` | Walk to the red portal, press E and turn around inside to see the exit. |
| `#inside-051` and `#inside-052` | Compare the Red Door espresso island and an earlier Browne serving area. |
| `#at=167.12,-289.46,1.57,0,0,0,first` | Climb four steps to the [Avery Library](avery-library.md) door, enter and look back across the court. |
| `#olive-bench` | Press E to sit. Press E again or start moving to stand up. |
| `#mall` | Walk up to a student and press T. Ride into a pedestrian at speed to see the recovery. |
| `#north-field` | Walk past the Wilson entrance and the stands. Check that the rails stop both walkers and cyclists. |
| `#north-field-air` | Compare the courts, pool, diamonds and roofs from above. Turn southwest to see Tournament Park beyond the walking boundary. |
| `#stargazing` | Look north over campus. Use the clock to change the observing time or switch to Pasadena skyglow. |

Try directions to Braun Gym in a cart from either side of North Field. Park before the bike racks and check that the remaining walking segment still leads to the selected door. A clear direct approach can take a nearby cart closer. This check is independent of the race gates.

The bike samples both tire positions and the rider in steps of at most 12 cm. The tuning allows 24 cm rises and short open drops up to 65 cm. Larger ledges and rails block travel. Individual wheels settle under gravity. Above 6 m/s, direct bike impacts knock down a student for a four-second fall and recovery. The shared seat list includes 132 outdoor positions on benches, chairs and stands. Indoor chairs have separate, room-specific positions. These are gameplay choices. The terrain correction keeps the surveyed endpoints and estimates the intervening pavement.

## Exterior coverage

The initial December 18 survey below predates the removal and combination of several mapped shapes. See [the count reconciliation](campus-coverage.md#why-the-counts-differ) for the current inventory.

The [2026 directory](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf), [Facilities maps](https://fpdc.caltech.edu/maps-and-facts) and [campus GIS](https://arcgis.facilities.caltech.edu/Server/rest/services/Hosted/Sara_Building_Info/FeatureServer/0) define the review area.

- Of 887 source footprints, the comparison covers 201 campus outlines. They include 174 with 130 building codes, 22 outlines for the 21 Catalina numbers and five additional unnumbered outlines. The remaining 686 provide surrounding context.
- The outline count includes the open Merkin courtyard, the landscaped Broad substation site and the two outlines modeled together as Broad Café. It is not a count of separate buildings. Underground destinations have no new surface structures.
- The Facilities index links 124 of 151 codes to 98 distinct photos. All 21 Catalina numbers share a reference. Photos can depict a parent property, show an interior or predate the current building. The capture year is often unknown. Before and after renders use matching cameras. Reference photos have their own angles and occlusions.
- The review marks 57 outlines for targeted changes, including 52 changes to the model wall height parameter. Other outlines keep existing geometry and benefit from shared material, lighting, roof and visibility corrections. The gallery records which details remain estimates. It does not certify all four faces of each building.
- The survey processed 5,346,073 [USGS LA B23 LiDAR points](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json) from 183 tiles. Of the 201 outlines, 198 had enough data to estimate a dominant high return. The method samples inside an inset polygon, rejects returns within two metres of nearby classified ground, and measures the concentration in a band around the peak. This can pick up trees, solar arrays or mechanical equipment. We compared sectional samples before adjusting heights. The gallery expresses returns relative to each model base and the scene datum of 231.98 m.
- Run `uv run scripts/facade_references.py` and `uv run scripts/roof_survey.py` from the repository root to refresh the source tables and photo sheets. These optional preparation tools download uncached public data and use OpenCV, Pillow, laspy, NumPy and Shapely. The original comparisons are snapshots of this checkout. Refreshing reference data does not replace the renders.

| Area | Evidence and decision |
| --- | --- |
| Catalina | Apartment decks sit near 8.4 m, below a pitched perimeter. The [Housing gallery](https://housing.caltech.edu/grads/lottery-properties) and [property plan](https://housing.caltech.edu/documents/21153/Catalina_Property_Map.pdf) inform three levels of covered walks, stairs, street numbers and recreation patios. See the [measurements and uncertainties](realism.md#catalina-graduate-housing). |
| Beckman Auditorium | The [walking tour, stop 20](https://chats.caltech.edu/documents/24581/Caltech_Walking_Tour_2023.pdf) describes 32 tapering shafts. The [venue photos](https://auditoriums.caltech.edu/beckman-auditorium) and local footage show two openings per bay, a tall Mall entrance and low [ticket windows on the west](https://events.caltech.edu/contact/tickets). The B23 fit gives a roof fall of 0.33 m per metre and a peak 17.85 m above the apron. The [1964 account, p. 107](https://campuspubs.library.caltech.edu/2284/1/1964.pdf#page=107) supplies the 11 ft mast and 14 in spheres. The exact flare, pavement bands, lamp spacing, glazing widths and east service doors remain estimates. |
| Hameetman | Two roof levels, less prominent panel joints, a projecting red entrance and red café parasols follow the [exterior and interior photos](https://fpdc.caltech.edu/capital-projects/recent-past-projects/hameetman-center). The counter, coffee equipment and shelving are interpretations of public views. |
| Browne | The [wayfinding study, page 9](https://fpdc.caltech.edu/documents/27670/2024_Caltech_Wayfinding_-_Exterior_Signage.pdf#page=9) shows pale stucco, small wall lettering and the glazed portal. The simplified terrace doors extend that pattern. The [Chandler image](https://www.caltech.edu/map/landmark_ajax/314/campus/details) supports the older counter and stool arrangement. Current circulation and private rooms are unknown. |
| Wilson Avenue | Six recessed cooling wells, the projecting roof and gray and clay-colored panels follow [Caltech’s January 2023 account](https://www.caltech.edu/about/news/caltech-replaces-cooling-towers) and [Layton’s views](https://www.laytonconstruction.com/portfolio/higher-education/california-institute-of-technology-central-utility-plant/). The same views and the [east elevation](https://galvanizeit.org/project-gallery/caltech-cooling-tower-renovation) show Braun’s service façades. Roof heights and well spacing use LA B23. The rail, planting, solar frames and panel joints are estimates. |
| Caltech Hall | The [Library study guide](https://library.caltech.edu/locations/study) documents twenty tables for forty people in the south classroom. Eleven chairs open directly onto the aisle in this arrangement. The other rows are visible, and the tables can move in the real room. |
| Braun and Brown | The [Braun stands](https://gocaltech.com/images/2025/1/27/IMG_4610ed.JPG) have two stair aisles between three banks of seats. In the model seven estimated treads give access to the ends of the upper rows. The [Brown Gym photo](https://dbukjj6eu5tsf.cloudfront.net/gocaltech.com/images/2024/3/30/MTN_5024_MHIT6.JPG) shows two orange door pairs beside the mats. Their positions are estimates. The video cuts between the two buildings, so the simulator keeps separate visits. |
| Sports and parking | Brown Gym has a low wing and a curved hall. Braun has five glazed arches. Wilson and Holliston have separate deck and photovoltaic heights. Portal positions use mapped driveways. Garages remain exterior models. |
| Research and service | Corrections include Parsons–Gates, both Bridge wings, South Mudd, Braun Labs, Morrisroe’s split roof and folded cladding, central plant service runs and low utility enclosures. The [Ginsburg project](https://fpdc.caltech.edu/capital-projects/current-projects/ginsburg-cqpm) is newer than B23, so its project-specific facade takes precedence. |
| Street signs | The paired perpendicular blades follow the mapped road axes and [Pasadena’s post-extension detail](https://www.cityofpasadena.net/public-works/wp-content/uploads/sites/29/S-718-STOP-SIGN-POST-EXTENSION-FOR-STREET-NAME-SIGNS-INSTALLATION.pdf). Dimensions, green finish and post offsets are estimates. |

## Beyond the campus edge

The [Pasadena survey](pasadena.md) separates individually modeled landmarks on South Lake and at City Hall from estimated distant roofs and trees. This scenery adds no campus entrances, destinations or route data.

## Tools and reference choices

[Microsoft Flight Simulator’s world update](https://www.flightsimulator.com/september-24th-2020-development-update/) combines regional elevation, photogrammetry and building families. Here the equivalent workflow combines public elevation, measured footprints, reusable facade rules and manually checked exceptions. AI-assisted review helped find conflicting evidence. No synthetic pixels were treated as measurements. [Google’s Earth guidelines](https://about.google/brand-resource-center/products-and-services/geo-guidelines/) exclude using its output to reconstruct models. The [Map Tiles policies](https://developers.google.com/maps/documentation/tile/policies) also restrict extracting or storing geometry for offline use. This build needs no Google key or external tiles.

[Rapier’s character controller](https://rapier.rs/docs/user_guides/javascript/character_controller/) distinguishes permissible steps, slope handling and ground contact. The simulator uses those distinctions with its own stair geometry and wheel probes. [Cesium’s level-of-detail approach](https://cesium.com/why-cesium/3d-tiles/3d-tiles-essentials/) informed the review of which distant details should disappear. Small trim may be culled, while roof surfaces and wall sheets remain continuous. Changes to the shadow lookup and tile filtering address the moving lines.

## Sky and verification

The clock uses Pacific civil time, including daylight saving transitions. The sky uses the [Yale Bright Star Catalogue](https://github.com/brettonw/YaleBrightStarCatalog) with proper motions and color indices, [Astronomy Engine](https://github.com/cosinekitty/astronomy) and NOAA solar equations. It renders five naked-eye planets, the Moon, up to 8,404 catalog stars and 21 optional constellation figures. Clouds, atmospheric extinction, moon glare and city glow approximate observing conditions. The visibility estimate does not use a live weather feed.

Run `uv run scripts/check_sky.py` to repeat the [Astropy](https://docs.astropy.org/en/stable/coordinates/) comparison. Across four seasonal timestamps in 2025, the largest difference for 16,420 above-horizon star samples was 0.00605°. The Sun, Moon and planets differed by at most 0.00612°, 0.00137° and 0.00398° respectively. These are unrefracted direction comparisons, separate from the rendered effects.

On December 18, 2026, the build at `e530428` passed 297 unit tests across 42 files, the production build and 10 Chrome scenarios. The browser suite includes the Light Tree to stargazing transition, repeat flyovers, Shift+2, interior search, bench interaction and Red Door entry. Mobile cases used emulated touchscreens in portrait and landscape. Run `npm test`, `npm run build` and `npm run e2e` with Node 24. For a system Chrome installation set `CHROME_PATH` to the executable.

A separate Chromium check included actual scene furniture, trees and parked carts. All 169 arrival headings fit a bike. A metre-grid connectivity check reached all 168 public arrivals on foot and by bike. The private terrace is checked separately. Connectivity leaves individual turns and steering angles to route tests.

Three local Chrome comparisons per build at 1200 × 740 gave median starts of 4.360 s before and 4.373 s after. On both the reflecting-pool bike route and the Browne terrace camera rotation, the 95th percentile frame interval stayed at or below 16.8 ms. This is a short, refresh-limited desktop check. The production JavaScript bundle still triggers Vite’s size warning.

## Suggested next work

1. Check the short scenery overlaps along the Browne terrace and adjacent furniture. A preliminary route scan found 31 centerlines with localized overlaps below the existing two-metre threshold. Verify the Young and Munger grades before changing them.
2. Collect dated, permission-cleared street-level views of small service buildings, Catalina entrances, the west Browne doors and the current dining hall. Pair each with a fixed camera in the local gallery. For new surveys with overlapping photographs, [COLMAP](https://colmap.github.io/) can help recover camera positions.
3. Add an optional accessible route planner with stairs, curb drops and covered passages marked. Test on physical phones, including low-power devices.
4. Offer a “what’s up tonight” view with rising and setting times and a small angular-distance tool. Keep it separate from the unobstructed default view.
