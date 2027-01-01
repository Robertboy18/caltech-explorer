# Scott Brown Gym
Open `#inside-001`. The climbing end is on the right when looking down
the length of the court. This is a visual reconstruction with a walkable
approach and fixed equipment.

The [Athletics climbing gallery](https://gocaltech.com/sports/2023/4/13/climbing-walls.aspx)
shows the wall before the renovation. The [end view](https://gocaltech.com/images/2023/4/12/CIT_2122.JPG)
and [close view](https://gocaltech.com/images/2023/4/12/CIT_2121.JPG) show
the angle change across the yellow stripe, two ropes and the large
projecting holds. A clip dated January 2023 also shows the doors, mats
and old padding. The [renovated court](https://gocaltech.com/images/2024/3/30/MTN_5024_MHIT6.JPG)
retains the wall with a different configuration of holds. The current
[facility page](https://gocaltech.com/sports/2023/4/13/scott-brown-gymnasium.aspx)
lists climbing and bouldering. Checked December 30, 2026.

The court retains the simulator's compressed dimensions. The wall profile
follows its roof, with the printed bolt grid and ropes, the overhang,
mat seams and individual holds estimated. The separate bouldering cave
is outside this visit. No climbing routes or safety information are implied.

Compare `#room=001,main,10.26,-9.95,0.54,0.53` with the end view. Check
`tests/brownCourt.test.js` for panel angles, clearances, face mounting,
texture release and the total mesh and triangle budget.

## The Barn

Walk in at `#at=-25.85,467.65,1.57,-0.05,0,0,first` or look back at the
track from `#at=-7.69,465.75,-1.57,-0.06,0,0,first`. This is the
[open-air weight room](https://gocaltech.com/facilities/the-barn/9)
east of Fox Stanton. It stays in the outdoor scene. Both openings
lead to the same aisle. The equipment is stationary.

The [2023 photo gallery](https://gocaltech.com/sports/2023/4/13/the-barn.aspx)
shows the [two openings and canopy](https://gocaltech.com/images/2023/3/15/Facilities_20230209_185255673_iOS_mChSy.jpg),
[red cage, rings and presses](https://gocaltech.com/images/2023/5/24/20230522_225456266_iOS.jpg)
and [dumbbells around the corner](https://gocaltech.com/images/2023/5/24/20230522_225441638_iOS.jpg).
A campus athletics clip corroborates the corrugated panels, presses and
overhead steel. Checked December 30, 2026.

The Facilities paving and planting edges form a rectangle about
18.2 × 10.2 m. USGS Los Angeles B23 returns put the ridge about 3.85 m
above the near threshold. The floor elevation between doors, sail
interpolation, door clearances, rack positions, finish and lighting
are estimates. The terrain inset retains the lower garden and drive.

Run `npm test -- tests/trackBarn.test.js` for the walk, flight, relief
and equipment probes. The outdoor motion bake includes both doors.

## Approach along the tennis courts

From `#at=-34.58,211.7,-2.91,-0.13,0,0,first`, follow the path along
the fence. Look east from each front row to sit. The closest gate to
each seating bay is to the south. All four west gates remain open.

The [court history](https://gocaltech.com/sports/2023/4/13/tennis-courts.aspx),
[spring 2026 match photograph](https://gocaltech.com/images/2026/4/27/z-senior_uDGZy.JPG),
and a campus walk published in September 2024 establish the tall welcome
sign, banners, bare tree beds and open metal bleachers. Facilities
paving and low B23 point clusters locate the bays and eleven trees.
The heights, wording order beyond the first banner, foliage and
printing widths are estimates. The athletic mark is the simulator's
own drawing. The reverse is plain where the view was missing.
The original paint spans the apron too. The actual exposed apron
looks greyer in some of the photos.

The [Fox Stanton gallery](https://gocaltech.com/sports/2023/4/13/fox-stanton-track-south-field.aspx)
informs the infield and red jump apron at the ends of the track.
The mesh across each soccer goal uses the same material as its sides.
The wire gauges are approximations chosen for legibility from the seats.

Check `tests/athleticsWalk.test.js`, `tests/courtyardSoil.test.js`,
`tests/trackSurface.test.js` and the two bleacher links in
`tests/roomLink.spec.js` after changing the approach.

## Covered stair across from the tennis walk

Start at `#at=-51.31,283.8,-1.571,-0.35,0,0,first` and follow the right
flight. Turn left twice on the landing. The visit ends at the bottom
of the return. The garage interior below North Field remains unsurveyed.

The [2026 campus map](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf)
locates Parking Structure 3. Facilities and the 2024 aerial locate the
cut in the field fence. LA B23 returns put the tiled ridge about 4.1 m
above the walk and the adjoining flat roof about a metre higher. Several
low returns suggest a landing about 1.3 m down. The exact second flight,
riser count and underground depth are estimates. The September 2024 walk
shows the crosswalk, stone bases, green guard, rafters and waste basket.
The finish and lamp dimensions are approximate.

`src/world/athletics/fieldStairPlan.js` supplies the stair, opening and collision
panels. Check `tests/fieldStair.test.js`, `tests/fieldPavilion.test.js`
and `tests/hillPaint.test.js`. A change in grade or rail position needs
the outdoor motion bake and matching room tests.

## Name wall

Look south from `#at=-73.99,413.3,-2.74,0.305,0,0,first`.
The September 2024 walk (47:20–47:22) shows two rows of raised
letters over the racks, directly east of the recessed slider.
The name spans the corner between the deep recess and the service
wing. The backing is fitted to the two bays. The width, letter heights,
finish and projection are estimates. LA B23 confirms the continuous
roof edge and the height of the fascia.

`src/world/athletics/brownName.js` shares both the face and the projecting
coping with the flight survey. `tests/brownName.test.js` checks the
approach from the racks, both adjoining entrances and roof clearance.
