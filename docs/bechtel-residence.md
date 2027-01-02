# Bechtel Residence

Enter the dining pavilion at `#inside-014`. The room picker has nine views including the pavilion, three examples of shared facilities, one single room and four suite types. Room links end in a **view index**. For example, `#inside-014-8` visits a twelve-bedroom suite on a representative floor. Bechtel has three floors.

## Scope and sources

Checked December 26–28, 2026. The [2026 campus directory map](https://fpdc.caltech.edu/maps-and-facts) identifies building 14. It gives no room coordinates. The individual interiors are illustrative spaces. The picker avoids guessing how stairs, lifts, corridors or suite doors connect between floors.

| View | What the evidence supports | What remains approximate |
| --- | --- | --- |
| 1 · Ground floor | Bruce Damonte’s photos 37 and 39 for [MATT Construction](https://www.mattconstruction.com/projects/higher-ed/caltech-bechtel-residence/) show orange sofas, hexagonal carpet, a birch-framed window seat and an opening to the kitchen. [Education Snapshots](https://educationsnapshots.com/projects/9155/california-institute-of-technology-the-bechtel-residence/) shows the long island, stools and pendant lights. The [WSP photograph](https://www.wsp.com/en-us/projects/bechtel-residences) shows the pale island ends, inset sink and dark chevron tile. The basin dimensions and exact placement are estimates. | Room adjacency, view through the louvers, laundry location, table spacing and finish colors. |
| 2 · Upper lounges | The [Bechtel community](https://bechtel.caltech.edu/) describes pool and table tennis in the west lounge, games and TV in the east, two kitchens, and three washers and dryers each on floors one and two. | The study, kitchens and laundry are grouped into a single explorable scene. Table games and appliances are furnishings. |
| 3 · Kitchen and study | The residence confirms an upstairs kitchen. [Caltech Housing](https://housing.caltech.edu/undergrads/undergrad-houses-and-residences) describes study rooms on each floor. | Room boundaries, furniture and equipment. The floor-specific community account takes precedence over the general amenities list. |
| 4 · Single | The student bedroom photograph in the [Facilities project gallery](https://fpdc.caltech.edu/capital-projects/recent-past-projects/bechtel-residence) shows a raised bed, two drawer units, a fitted wooden desk, an office chair, concrete and a narrow window. | The opposite wall, closet, bathroom door and overall dimensions. |
| 5–8 · Suites | [Caltech Housing’s sample plans](https://housing.caltech.edu/undergrads/undergrad-houses-and-residences) show four, six, eight and twelve bedrooms. Each layout has a different furniture and door arrangement. | The plans illustrate types rather than exact room assignments. Bathroom and storage interiors remain closed. |

The four-bedroom lounge sits to one side. The six-bedroom plan has four bedrooms on one side of the lounge and two on the other. The eight-bedroom plan is centered. In the twelve-bedroom suite, two rows of six bedrooms flank a central core. Its paired door centers are 57 pixels apart in the sample drawing. Scaling against the bedroom pitch and the core length suggests about 1.1–1.24 m. The model uses 1.18 m. Three tables meet in the common area. Some room plans are rotated to keep the exit at positive local z. The modeled bedroom bay of 2.52 × 3.76 metres is an estimate from Housing's approximate floor area and the proportions in the drawings. The diagrams do not imply that all suites of a type share a floor plan.

Reference imagery stays outside the build. Furniture, window scenery and floor patterns use original geometry and procedural artwork. No resident-specific decorations or identifiers are included.

## Moore Walk, west entrance and courtyard

The dated [Moore Walk view](https://commons.wikimedia.org/wiki/File:Bechtel_Residence_Caltech_2019a.jpg) and [courtyard reverse](https://commons.wikimedia.org/wiki/File:Bechtel_Residence_courtyard_2019b.jpg) show different two-storey window patterns. Six tall groups face the street. Five groups face the lawn, with the broad four-light bay in the middle. [WSP’s views](https://www.wsp.com/en-us/projects/bechtel-residences) and [ZGF’s gallery](https://www.zgf.com/work/191-california-institute-of-technology-the-bechtel-residence) provide opposing views of the court. The drawing and dining-room scenery use the same courtyard openings.

The Facilities outline sets the setback at the northern service door to about 2.8 m. The southern west entrance remains on the outer wall. Frame depths, opening widths and hardware are estimates. The May 2024 aerial and Los Angeles B23 height survey locate three tall crowns and a smaller specimen on the north side of Moore Walk. Trunks and species are approximate. Roof arrays likewise follow the visible fields and height breaks. Panel counts, pitch and mountings are estimates.

### West courtyard stair and gallery

Walk west from `#at=53.47,-289.8,-1.570796,0.1,1.77,0,first`, turn back on the half landing, then turn south through the opening. Face west on the upper walk at `#at=48,-286.82,-1.570796,0,1.77,0,first,deck,1`. The same coordinates without `deck,1` place the visitor under the gallery.

The May 2017 plans, the [2019 courtyard view](https://commons.wikimedia.org/wiki/File:Bechtel_Residence_courtyard_2019b.jpg) and [WSP’s stair photograph](https://www.wsp.com/en-us/projects/bechtel-residences) agree on a covered passage and an upper return. LA B23 puts the landings roughly 2.07 and 4.13 m above the apron. The detailed stair fits these heights and preserves the accessible paving below. The 1.6 m gallery depth, 3 m opening, rail panels, concrete screen, downlight spacing and stacked door locations are estimates. The entrance viewpoints on the west side and Moore Walk remain available. The two dark doors on this passage stay closed.

## Recheck after edits

- Run `npx vitest run tests/bechtelRooms.test.js` to check that all seats are selectable from reachable floor positions and all eight exits can be reached. The suite tests also check backing out at the initial camera angle and at zero yaw.
- Compare the single's initial view against the Facilities bedroom image. From the first-floor entry, face the lounge on the left. Walk around the bench to the right for the kitchen aisle. Check the glazing, banquette, fruit bowl, lights and stool clearance.
- Verify representative rooms on the phone and desktop. Rebuild the room collision survey after changing any solid or seat.

## West and north roofs

The [Facilities aerial](https://arcgis.facilities.caltech.edu/portal/home/item.html?id=c130eb97cfce4749929334c023384237) shows two short returns, including a U-shaped array over the west wing. The layer was published in April 2026. The photograph's date is unknown. The [May 2024 NAIP tile](https://planetarycomputer.microsoft.com/api/stac/v1/collections/naip/items/ca_m_3411856_sw_11_060_20240507) corroborates the main banks. The 18 fitted fields and two small returns use estimated module counts and gaps. LA B23 returns set the slopes and the heights of the seven pale casings and three steep racks. The survey does not establish what the steep racks hold.

The pale connector at the southwest corner has a right-angle bend and a separate long straight run. Three groups of survey returns place the tops around Y13.04. Their widths and the positions of the supports are estimates. Check from `#at=12.75,-270.55,0.776,-0.713,23.1,1`.

## Del Mar frontage

The Facilities outline, the May 2017 plans (pp. 24–26) and the April 2026 Facilities layer agree on four full-height recesses. On the west half there is a narrow break by the service entrance and a larger setback at the central shaft. At the stair, the connector meets two stepped walls. The easternmost recess is about 3.2 m wide. The model follows the mapped returns, roughly 1–1.5 m deep. Aerial returns at the connector are offset from the mapped edge. The tall concrete returns, casements, pour joints and their depths are estimates. No clear view confirms additional doors inside the recesses.

From Del Mar, fly along the grooves to the squared recess opposite the courtyard stair. Check the sky above, turn back to the street, then descend along the other side to the stair. A view facing the inner corner at close range sees only concrete. The north wall is solid beneath each break in the glazing.

### Suite finishes, 29 December 2026

ZGF photographs 11 and 12 show cool blue seating fabric and a mix of long gray and charcoal streaks in the floor. The suite lounges reuse the floor canvas with longer contrasting fibers and cooler upholstery. Colors and pattern scale are estimates across representative units. The seating, walls and exit paths retain their prior positions.

### Bedroom windows and study desks, 29 December 2026

The six- and eight-bedroom [Housing diagrams](https://housing.caltech.edu/undergrads/undergrad-houses-and-residences) pair bedroom windows on either side of the partition between study desks. Each sample bedroom now has one tall light. The 0.89 m width uses half the paired exterior opening as a guide. The 0.95 m sill, 2.78 m head and three sunshades are estimates from the [ZGF bedroom and suite views](https://www.zgf.com/work/191-california-institute-of-technology-the-bechtel-residence). The same detail in the other layouts is representative. The rust armchairs and blue sofas are both visible in the suite photographs.

The [Facilities bedroom photograph B13](https://fpdc.caltech.edu/capital-projects/recent-past-projects/bechtel-residence) shows the desk beneath the window, with a shallow wooden apron and a cork panel framed below the shelf. Check the initial view of `#inside-014-4` for the desk. In `#inside-014-6`, compare the first pair of bedrooms at the far left of the corridor. Desks, seats and collision boundaries stay in their original positions.
