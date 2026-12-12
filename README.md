# Caltech Campus Simulator

A browser-based, stylized model of Caltech in Pasadena, built with three.js WebGLRenderer and Vite. Fly north over the reflecting pool, visit 22 tour stops, replay three earthquakes or try five campus challenges. All assets and simulation data load locally.

[View the playtest screenshots](docs/)

## Run

Use Node 24. Run `npm install` and `npm run dev`, then open the displayed URL. For static hosting, serve the contents of `npm run build`’s `dist/` over HTTP. The Vite base is relative. The manual Pages workflow requires Pages configured for GitHub Actions. Check the visibility of the resulting site before deploying.

## Controls

| Input | Action |
| --- | --- |
| WASD, Shift | Move, travel faster |
| Drag or click, mouse, arrow keys | Look around. Escape releases the pointer |
| 1, 2, 3 | Walk, fly as a beaver, bike |
| Space / C | Climb / descend in flight |
| M / L | Map with jump points / toggle labels |
| H / Esc | Controls / menu or end game |

Touch controls appear on touch devices. The clock starts in the afternoon on the Pasadena date for visibility. Select **Live** for the current time, or choose a preset and time speed. Use the music button to start the original synthesized score. Low quality lowers render resolution and disables shadows. The scene uses instanced vegetation, merged building geometry by district and one shadow light.

**Games** includes a pre-sunrise Fleming cart hunt, a Rose Bowl XOR wiring puzzle, three Ditch Day stacks, a GALCIT flight experiment and Quantum Hoops at Braun Gym. In the gym, shoot using Space or the button when the marker crosses the orange band. Rocket presets and the gym interior are artistic interpretations.

## Data and limits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived campus database in `public/data/campus.json` is shared under ODbL. The script tries Overpass, then the [OSM map API](https://wiki.openstreetmap.org/wiki/API_v0.6). This snapshot used the map API. Bounds cover Del Mar and California boulevards, with nearby streets for context. Origin is 34.1377° N, 118.1253° W. Positive x points east, y up and negative z north.
- [LA County LARIAC6 building outlines, 2020](https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/Countywide_Building_Outlines_(2020)/FeatureServer) supplement footprints and heights. Each building records its height source. Missing measurements use storey counts or estimates. Recent construction including Ginsburg was checked against the [Caltech campus map](https://www.caltech.edu/map/campus). Facades, roofs, planted trees and details are approximate. Most buildings are exterior models.
- [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) including USGS elevation data, sampled at 10 m near campus and 200 m across a 60 km square. Grid spacing can be finer than the underlying data. The surrounding neighborhood is simplified.
- [NOAA solar calculator](https://gml.noaa.gov/grad/solcalc/) for solar geometry, refraction and sunrise. [Yale Bright Star Catalogue, 5th edition](https://github.com/brettonw/YaleBrightStarCatalog) via Bretton Wade’s conversion, to visual magnitude 6. Approximate lunar orbit and Sun-facing illumination. Apparent sizes are enlarged.
- [Southern California Seismic Network](https://doi.org/10.7914/SN/CI), Caltech and USGS, via [SCEDC FDSN](https://service.scedc.caltech.edu/). Event locations and magnitudes from USGS [Hector Mine](https://earthquake.usgs.gov/earthquakes/eventpage/ci9108652), [Parkfield](https://earthquake.usgs.gov/earthquakes/eventpage/nc30228270) and [Yucaipa](https://earthquake.usgs.gov/earthquakes/eventpage/ci14155260). CI.PAS HL channels end in October 2006, before the suggested 2008, 2014 and 2019 events. ObsPy removes the response using 0.08/0.16/18/22 Hz prefilter corners, then resamples 80 Hz data to 50 Hz. Each 40 s clip starts seven seconds before the filtered peak vector acceleration. Columns are east, north, vertical displacement in m, then acceleration in m/s² in the same order. Gain magnifies camera motion. These clips do not model structural damage or local soil response.
- [Caltech walking tour](https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf), campus map, Caltech Athletics and Wikipedia. Individual sources are linked in `public/data/landmarks.json` and the game introductions. Manrope is distributed under the SIL Open Font License. No web images are used.

## Verification and updates

Run `npm test`, `npm run build`, `npx playwright install chromium` and `npm run e2e`. To use an installed Chromium, set `CHROME_PATH`. Playwright writes screenshots to `test-results/`. CI uploads these as a workflow artifact.

The checked-in JSON is ready to use. To refresh it, install `scripts/requirements.txt` in a Python virtual environment. From the repository root run `python scripts/NAME.py` for each of campus, terrain, stars, quakes and landmarks. Downloads are cached in `.cache/`. Recheck the hand-tuned tour arrivals and landmarks after a data refresh.
