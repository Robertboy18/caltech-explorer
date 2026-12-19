# Caltech interiors and photograph guide

Press **I** or choose **Settings → Building interiors**. Select **Buildings with interior photos** and try `spiral stair`, `Gutenberg`, `Fairchild` or `19`. Open a room and select its photo count to compare it with the original sources. The photo button on a map card works before entry. In a furnished room, approach a seat and press **E**. Walk to stand up. Use the marked exit or **Esc** to leave.

The simulator draws the geometry, materials, signs and lighting locally. Opening a photo, source or map takes you to the publisher in another tab and requires a connection. No photos, map tiles or Google models ship with the campus. The scenes depict individual spaces. Simulated entry says nothing about real access.

## What to look for

| Link fragment | Room | Features to compare |
|---|---|---|
| `#inside-016` | [Annenberg Treehouse][study] | White spiral stair, colored posts, slatted ceiling and campus view |
| `#inside-019` | [Resnick lounge][study] | Timber diagonals, clustered pendants, leather seats and two walls of glass |
| `#inside-021` | [Gutenberg Library, South Mudd][study] | Globes, conference table and library shelves |
| `#inside-026` | [Gates Annex Library][libraries] | Full-height shelving, ladder, leather sofas and reading lamps |
| `#inside-037` | [Linde Hall][study] | Green patterned corner, low seating and blue partition |
| `#inside-040` | [Dabney Hall east wing][lecture] | Timber trusses, paneled walls, suspended lights, gallery and fireplace |
| `#inside-043` | [Sherman Fairchild Library][libraries] | Wood vault with inset louvres, side stacks and pairs of lamp-lit tables |
| `#inside-044` | [Gates–Thomas lounge][study] | Kitchen island, window benches, circular floor inlay and colored stools |
| `#inside-072` | [Noyes lecture hall][lecture] | Stepped seating, sliding board banks and periodic table |
| `#inside-074` | [Beckman Institute Auditorium][lecture] | Blue seating, ceiling grid, projector and boards beside the screen |
| `#inside-091` | [Beckman Auditorium][venue] | Radial gold ceiling, red curtains, balcony and [lecture stage](https://www.caltech.edu/about/news/look-inside-caltech-watson-series-lecture) |

[study]: https://filming.caltech.edu/photos/indoor-spaces-at-caltech/lounges-and-study-areas
[libraries]: https://filming.caltech.edu/photos/indoor-spaces-at-caltech/libraries-and-reading-rooms
[lecture]: https://filming.caltech.edu/photos/indoor-spaces-at-caltech/lecture-halls-and-auditoriums
[venue]: https://auditoriums.caltech.edu/beckman-auditorium

The window views at Annenberg and Resnick render the campus from estimated upper-floor positions. Other rooms use illustrated glazing or enclosed walls. Room dimensions, seat counts, furniture, lighting, sightlines and circulation are visual estimates. For example, the [real Beckman seating plan](https://auditoriums.caltech.edu/beckman-auditorium/beckman-stage-seating) has more seats. The model keeps the central aisle open, offers seats at the row ends and treats the balcony as scenery. The stair in the Treehouse is also scenery.

## Exterior checks

The [venue photographs][venue] show daylight through the scalloped edge of Beckman Auditorium. The model now has two openings per column bay, flared capitals and light on the diamond-patterned wall after dark. Open `#at=-22,-137,0,0.61,2.2,1` to look up from the south apron. At `#resnick-corner`, look through the north glass for the stairs, balustrade, ceiling slats and braced frame. Compare the [campus gallery](https://www.caltech.edu/map/landmark_ajax/613/campus/details) and [foyer photographs](https://filming.caltech.edu/photos/indoor-spaces-at-caltech/hallways). Dimensions and positions of the new details are estimates.

The footprint and naming references are the [Facilities GIS](https://arcgis.facilities.caltech.edu/portal/apps/experiencebuilder/experience/?id=0d2f065c04d84e418193f087cec8342e) and [2026 campus directory](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf). See the [campus review](campus-review.md) for existing site measurements and limitations.

- The [Google Earth campus view](https://earth.google.com/web/@34.1387,-118.1274,240a,630d,35y,0h,32t,0r) displayed December 2, 2025 during review. Coverage and image dates can change with zoom and location.
- The [satellite view](https://www.google.com/maps/@?api=1&map_action=map&center=34.1387%2C-118.1274&zoom=18&basemap=satellite) showed lawn at the Resnick site during review. Recent Caltech photographs take precedence for the new building.
- Compare the [street map](https://www.google.com/maps/@?api=1&map_action=map&center=34.1387%2C-118.1274&zoom=18&basemap=roadmap) and [Street View on Wilson](https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=34.1386%2C-118.128&heading=90). The Wilson panorama opened near 407 S Wilson Ave. Its capture date was unverified. Most campus links start at a simulated arrival and may open on a nearby road. They cannot establish indoor geometry.
- These are external comparisons using the [Google viewers](https://about.google/brand-resource-center/products-and-services/geo-guidelines/) and [Maps URLs](https://developers.google.com/maps/documentation/urls/get-started). Geometry comes from the project's campus data and original modeling informed by independent references.

## Coverage and uncertainty

The [photo index](../src/interiorPhotos.json) contains **163 unique image URLs from 49 source pages** as of December 19, 2026. Of these, **158** have a building association across **41 destinations** with 40 distinct codes. These are links to public images, including publisher-sized crops. They are a curated set and more photos may exist. Each group records the visible subject, source and credited photographer or publisher where available. Dates in credits refer to the publication or project unless indicated. Capture dates are often unavailable.

The review included 250 image entries from 103 numbered Caltech map records, 42 entries in Caltech’s indoor filming galleries, and additional venue, library, department, housing, dining, architect and project pages. Some entries show the exterior or repeat an image. The review compared files and captions, removed known duplicates and checked that all 163 image URLs returned images and all 49 source pages responded. A link can change after review.

- **Based on photographs** means the room has a dedicated model informed by references. Photos of other spaces in the same building may appear alongside it.
- **Historic dining scene** marks the earlier Chandler serving area in Browne. **Representative room** marks a shared layout, including at 24 destinations with building photos. A missing link means this review did not establish an interior reference.
- Use `077` for Baxter Hall and `ramo` for Ramo Auditorium. Only the Keck Center receives the `127` photos. Tolman-Bacher shares that number. Dabney Hall differs from Dabney House, as does the Beckman Institute from Beckman Auditorium.
- The five images under `unplaced` stay out of the game. The Koonin Reading Room lacks a confirmed building, one Mudd label conflicts with its Gutenberg filename, and one housing caption disagrees with the page section.

To export all 888 simulator entries, including aliases and gaps, run `node scripts/interior-index.mjs > interiors.csv` from the project root. There are 885 modeled footprints plus three extra directory destinations. The list includes unnamed outlines and multiple wings. Treat the simulator ID as specific to the current data revision. Use the campus code and name together to match sources.

## Visual comparisons

The left column shows commit `000cbe4`. Both columns use the same share links and viewport sizes. The exterior camera is fixed. Indoor links use each room's starting viewpoint, which moves to suit its new layout. All images below show simulator output.

| Before | After |
|---|---|
| ![Original Resnick teaching lab](views/rooms/resnick-before.jpg) | ![Resnick lounge and lawn](views/rooms/resnick-after.jpg) |
| ![Former solid roof from the south](views/rooms/beckman-before.jpg) | ![Open eave and new capitals](views/rooms/beckman-after.jpg) |
| ![Original library entrance](views/rooms/fairchild-before.jpg) | ![Fairchild reading tables under the wood vault](views/rooms/fairchild-after.jpg) |
| ![Original Dabney Hall](views/rooms/dabney-before.jpg) | ![Dabney Hall east wing and fireplace](views/rooms/dabney-after.jpg) |
| ![Original Annenberg](views/rooms/treehouse-before.jpg) | ![Annenberg stair and windows](views/rooms/treehouse-after.jpg) |
| ![Original phone view at Resnick](views/rooms/phone-before.jpg) | ![Phone view at Resnick with photo button](views/rooms/phone-after.jpg) |

Run `npm run build` and `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, then `node scripts/campus-views.mjs .cache/views` in another terminal. The script uses Playwright Chromium or the browser at `CHROME_PATH`. Append specific fragments without a hash to limit the set. Prefix a fragment with `mobile-` for the phone viewport. On the earlier revision, use the same capture script from this change.
