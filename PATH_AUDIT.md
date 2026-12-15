# Campus route audit · December 15, 2026

The simulator has 1,052 imported path lines. The original bike scan flagged 77 lines with a continuous obstruction exceeding two metres. Repeating it after the edits flagged 35. Passing that threshold check still allows shorter interruptions. The route search separately checks that the public tour stops connect to Caltech Hall on foot and by bike.

## Where to look next

- **South Campus Drive (23)** crosses the modeled garage headwall. The driveway under the field and the playing surface have different heights. The simulator still uses one riding surface here.
- **North Mudd (29 and 31)** has overlapping footprint clearances at the Linde corner and the South Mudd link. A ground-level view is needed to establish the actual openings.
- **Crellin and Kerckhoff (463)** have a short spur reaching the corner of the arcade. **Broad (564)** has a cycleway intersecting the building return. Neither has a confirmed opening at the flagged location.
- **Polytechnic area (15 lines)** includes paths under roof outlines. The aerial view cannot distinguish covered corridors from enclosed rooms.
- **Northeast parking structure (5 lines)** has aisle geometry overlapping the structure in plan view. Access on different levels is unresolved.
- **Other surrounding blocks (10 lines)** have centerlines against building walls or building clearance. Public access is unverified.

## Evidence and limits

[Caltech's July 2026 directory](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf), the Facilities outlines and Esri World Imagery informed this review. The aerial capture dates were unconfirmed. Aerial comparisons covered selected locations only. For Church–Crellin, [Caltech's walking tour](https://campuspubs.library.caltech.edu/3402/10/Walking%20Tour%20Revision-Summer-2024-horizontal-fold.pdf) confirms the second-story bridge. A [ground photograph](https://transitinglosangeles.com/2021/01/30/caltech/) shows the three windows and lettering. The clearance, masonry and sculptural details are approximations.

## Reproduce the scan

Run `PATH_AUDIT=1 npm test -- --reporter=verbose -t centerlines`. The regression test samples the midpoint of intervals up to 25 cm long, resetting at the map boundary. It prints the path index and longest blocked length in metres. The older scan counted both endpoints at joins, so borderline counts can differ. The 35 remaining IDs match under both methods. New IDs fail the test. The open list needs review whenever the geometry is regenerated.

## Original flags

Indices are zero-based in `public/data/campus.json`. Coordinates are rounded local metres east and south of the simulator origin, for the original longest blocked run. A dash means no remaining run longer than two metres under the midpoint test. Some changes only move path lines used for maps and pedestrians. The geometry changes also affect actual riding at the bridge and parking bays.

| Path | From (x, z) | To (x, z) | Original contact | Remaining >2 m |
|---|---|---|---|---|
| 23 | -63, 403 | -65, 403 | Clearance or wall | 2.24 m |
| 24 | -121, 413 | -171, 413 | Pool fence | — |
| 29 | -162, 127 | -184, 128 | Clearance or wall | 9.94 m |
| 31 | -200, 130 | -211, 130 | Clearance or wall | 12.25 m |
| 32 | 102, -130 | 106, -130 | Clearance or wall | — |
| 37 | 152, -60 | 153, -62 | Stair wall | — |
| 63 | 143, 6 | 143, 8 | Terrace | — |
| 68 | 149, 23 | 153, 23 | Terrace | — |
| 84 | -188, 75 | -212, 75 | Footprint | — |
| 86 | -126, 87 | -130, 87 | Tree well | — |
| 96 | 246, -196 | 248, -196 | Footprint | — |
| 99 | -38, -185 | -42, -181 | Auditorium apron | — |
| 110 | -33, 101 | -65, 101 | Water clearance | — |
| 116 | 221, 172 | 208, 172 | Parked vehicle | — |
| 139 | 7, 156 | 7, 154 | Clearance or wall | — |
| 150 | -455, 74 | -472, 75 | Clearance or wall | 16.87 m |
| 161 | -443, 56 | -427, 56 | Clearance or wall | 16.4 m |
| 163 | -443, 38 | -427, 38 | Clearance or wall | 16.72 m |
| 165 | -442, 74 | -427, 74 | Clearance or wall | 14.46 m |
| 174 | -431, 115 | -431, 92 | Clearance or wall | 24.15 m |
| 176 | 18, 78 | 21, 71 | Water clearance | — |
| 212 | -44, -240 | -44, -234 | Parked vehicle | — |
| 302 | -205, -79 | -208, -78 | Clearance or wall | — |
| 310 | -192, -79 | -178, -79 | Clearance or wall | — |
| 374 | 155, 8 | 155, 5 | Terrace | — |
| 387 | 269, 9 | 270, 11 | Wall or terrace | — |
| 388 | 281, 47 | 294, 47 | Wall or terrace | — |
| 392 | 298, 53 | 298, 56 | Wall or terrace | — |
| 405 | 88, -452 | 97, -452 | Clearance or wall | 10 m |
| 415 | 55, 20 | 66, 20 | Clearance or wall | — |
| 433 | 90, -483 | 106, -483 | Clearance or wall | 17.09 m |
| 443 | -454, -144 | -483, -144 | Clearance or wall | 28.89 m |
| 448 | -284, 297 | -284, 341 | Footprint | 44.42 m |
| 454 | -284, 341 | -287, 341 | Footprint | 2.75 m |
| 455 | -284, 297 | -286, 298 | Clearance or wall | 2.56 m |
| 463 | -108, 55 | -103, 58 | Arcade | 7.9 m |
| 475 | -287, 324 | -284, 323 | Footprint | 2.76 m |
| 480 | -65, 101 | -89, 101 | Clearance or wall | — |
| 489 | 175, 106 | 178, 106 | Clearance or wall | — |
| 492 | 255, 106 | 266, 106 | Clearance or wall | — |
| 497 | 468, -493 | 495, -493 | Footprint | 26.93 m |
| 498 | 453, -547 | 495, -547 | Footprint | 41.91 m |
| 499 | 495, -529 | 453, -529 | Footprint | 41.69 m |
| 500 | 453, -511 | 495, -511 | Footprint | 41.48 m |
| 501 | 495, -566 | 459, -493 | Footprint | 120.2 m |
| 536 | -10, 60 | -11, 59 | Arcade | — |
| 537 | -103, 58 | -103, 61 | Clearance or wall | — |
| 547 | -75, 40 | -75, 42 | Footprint | — |
| 550 | 32, 160 | 33, 185 | Clearance or wall | — |
| 552 | 310, 161 | 308, 164 | Parked vehicle | — |
| 564 | -165, -224 | -165, -219 | Clearance or wall | 5 m |
| 586 | 124, -354 | 124, -361 | Parked vehicle | — |
| 660 | -340, 333 | -341, 347 | Clearance or wall | 14.36 m |
| 661 | -284, 235 | -284, 285 | Clearance or wall | 49.34 m |
| 665 | -287, 245 | -286, 261 | Clearance or wall | 17.33 m |
| 666 | -324, 289 | -324, 305 | Clearance or wall | 17.12 m |
| 670 | -343, 342 | -340, 342 | Clearance or wall | 3.03 m |
| 671 | -343, 254 | -321, 255 | Footprint | 22.33 m |
| 672 | -324, 244 | -321, 244 | Footprint | 3.83 m |
| 673 | -321, 347 | -321, 235 | Footprint | 111.3 m |
| 674 | -343, 352 | -343, 235 | Clearance or wall | 117 m |
| 675 | -332, 251 | -332, 254 | Footprint | 3.04 m |
| 676 | -357, 327 | -343, 327 | Footprint | 13.98 m |
| 702 | -113, 28 | -113, 19 | Clearance or wall | — |
| 714 | -214, 79 | -214, 76 | Clearance or wall | — |
| 733 | -348, -378 | -348, -382 | Footprint | 4.79 m |
| 738 | -287, -200 | -271, -200 | Clearance or wall | — |
| 766 | 347, 184 | 348, 169 | Parked vehicle | — |
| 767 | 335, 152 | 335, 154 | Parked vehicle | — |
| 774 | 269, 134 | 273, 136 | Clearance or wall | — |
| 791 | 322, -435 | 325, -435 | Clearance or wall | — |
| 877 | -209, -568 | -199, -568 | Clearance or wall | 10 m |
| 936 | 15, 94 | 14, 93 | Water clearance | — |
| 979 | -21, -220 | -21, -215 | Parked vehicle | — |
| 983 | -16, -257 | -18, -257 | Parked vehicle | — |
| 990 | -115, -273 | -115, -269 | Parked vehicle | — |
| 993 | 7, -332 | 1, -332 | Parked vehicle | — |
