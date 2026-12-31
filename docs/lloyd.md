# Lloyd House common rooms

## Billiards

Use `#inside-054`. Caltech's [Housing gallery](https://housing.caltech.edu/undergrads/undergrad-houses-and-residences)
shows an illuminated billiard sign, dark pleats, green exit light, a piano
and the view outside. Compare the [house gallery](https://lloyd.caltech.edu/lloyd/gallery),
including the [November 2025 view behind the table](https://lloyd.caltech.edu/lloyd/static/img/album/20251130_004051.jpg).
The terrace doors have two leaves and a transom. The cue rack has a blond
face and two triangles, and the dark felt meets silver corner caps. A
different [view with the rack and carpet](https://lloyd.caltech.edu/lloyd/static/img/album/PXL_20261123_071523426.jpg)
has a November 2026 filename. Both pages were checked December 30, 2026.

An earlier tour shows pale curtains and a different seating arrangement.
The more recent dark fabric is retained. Dimensions, including the height
of the opening, spacing and number of cues, curtain folds and exposed areas
of carpet, are estimates. Loose chairs, holiday decorations and the mobile
board move between events and are omitted. The piano and table remain
scenery. The terrace doors stay closed.

`tests/lloydGames.test.js` checks the aisle past the piano, corners, six
pockets and mounting points. `tests/houseGlass.test.js` checks the shared
texture and its disposal.

## Dining

Choose **Lloyd dining hall** in the room picker or open `#inside-054-1`.
The two rooms have separate visits because the exact passage between
them is uncertain.

Two photographs dated February 22, 2026 show the
[banquet chairs and pale speckled floor](https://lloyd.caltech.edu/lloyd/static/img/album/IMG_20260222_193043.jpg)
and the [serving end and mural](https://lloyd.caltech.edu/lloyd/static/img/album/IMG_20260222_193048.jpg).
The crest, tall strips of glass, screen housing, ceiling squares and shelf
locations agree with an earlier tour. The four bays use an original simplified
painting. Temporary panels seen during an event are omitted.

The hall is estimated at 11.22 by 13.04 m with a 3.34 m ceiling. The tables
and 48 usable places show one possible arrangement. Seat count varies by
event. The gong, refrigerators, curtains, entry doors and serving shelf are
estimates based on earlier views. Exact locations, orientation on the site
and current placement of movable items are unverified. The gong stays silent.

`tests/lloydDining.test.js` checks the aisles, seat positions, plate contact,
counter clearances, daylight, bronze profile and texture disposal.
`tests/buildingSpaces.spec.js` exercises choosing a room, sitting, standing
and returning to billiards.
