# Pasadena from campus

Reviewed December 31, 2026. Fly along the western edge of the map and look across South Lake toward the civic district. The distant buildings are scenery. They add no destinations, entrances or collision surfaces. See [campus exteriors](exteriors.md) for the nearer streets.

## Repeat the views

Append a fragment to a local preview URL. Keep the viewport, preset, weather, clock and zoom constant between captures. Use a narrow field of view in photo mode to inspect the distant roofs, then fly along the western boundary at normal zoom.

| View | Fragment | Check |
| --- | --- | --- |
| Across South Lake | `#at=-486,-465,-1.574,-0.251,85,1` | Two long blocks with white fins in front of the taller stepped tower. |
| Civic district | `#at=-466,-422,-1.071,-0.047,99,1` | Look over the east arcade toward the tower. At night the lantern and piers should still be distinct from the dark roof. |
| Rio Hondo plain | `#at=-278,421,2.937,-0.021,144,1` | The middle distance slopes gently. Check for spurious narrow peaks or bright streaks at night. |

## What the sources establish

- **Pasarroyo.** The [August 2020 city report](https://www.cityofpasadena.net/commissions/wp-content/uploads/sites/31/2020-08-11-Design-Commission-5A-251-S-Lake-Ave-Staff-Report.pdf) and the [property gallery](https://pasarroyo.com/) distinguish 201, 225 and 251 South Lake. Compare the vertical fins, recessed glazing and stepped corners. In the LA B23 survey the main roofs stand about 37.5, 51 and 40.5 m above local grade respectively. Small rooftop equipment, bay spacing, plaza surfaces and colors are estimates.
- **City Hall.** The [city description](https://www.cityofpasadena.net/about-pasadena/city-hall/) gives the 206 ft height. The [Historic American Buildings Survey](https://www.loc.gov/item/ca1300/) documents the original structure. The current shape uses the county outlines and a local lidar check. The main tower return was about 62.6 m above grade and the four smaller cupolas about 31.5 m. The [2024 annual report](https://www.cityofpasadena.net/city-manager/wp-content/uploads/sites/2/Annual-Report-2024.pdf#page=4) informed the placement of the warm highlights. Their brightness is illustrative.
- **Southern horizon.** Two elevation checks on the Rio Hondo plain disagreed with high spikes and a deep pit in the regional grid. Compare the [National Map point query](https://apps.nationalmap.gov/epqs/) with the [USGS 1 m elevation raster](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_LosAngeles_B23/TIFF/USGS_1M_11_x39y377_CA_LosAngeles_B23.tif). In `scripts/terrain.py`, each corrected 200 m grid point uses a median over an 11 m square. The replacement affects 100 regional samples, outside the playable terrain.

## How the background works

`uv run scripts/pasadena.py` downloads uncached [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) returns from [LA B23](https://usgs-lidar-public.s3.amazonaws.com/CA_LosAngeles_1_B23/ept.json) and rebuilds both data files. Use the project root. Check the generated diff before keeping it.

- `src/world/pasadena.png` assigns each 4 m grid cell one estimated class of land cover. The choices are hard ground, low vegetation, canopy and roof. The classifier uses return height, intensity, multiple echoes and neighboring cells. A bright surface or a tree near a roof can confuse it. The file contains no aerial pixels. With a slow or missing texture, `src/world/city/districtBlocks.js` leaves the coarse land cover visible.
- `scripts/pasadena_skyline.py` generates `src/world/skyline.bin`. It supplies distant masses and representative trees outside existing footprints. A mass can cover several roofs. These shapes cannot establish an address or the outline of an individual property.
- `src/world/city/valleyJoin.js` matches the detailed perimeter to the regional mesh. The night shader in `src/world/city/valley.js` places smaller points of light in world coordinates. Their positions are illustrative.

Run `npm test -- tests/{pasadena,pasadenaSkyline,skylineVisibility,officeCourt,valley,valleyJoin}.test.js`. In the survey environment also check `scripts/test_pasadena.py` and `scripts/test_terrain.py`. For a visual check, delay the classification image, try a missing image and repeat with a normal load. Turn the camera far enough to move both towers off screen and back. Check that no roof disappears in the main view or a reflection.
