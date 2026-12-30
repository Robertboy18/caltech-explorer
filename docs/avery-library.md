# Avery House Library

[Caltech Dining](https://dining.caltech.edu/catering/room-reservation-request/Avery-Library)
places the library on the east side of the courtyard. Its undated photograph
shows a catered event, with different furnishings from the classroom arrangement.
Both it and [Caltech's courtyard gallery](https://filming.caltech.edu/photos/outdoor-spaces-at-caltech/courtyards)
were checked on December 30, 2026. An October 2024 student event view confirms
the glazed entry, narrow high lights, wall display cases, dark stacking chairs
and wood tables. Reference images and the private shot log stay outside Git.

Try `#at=167.12,-289.46,1.57,0,0,0,first` for the courtyard door,
`#inside-099-1` for the library and `#inside-099` for dining. The room picker
connects these two spaces. It does not imply that the two rooms share a door.
An older room server without a matching interior survey keeps visits on the
original dining level.

## Scale and confidence

- Dining lists about 900 square feet, four tables of six and a projection
  screen at the north end. The north screen is stowed. There is no projector.
  All 24 places can be used. Table and chair dimensions are estimates.
- The modeled 11.32 by 7.40 m floor is about 902 square feet. The aspect ratio,
  3.63 m ceiling, door center within the wall bay, much of the arrangement
  and the depth of the court view are estimates. The entry faces west.
  The opposite side of the court uses a shared, drawn backdrop with parallax.
- The north shelving, mantel, portrait frame, inset lights, high windows,
  carpet and pendant bowls follow the two interior views. Display panels and
  the mantel silhouette are illustrative. The portrait is not a likeness,
  and the inscriptions and photographs have not been transcribed.
- The surrounding residential layout is outside this model. No access rights
  or public hours are implied by being able to visit a room in the simulator.

See `src/world/averyLibrary.js` and `src/world/averyThreshold.js`. The room
and doorway tests cover seating, collision, glazing and the courtyard
return. `tests/buildingSpaces.spec.js` exercises both entry paths.
