# Avery House Library

[Caltech Dining](https://dining.caltech.edu/catering/room-reservation-request/Avery-Library)
places the library on the east side of the courtyard. Its undated photograph
shows a catered event, with different furnishings from the classroom arrangement.
Both it and [Caltech's courtyard gallery](https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/courtyards)
were checked on December 30, 2026. An October 2024 student event view confirms
the glazed entry, narrow high lights, wall display cases, dark stacking chairs
and wood tables. Reference images and the private shot log stay outside Git.

Try `#at=160.89,-296.49,1.93,-0.118,0,0,first` for the courtyard,
`#at=167.12,-289.46,1.57,0,0,0,first` for the foot of the stairs and
`#at=169.81,-289.81,1.69,0.043,0,0,first` for the covered landing.
Visit `#inside-099-1` for the library or `#inside-099` for dining. The room picker
connects these two spaces. It does not imply that the two rooms share a door.
An older room server without a matching interior survey keeps visits on the
original dining level.

## Scale and confidence

- Dining lists about 900 square feet, four tables of six and a projection
  screen at the north end. The north screen is stowed. There is no projector.
  All 24 places can be used. Table and chair dimensions are estimates.
- Facilities edge 44 follows the eave. USGS B23 ground returns under the
  roof and two pavement levels near 3.62 and 4.15 m in simulator coordinates
  support an open walk. The recessed wall follows the north return, about
  3.68 m behind the eave. The four risers, exact column and rail spacing,
  planter and tile positions, sign wording and slope toward Moore Walk are
  estimates. The October 2024 courtyard view shows paired columns, terracotta
  inserts, a small plaque beside the doors and a handrail.
- The modeled 11.32 by 7.40 m floor is about 902 square feet. The aspect ratio,
  3.63 m ceiling, door center within the wall bay, much of the arrangement
  and the depth of the court view are estimates. The entry faces west.
  The library glazing layers the near pots and columns, tables and umbrellas,
  and the opposite side of the court at different depths. The layers are
  drawn in code and shift with the visitor.
- From the landing, the same four panes show the mantel, shelving, exhibits,
  two rows of tables and three bowl lights. Perspective follows the visitor,
  but the scene behind the glass stays still.
  People walking inside the library will not appear through the glass.
  A dimmer version reflects in the glass from inside. The evening lights
  and their spill onto the deck are illustrative.
- The north shelving, mantel, portrait frame, inset lights, high windows,
  carpet and pendant bowls follow the two interior views. Display panels and
  the mantel silhouette are illustrative. The portrait is not a likeness,
  and the inscriptions and photographs have not been transcribed.
- The surrounding residential layout is outside this model. No access rights
  or public hours are implied by being able to visit a room in the simulator.

See `src/world/avery/averyLibrary.js`, `src/world/avery/averyThreshold.js`,
`src/world/avery/averyPortico.js`, `src/world/avery/averyView.js` and
`src/world/avery/averyOptics.js`. The projection fades from 21 to 37 m and when
viewed at a grazing angle. Its
eight triangles use their own material so other buildings pay no extra
per-pixel cost. The room shares its procedural texture with the exterior.
`tests/averyEntry.test.js` checks both the original eave template and the
recessed pair. `tests/averyPortico.test.js` checks the grade, clearance,
supports, roof and walking and riding approaches. `tests/averyLibrary.test.js`
covers seating and glazing. `tests/buildingSpaces.spec.js` exercises entry
and the courtyard return.

For a cross-device check, the same projection shader and painted room
rendered twelve fixed views at 384 × 120 on Apple M3 Max in Chrome WebGL 2
and a Radeon integrated GPU in OpenGL ES 3.2. The 99th percentile difference
per channel was at most 2 of 255. Four pixels out of 552,960 differed by
more than 12 near shelf and ceiling edges. This checks the library projection
in isolation. Measure full-scene performance separately.
