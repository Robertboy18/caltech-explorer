# Dabney Library

Reviewed 30 December 2026. Hall 040 is separate from Dabney House 058. The default east wing at `#inside-040` keeps its original scene and links.

## Enter and explore

- At the top of the north exterior steps, choose **Enter Dabney Library**. The first floor also opens at `#inside-040-1`.
- From the first floor use the stair door at the southwest corner for the basement. Go back up at the same landing. The direct link is `#inside-040-2`.
- The room title opens a picker for all three visits. It does not establish a walkable corridor from the east wing. The south arch marks the limit of the modeled first floor. Leaving returns to the original outdoor approach. There is no public elevator shortcut.

## Evidence and estimates

The [Caltech Library guide](https://library.caltech.edu/locations/dabney) links the March 2022 [first-floor plan](https://library.caltech.edu/ld.php?content_id=67021769) and [basement plan](https://library.caltech.edu/ld.php?content_id=67021785). They locate the doorways, study furniture, periodicals, returns, collection ranges and audiovisual area. Follow the [current access notes](https://library.caltech.edu/about/accessibility/dabney) for the exterior steps, interior stair and restricted elevator. The old printer symbol has been omitted in light of the current listing.

[Caltech Filming's library photographs](https://filming.caltech.edu/photos/indoor-spaces-at-caltech/libraries-and-reading-rooms) show the dark cases, patterned armchairs, table lamps, red leather, pale floor with small dark insets and the iron arch. The photographs are undated. Temporary exhibits and personal objects are omitted. No reference image ships with the scene.

The simulator offers 26 seats upstairs and four at the lower table. Those are model counts. Room dimensions, case spacing, daylight beyond the three upper windows, lamp positions, grille pattern and basement finishes are estimates. The stair is a change of scene between documented locations. Its individual steps and the staff side are outside this reconstruction. The two added visits remain marked estimated in the inventory.

## Check a change

Use `tests/dabneyLibrary.test.js` for seat access and fittings and `tests/buildingSpaces.spec.js` for user controls, the north entrance and the edge of the lower landing. If chairs or barriers move, refresh the shared seat and movement surveys described in [the developer map](../ARCHITECTURE.md).
