# Caltech Hall TechHub

Open `#inside-032-1` for the first floor. `#inside-032` and existing outdoor
visits still start on the ninth floor. Use the room title or the elevator
prompt at either lift to move between these levels. On the first floor,
walking through a glass door returns to that side of the tower.

## What the evidence supports

- Caltech Library's [August 2020 renovation drawings](https://library.caltech.edu/blogs/news/Caltech-Hall-First-Floor-Renovation-Coming-This-Fall)
  show the two elevators, glass dividers, seating and workstation positions.
  The [September 2021 opening account](https://library.caltech.edu/blogs/news/Welcome-to-the-TechHub)
  describes the lending program and Archives display. These are design and
  early occupancy references. The exhibit rotates.
- The Library's September 2025 welcome tour shows the workbench, enclosed
  printers, red stools, maple slats, computer stations, cutter, map above the
  plotter and loan items. [October 2025 follow-up](https://library.caltech.edu/blogs/news/The-TechHub-Caltech-Librarys-Friendly-Crafting-Space-for-Creative-Play-Is-Thriving)
  confirms newer Bambu equipment. Earlier photos show different machines.
- The [TechLab page](https://library.caltech.edu/techhub/contact) places the lab
  near the south entrance and lists ten FDM printers. The [printing instructions](https://library.caltech.edu/techhub/print)
  identify the X1 Carbon. The [manufacturer](https://public-cdn.bambulab.com/store/X1-Carbon%20tech%20specs.pdf)
  gives 389 × 389 × 457 mm for the cabinet. The detachable feeder is additional.
- The [building access notes](https://library.caltech.edu/about/accessibility/caltech-hall)
  put the ramp at the northwest entrance and book return outside the southwest
  entrance. Both sets of leaves use the same door axis as the exterior.
  [TechHub services](https://library.caltech.edu/techhub) include the loanable
  game collection. Public sources checked December 30, 2026.

## Limits and checks

The ceiling height, bench spacing, exact arrangement of ten printers,
lending furniture, display and divider positions are estimates. The map
is drawn from loaded building footprints. Game packaging, work screens
and display graphics are illustrative. The public circulation model ends
at the screened bay. No staff areas or other tower floors were inferred.
The stations are scenery. Seats use the usual sit and stand controls.

The first-floor window camera excludes the solid tower while keeping the
arcade, lamps, mats and book return in the campus pass. The two floors share
one room cache. Test the keys, return paths and glass with
`npm test -- tests/techHub.test.js tests/roomReturn.test.js tests/hallDetail.test.js tests/towerArrival.test.js`
and the browser transfer in `tests/buildingSpaces.spec.js`. Rebuild the
shared room survey after moving seats, fixtures or thresholds.
