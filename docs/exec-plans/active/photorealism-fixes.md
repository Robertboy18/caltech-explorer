# Visual fixes, ranked

From the second review (2026-12-31 to 2027-01-01): night renders, walking recordings and 45 reference videos, read by Gemini and then checked against images and source by Claude. Ordered by how much a visitor would notice per unit of work.

Entries marked "done" are merged into `photoreal/main`; see the progress log for what is still imperfect in them.

These are leads, not measurements: colour values and causes marked as untested have not been rendered. Check each against the source before changing it.

## 1. Shade and night fill: cream walls read mauve-grey by day, undersides black at night — done

lighting · high · small · Campus-wide. Not alongside #40 (sky.js).

Shaded cream stucco renders cool grey-mauve across Dabney, East Bridge, Fleming and Browne. At 9:30 pm, porch ceilings and door reveals go black or violet.

**Fix.** In engine/sky.js (lines 199-202) make the day hemisphere fill less blue (try sky about 0xd8e4f6 and/or a warmer, stronger ground) so a vertical face stays neutral to warm, and lift shade slightly. Lighten the night ground colour from 0x454679 to about 0x6a625c. The values are starting points that I have not rendered. Compare dabney-court, eb-walk, fleming-corner2, dedic-porch and night ath-portal. gt-south must not go pinker.

**Seen in.** Day wall pixels: eb-walk (101,98,104), fleming-corner2 (126,118,120), blue not below red. Footage at Kryy4JoY2iQ 667/674 s shows cream. Likely cause, computed not tested: a vertical face gets the mean of 0xc4dcff and 0xcbbca8, about (0.57,0.61,0.70) linear.

Files: `src/engine/sky.js`

## 2. White and cream ceilings render tan in every campusRoom interior — done

lighting · high · small · All interiors built by campusRoom. Not alongside #15, #27 (campusRooms.js).

Dining and lecture ceilings that are white in life come out orange-tan, so different rooms look like one timber kit.

**Fix.** At interiors/campusRooms.js:206 replace the HemisphereLight ground colour 0xd0ad91 with a near-neutral (about 0xe4e0da) by default, keeping warm only for timber-ceiling rooms. Afterwards check which beam and panel colours are authored brown (046, 076, 077) and whiten those where the photo is white. Compare ld-aisle, lecture-074, noyes-board, ka-lane and fe-lamps.

**Seen in.** ld-aisle, noyes-board, ka-lane and lecture-074 renders are tan; room photos 046-0 and 074-0 show white ceilings; the warm ground colour is confirmed in source.

Files: `src/interiors/campusRooms.js`

## 3. Distant trees are solid dark polyhedra; distant blocks stay pale at night — done

geometry · high · small · Every flight view and the campus edges. Not alongside #39 (skyline.js).

Background trees are hard-edged five-sided solids that read as gems, plainest at Tournament Park. At night, far blocks stay tan-grey and all carry the same window dot pattern.

**Fix.** In world/city/skyline.js give crowns a rounder, irregular silhouette (more sides or two tiers, jittered radius). The 16-bit index caps the mesh at 65536 vertices and it throws above that, so budget for it. In the lighting shader, multiply outgoingLight by about mix(1.,.25,blockNight) before adding windows, and add a per-block integer offset to u so blocks differ.

**Seen in.** Day tp-near, tp-grove and ring-sw; night pas-ave and civ-axis. Source: five-sided crown near line 105; no night wall darkening in the shader at line 133.

Files: `src/world/city/skyline.js`

## 4. California Blvd and Wilson have no lane lines; Wilson/California crosswalk is the wrong colour — done

materials · high · small · Campus edge, ground and air. No file shared with another entry.

The roads are a bare dark sheet. The main intersection has white bars, where the real one has yellow ladders with two yellow edge lines.

**Fix.** In wilson() (world/athletics/athletics.js:147-157) paint the four crosswalk legs yellow and add edge lines. In materials/surfacePixels.js draw centre and lane lines after the Road fill (before crossingPaint), which currently paints over them. The road mask has one paint channel, so tint centre lines yellow by a coordinate box as detail.js (near line 491) already does, or use a decal.

**Seen in.** lg-track, wilson-west and rsc-sidewalk show bare road. EKd2U2vM5dw 22/124 s show yellow ladders and double yellow lines.

Files: `src/materials/surfacePixels.js`, `src/materials/detail.js`, `src/world/athletics/athletics.js`

## 5. Walker and camera clipping: garden hedge, door cheek, flight camera lunges — done

collision · high · small · Movement. One branch for all four. Integrator rebakes surveys.

(a) The eye goes inside the Dabney Garden east hedge from both sides and the screen fills with leaf planes. (b) The Dabney west door cheek cap is sliced by the near plane. (c) The flight camera snaps onto the player when only a side probe grazes a roof corner. (d) The invisible map edge is treated as a wall by the camera.

**Fix.** (a) In gardenBarrier also block walkers below 1.8 m along z 6..36 within about .86 of x=25.3; keep the sidewalk bench at z=32 usable. (b) Widen the two cheek blocks from .6 to about .84 (dabneyEntrance.js:52). (c) In avatar.js:78-90 ignore side probes near the pivot, or require the centre line to be blocked too. (d) Let camera probes skip the |x|>495, z>561, z<-575 bounds while movement keeps them. Add tests.

**Seen in.** All four code paths confirmed by reading source. The symptoms come from the motion review's recordings, which I did not replay. The hedge is also listed as open in docs/exec-plans/active/photorealism-progress.md.

Files: `src/world/grounds/gardenWalls.js`, `src/world/dabney/dabneyEntrance.js`, `src/gameplay/navigation.js`, `src/gameplay/avatar.js`, `src/engine/lens.js`, `src/main.js`

## 6. Night lamps light only floors: walls, ceilings, planting and many finishes get nothing — done

night · high · medium · Campus-wide at night. Not alongside #7, #9, #11, #16.

Lit lanterns read as stickers on dark walls. Hedges, boulders, brick, granite and parked cars stay cold blue inside a warm pool.

**Fix.** Store the strongest bulb's height in an extra light-map channel (RGBA). For vertical and downward faces, sample without the receiver-height mask and apply N.L with a vertical falloff. Move the lamp add after the finish chain so panes 9-24 receive it, and add a per-vertex or per-instance lookup for shrubs, trees, hedge crowns and parked cars. Keep bronze (finish 14) diffuse from dropping below about .7 at night. Measure night frame rate.

**Seen in.** gym-sconce, dabney-stone, gt-match, dedic-porch night renders. glazing.js:463-464 calls litSurface only when worldN.y>.5, inside the last branch of the finish chain.

Files: `src/engine/lighting.js`, `src/materials/glazing.js`, `src/engine/build.js`, `src/world/grounds/shrubs.js`, `src/world/grounds/motorcourt.js`

## 7. Small night errors: dead sconces, glowing barn roof and plaza canopies, harsh amber — done

night · medium · small · Several places at night. Not alongside #6, #9.

Some fixtures never light (Dabney courtyard sconces, Wilson median lamp). The track barn's roof and outer walls and the South Lake canopy tops glow. Brick under lamps turns saturated orange.

**Fix.** Add #ecd2a0, #eac795, #e8dfc6, #ead7ae, #ead9a6, #eedba7 to the bulbs set in engine/lighting.js. Limit trackBarn.js:83 neutralWash(.14) to interior faces. Put an unlit quad just above each lit canopy quad (officeCourt.js:90). Soften poolColor from (1.26,.68,.26) toward (1.1,.74,.42) at about .8, and retune after #6.

**Seen in.** Night dabney-court (dead sconces), barn-flight, civ-low. The six colours exist in source and are absent from the set.

Files: `src/engine/lighting.js`, `src/world/athletics/trackBarn.js`, `src/world/city/officeCourt.js`

## 8. Signs, lettering, fountain spray and turtle rings stay day-bright at night — done

night · medium · small · Campus-wide at night. Not alongside #19, #30.

The orange Parking P, gold and white lettering, white fountain jets and pale wake rings look self-lit on dark walls and water.

**Fix.** One shared helper that scales colour by mix(1,.2,nightLight), with an optional poolLight lookup so lettering under a lantern stays legible. Apply to the unlit materials from sign() in kit/campus.js, entranceLetters.js:137, street signs (streets.js:305), spray (flow.js:27) and rings (turtles.js:19). Daytime is unchanged.

**Seen in.** Night hale-label, gdr-corner, mall-north. Unlit materials confirmed in all five files.

Files: `src/world/kit/campus.js`, `src/world/grounds/entranceLetters.js`, `src/world/grounds/streets.js`, `src/world/grounds/flow.js`, `src/world/throop/turtles.js`

## 9. Lit windows: half-lit doors and glow that cuts across panes — done

night · high · medium · Campus and Pasadena at night. Not alongside #6, #7, #13, #16, #39.

Two-pane windows and double doors often light one half. Wide glazing is lit by a 3.1 x 3.85 m world grid, leaving slivers and a dark band over the Jorgensen doors.

**Fix.** Choose one value per opening and pass it as the existing room argument of quad/box: hash (left,north,floor,bay) in pasadenaBays, one value per double door and per Braun door with fanlight. Light the Jorgensen lobby as one room, give each Lake Avenue window quad one value, and make ribbon-facade masks follow floor height and bay pitch. Finishes 17/18 wider than 4.8 m never light (source only); fix while there.

**Seen in.** windowGlow (lighting.js:46-51) is seeded per piece with 61% dark and returns -1 for wide panes. Night dabney-court, lake-gate, lake-street, jor-step.

Files: `src/engine/lighting.js`, `src/engine/build.js`, `src/materials/glazing.js`, `src/world/city/pasadenaBays.js`, `src/world/dabney/historicFronts.js`, `src/world/avery/averyBay.js`, `src/world/browne/browne.js`, `src/world/braun/braunPlaza.js`, `src/world/jorgensen/jorgensen.js`, `src/world/grounds/commons.js`, `src/world/city/lakeAvenue.js`, `src/world/city/officeCourt.js`

## 10. Placeholder shapes at focal points — done

geometry · high · small · Four spots. Not alongside #38 (athenaeumCourt.js).

The Athenaeum patio bust is a stack of black boulders. The Braun beaver planting is hexagon blocks with spikes around a few sticks. Feynman pendants look like eyeballs. Brown Gym high-bay lamps are irregular white polygons.

**Fix.** Model a smooth bronze head and shoulders in niche(); soft fescue tufts and a large woven nest in braunGarden.js; opal bowls on visible stems without the black dot; round lamps with housings in brownGym.js.

**Seen in.** ath-spine, gym-name, fe-lamps, sb-hang renders.

Files: `src/world/athenaeum/athenaeumCourt.js`, `src/world/braun/braunGarden.js`, `src/world/lectures/feynmanFittings.js`, `src/world/athletics/brownGym.js`

## 11. Public streets have no parked cars — done

geometry · high · medium · All perimeter streets. Not alongside #6 (motorcourt.js). Adds solids: rebake.

Wilson, California and Holliston are empty, while footage shows them lined with cars, often bumper to bumper.

**Fix.** Add kerbside rows reusing the instanced parked-vehicle variants, with gaps at crossings, drives and red kerbs. Start with Wilson, California and Holliston; moving traffic is out of scope.

**Seen in.** EKd2U2vM5dw 1161/3058/3372 s against lg-track, wilson-west, rsc-sidewalk. Rows in parking.js cover lots only.

Files: `src/world/grounds/parking.js`, `src/world/grounds/motorcourt.js`

## 12. Olive trees are straight poles with ball clumps — done

planting · high · medium · Olive Walk, courts and gardens. Contacts follow trunks: rebake.

The signature campus tree is five similar limbs in a narrow V with tight dark clumps. Real olives have a short twisted bole, a few crooked limbs and a broad hazy silver-grey crown.

**Fix.** Make 2-3 trunk variants with a fat irregular bole, 3 unequal bent limbs with forks, and smaller drooping sprays that bridge limb ends, tinted greyer. In the same branch, soften the blade-like root spikes and prism trunks by the Throop ponds.

**Seen in.** DTFS36IaRQ8 398/478 s and LDFTIZ-_b8c 1136 s against garden-mainwalk, court-arcade, court-sand; pond-spill for the trunks.

Files: `src/world/grounds/grove.js`, `src/world/grounds/oliveLight.js`

## 13. Planting beds are sparse clumps on mown lawn — done

planting · high · medium · Start with four beds. Not alongside #9 (browne.js).

Identical spiky cards and lollipop shrubs stand where footage shows continuous groundcover, hedges, river rock or mulch.

**Fix.** Add shared groundcover, strap-leaf, tall-stalk and river-cobble bed types, then apply them to: the Wilson/Del Mar name-wall bed (dense stalks, wood chips), the Linde sign bed (continuous white-flowering cover), the Braun Athletic Center Wilson frontage (cobbles and soil, not lawn) and the Browne porch (continuous hedge with tall shrubs).

**Seen in.** wilson-chen vs Kryy4JoY2iQ 1 s; lg-read vs 785 s; wn-wilson vs EKd2U2vM5dw 3021 s; dedic-porch vs jsdMGj31Jmg 14 s.

Files: `src/world/grounds/beds.js`, `src/world/wilson/wilsonMarkers.js`, `src/world/linde/lindeSigns.js`, `src/world/browne/browne.js`

## 14. South Houses cloister court lacks its twin stairs and iron-crested windows — done

geometry · high · medium · Showpiece wall seen from the cloister. Not alongside #29. Rebake.

A plain wall with small casements and a red door stands where there are two mirrored outdoor stairs, three grilled windows with iron crests, a landing and the Servery door.

**Fix.** In the 'across' branch of southFront() (z=133.28) build mirrored solid-sided flights with capped parapets and stepped drip blocks, three grilled casements with crest hoods, the panelled side door and low brick landing. Non-walkable is enough; add collision.

**Seen in.** TfPN7ouuvPQ 14 s, DTFS36IaRQ8 486-498 s, LDFTIZ-_b8c 1179 s. The source has only the regular bays and central door.

Files: `src/world/houses/southHouses.js`

## 15. Athenaeum dining room: grey wallpaper and pale walls instead of gold damask and mustard — done

interior · high · medium · One room. Not alongside #2, #27 (campusRooms.js).

The dominant colours are wrong, the gilded coffered ceiling is shallow and pale, and the large tapestry is absent.

**Fix.** First repaint damask() as olive-bronze and gold with a baroque motif and give code 061 a mustard wall (campusRooms.js, the const wall line). Then deepen and gild the coffers in vault() and add an original tapestry panel. Leave the chairs as they are.

**Seen in.** Room photo 061-0 and A9Yfk1XMoTE 106 s against ath-table and ath-print; no tapestry in athenaeumDining.js.

Files: `src/world/athenaeum/athenaeumDining.js`, `src/interiors/campusRooms.js`

## 16. Clay tile roofs turn flat orange from any height — done

materials · medium · small · All red roofs. Not alongside #6, #9 (glazing.js).

Drone footage shows strong barrel ribbing, tone variation, roof hatches and vents. The model's ridge shading fades out between 29 and 92 m.

**Fix.** Add a coarse stripe of about 0.5 m that survives to a few hundred metres, tilt the normal across it so sun shades it, and strengthen patchy colour. Add a few hatches and vents per South House wing in tileRoofs.js.

**Seen in.** P_-DLp0cdXI 218 s; the fade is in the tiled-roof branch of glazing.js. Hatch absence rests on the outer review's source check.

Files: `src/materials/glazing.js`, `src/world/houses/tileRoofs.js`

## 17. Outdoors feels deserted: nobody sits, groups or jogs — done

people · medium · medium · Campus-wide. No shared files.

Only solo walkers spaced far apart; outdoor tables and benches are empty. The jacket figure has a hard white strip down its chest.

**Fix.** Reuse the diningCrowd figure batches for seated people at terrace and bench seats, varying by hour. Allow pairs and threes and a few runners. Make the chest strip a flush open collar.

**Seen in.** broad-terrace and lg-track renders; walkers.js rejects routes within 35 m; diningCrowd is called only by two indoor dining rooms.

Files: `src/gameplay/walkers.js`, `src/gameplay/diningCrowd.js`, `src/gameplay/people.js`, `src/world/hameetman/terrace.js`

## 18. Chen facade at Wilson/Del Mar has the wrong cladding — done

geometry · medium · medium · One building. No shared files.

The real face is mostly solid red-brown panels with narrow tall windows and a climbing vine. The model has wide glass bands between blocks of dense louvres.

**Fix.** Rebuild the faces seen from the name wall as jointed red-brown panels with narrow vertical windows, keep fins only where footage shows them, and add the vine.

**Seen in.** Kryy4JoY2iQ 1 s and 9 s against wilson-chen.

Files: `src/world/chen/chen.js`

## 19. Resnick front is a box with flat, straddling letters — done

geometry · medium · medium · Signature building. Not alongside #8 (campus.js).

The real end is a tilted prow with fins that converge and cross, and freestanding grey-blue letters. The model has parallel fins and flat white letters cut across the planter edge.

**Fix.** Fix the lettering first (solid grey-blue letters standing clear of the coping, campus.js near line 483). Then tilt the end face and vary the fin angles in resnick.js.

**Seen in.** EKd2U2vM5dw 465 s against rsc-front.

Files: `src/world/resnick/resnick.js`, `src/world/kit/campus.js`

## 20. Hale arcade: one arch row, thin parapet — done

geometry · medium · medium · South end of Beckman Mall. No shared files. Rebake.

Footage shows a second arch row framing the bust, a tall solid wall above the arches, several dark beams per bay and railings across the bays.

**Fix.** Add the second row, raise the parapet well above head 4.68 / coping 5.15 (mall.js), add beams and railings, and update gallery collision in galleryPlan.js. Smooth the bust's head if budget allows.

**Seen in.** DTFS36IaRQ8 1188/1196 s against mall-north and hale-front.

Files: `src/world/hall/mall.js`, `src/world/hall/galleryPlan.js`, `src/world/hall/haleBust.js`

## 21. Athletics tennis courts are one flat tan-orange — done

materials · medium · small · Eight courts south of California. No shared files.

The real courts have two tones and orange shelters. The model uses #d58c61 for both apron and court, with dark green shelters. The throwing cage also reads as chain-link.

**Fix.** Separate apron and playing-surface colours (the 2024 walk shows dusty pink courts on grey; the drone footage differs, so follow the newest photo), make shelter roofs orange with the wordmark, and give the cage black square netting on silver poles.

**Seen in.** EKd2U2vM5dw 2690 s and P_-DLp0cdXI 8/52 s; single colour confirmed in tennis.js. Cage point is from the outer review, not re-checked.

Files: `src/world/athletics/tennis.js`, `src/world/athletics/courtModels.js`, `src/world/athletics/southField.js`

## 22. Pool deck has no orange canopies, and the water has no night look — done

geometry · medium · small · Swimming pools. No shared files.

About a dozen square orange canopies dominate the real deck. At night the water stays a flat saturated blue.

**Fix.** Add one batch of square orange pyramid canopies around the deck (poolParasols.js is a different terrace). Darken the water by about mix(1.,.3,night) with a dim sky reflection.

**Seen in.** P_-DLp0cdXI 59 s, EKd2U2vM5dw 2880 s; night water claim from the windows review and the shader it cites.

Files: `src/world/athletics/aquatics.js`

## 23. North Field stands: banner covered by a cypress, lawn instead of cobbles — done

geometry · medium · small · One area. No shared files.

A cypress hides the banner wording, the banner lacks its white logo half, beds are lawn rather than white river cobbles, and the bleachers are a solid stepped block.

**Fix.** Move the cypress to the right end, paint the crimson and white banner with an original beaver mark, lay cobble beds, and open the bleacher frames with a pipe guardrail.

**Seen in.** EKd2U2vM5dw 2951/2956 s against bat-home, nb-join, nb-rows.

Files: `src/world/athletics/diamondGarden.js`, `src/world/athletics/diamondSeats.js`

## 24. Wilson name walls: Spalding aggregate wrong, Schlinger wall missing — done

materials · medium · small · Two sign walls. No shared files.

The Spalding corner wall renders as streaked tan instead of pale exposed aggregate. Schlinger's low red-brown name wall is absent.

**Fix.** Give the wall box at spalding.js:247-248 a pale aggregate colour that maps to the existing aggregate finish (#d5c3a3 or close). Add a low lettered wall in the Schlinger bed in schlingerWalk.js, wired as powellMarker is if it needs sign().

**Seen in.** EKd2U2vM5dw 56 s vs wilson-spal; P_-DLp0cdXI 140 s; only bridge-member lettering for Schlinger in source. Pale trunks behind the Spalding wall also differ (tree list not included).

Files: `src/world/spalding/spalding.js`, `src/world/chemistry/schlingerWalk.js`

## 25. East Bridge entrance lacks its ashlar base and moulded surround — done

geometry · medium · small · One entrance. No shared files.

Smooth plaster runs to the ground with flat square pilasters, where there are coursed stone blocks and a stepped, moulded door surround.

**Fix.** Add jointed ashlar either side of the door with a moulded top, deepen the surround, and lighten the doors toward weathered oak.

**Seen in.** Kryy4JoY2iQ 667/674 s against eb-walk and eb-1920.

Files: `src/world/bridge/bridgeEntrance.js`

## 26. Lecture halls: rows barely curve; von Karman has no centre aisle

interior · medium · medium · Rooms 046, 074, 076. lectureTiers.js is shared with the room server: deploy and rebake.

Beckman Auditorium and BBB rows wrap strongly around the front in photos. Von Karman has a central aisle and many round downlights.

**Fix.** Raise the curve values (.014 for 074, .008 for 076) to match the photos, give 076 pale desk tops, split the 046 rows with an aisle, and replace its slab lights with downlights. Keep seat routes walkable.

**Seen in.** Room photos 074-0, 076-0, 046-0 against the renders and lectureTiers.js.

Files: `src/world/lectures/lectureTiers.js`, `src/world/lectures/lectureRooms.js`, `src/world/lectures/lectureFittings.js`

## 27. Fleming lounge and dining: ceiling, curtains, chairs and floor

interior · medium · medium · One house. Not alongside #2, #15 (campusRooms.js).

The lounge has a square wood coffer grid and closed curtains instead of dark beams on a pale ceiling with curtains parted on daylight. Dining has crossed-leg folding chairs and a pale tiled floor instead of four-leg stacking chairs on a dark seamless floor.

**Fix.** Rebuild the lounge ceiling and part the curtains. Replace foldingChair() geometry keeping positions, footprints and seat order, and paint a dark mauve-brown speckled floor over the dining area.

**Seen in.** 0GbKhrsqvkM 170/174 s vs fl-pool and fl-video; housing photo 057-1 for chairs and floor (dining render is from the indoor review).

Files: `src/world/fleming/flemingLounge.js`, `src/world/fleming/flemingDining.js`, `src/interiors/campusRooms.js`

## 28. River-cobble walls: square blocks at Tournament Park, none on Wilson by Morrisroe

geometry · medium · medium · South and west edges. No shared files. Rebake.

Tournament Park's wall reads as brick-like blocks with open lawn behind. The Wilson frontage lacks its tiered cobble retaining wall and grass bank.

**Fix.** Use the rounded fieldstone() helper from plant.js for the Tournament Park wall and piers, add a dense tree and shrub backdrop behind the fence, and build the Morrisroe cobble wall and bank with the entry left open.

**Seen in.** EKd2U2vM5dw 3131 s vs tp-near; 3058 s for Wilson.

Files: `src/world/athletics/tournament.js`, `src/world/kit/plant.js`

## 29. Fleming court loggia is built as stucco arches

geometry · medium · medium · Fleming inner court. Not alongside #14 (southHouses.js). Rebake.

Footage shows slender columns on a low parapet carrying a straight dark timber eave, with bright red window frames.

**Fix.** Give '057' a beam-and-column variant without arches or upper piers, add the capped parapet, and pass a red frame colour to southWindow for this court. Confirm which sides carry the loggia.

**Seen in.** 0GbKhrsqvkM 215-227 s; shared arched kit per the core review's source reading.

Files: `src/world/houses/residenceArcades.js`, `src/world/houses/southHouses.js`

## 30. No street lamps on public streets

night · medium · medium · Perimeter streets. Not alongside #8 (streets.js).

At night the roads have no lamp heads or pools, so the city edge looks switched off.

**Fix.** Instance pole luminaires at regular spacing on California, Wilson, Lake and Holliston with a lit lens and a baked ground pool.

**Seen in.** Night lake-street, lake-gate, pas-ave; pathLamps.js lists campus positions only.

Files: `src/world/grounds/pathLamps.js`, `src/world/grounds/streets.js`

## 31. Throop pond banks: faceted boulders and bare edges

water · medium · medium · Turtle ponds. No shared files.

Rocks are flat-shaded polyhedra and the banks are mostly bare lawn, where footage shows weathered rounded boulders and dense long strap-leaf clumps.

**Fix.** Smooth and vary the granite() meshes, mottle them warmer, and plant strap-leaf clumps along paths and banks. The reeds already exist.

**Seen in.** DTFS36IaRQ8 278 s against pond-shore2, pond-spill, slider-east2.

Files: `src/world/throop/pondBanks.js`, `src/world/throop/throopGarden.js`

## 32. Wilson labs: Powell-Booth aggregate wall and Merkin/Alles court

materials · medium · medium · Two entrances. No shared files. Rebake if pots are solid.

Powell-Booth's rough pale aggregate panels are smooth sand. The Merkin court lacks mauve paving, the hexagon-ring fence, tapered pots and the vine pergola.

**Fix.** Map the Powell-Booth end face to the aggregate finish with square joints. Recolour the Merkin treads and terrace, add hexagon rings and pots, and run vines() along the pergola.

**Seen in.** P_-DLp0cdXI 192 s; Kryy4JoY2iQ 1080/1084 s. Model side from the outer review's source reading.

Files: `src/world/wilson/wilsonLabs.js`

## 33. Caltech Hall Lookout walls are white instead of blue and olive

interior · low · small · One floor. No shared files.

The long core wall and the wall above the shelves are off-white; photos show periwinkle blue and olive-yellow.

**Fix.** Colour the core faces blue and the west end wall muted olive-yellow in readingRoom.js core(). Keep the coral wall.

**Seen in.** Room photo 032-5 against hall-tables and hall-north.

Files: `src/world/hall/readingRoom.js`

## 34. Bechtel common room and kitchen: plaster instead of concrete, no microwave

interior · low · small · One building. No shared files.

Photos show mottled cast concrete with tie holes on the ceiling and side wall, a red bench with a white table, and a white over-range microwave.

**Fix.** Apply a concrete surface to those faces, add the bench and table in place of the TV wall, and add the microwave above the range.

**Seen in.** Photos 014-2, 014-6 vs bech-social and bech-range; no microwave anywhere in src.

Files: `src/world/bechtel/bechtelCommons.js`, `src/world/bechtel/bechtelKitchen.js`

## 35. Indoor defects: pool pockets, counter guard, door gap, spiral stair

interior · low · small · Four rooms. No shared files.

Lloyd pocket cups sit on top of the rails. The Broad counter lacks its glass shelf and sneeze guard. Page House side doors stop short of their frames. Treehouse treads are solid wedges, not thin open ones.

**Fix.** Sink the pocket castings flush in railCorners(); add the guard on metal posts; close the door gap (check it is not an intended transom); thin the treads and open the risers.

**Seen in.** ll-walnut, broad-drinks vs RQnkawcabx0 327 s, ph-side, tree-rail vs photo 016-1.

Files: `src/world/houses/lloydBilliards.js`, `src/world/broad/broadCounter.js`, `src/world/houses/houseRooms.js`, `src/world/annenberg/annenbergStair.js`

## 36. Guggenheim gallery balcony is straight and columns smooth

interior · low · medium · One room. No shared files.

The real upper gallery edge is curved and the concrete columns are rough and pitted.

**Fix.** Curve the balcony edge, fascia and rail, and give the columns a pitted concrete surface.

**Seen in.** Photos 045-0/1 against gug-apron and gug-eye.

Files: `src/world/galcit/galcitGallery.js`

## 37. Hameetman upper lobby has the wrong furniture, walls and ceiling

interior · low · medium · One room. No shared files.

Footage shows blue-grey sofas, red stools, glazed meeting rooms, exposed ducts and curved linear lights; the model has a tan bench, plain walls and flat beams.

**Fix.** Swap the furniture, glaze the side walls and add ducts and curved luminaires. Also check the unsupported-looking white slab on the far stair wall. Spot matching from 360 video is approximate.

**Seen in.** 0aFjuSqW0qE 498 s against hameetman-lounge and hameetman-stair.

Files: `src/world/hameetman/hameetmanRooms.js`

## 38. Add the Athenaeum wellhead and the round campus-map table

geometry · low · small · Two objects. Not alongside #10 (athenaeumCourt.js). Rebake.

A carved wellhead under an iron arch and a tilted, lettered map table on a stone pedestal are absent.

**Fix.** Add both with circle contacts. Fix each position from a second view or aerial first.

**Seen in.** e677c7HmHZM 178 s and DTFS36IaRQ8 588 s; absence per the core review's source search.

Files: `src/world/athenaeum/athenaeumCourt.js`, `src/world/grounds/oliveWalk.js`

## 39. Off-campus context: generic South Lake boxes, no downtown LA on the horizon

geometry · low · large · Scenery. Not alongside #3, #9.

South Lake landmarks, shopfronts and lettering are missing, and the south-west horizon is a featureless line.

**Fix.** Model one or two South Lake landmarks with ground-floor shopfronts, and add a small hazy tower cluster at the correct bearing.

**Seen in.** P_-DLp0cdXI 52 s and ring-sw; South Lake detail from the earlier review, not re-checked.

Files: `src/world/city/lakeAvenue.js`, `src/world/city/skyline.js`, `src/world/city/civicHall.js`

## 40. Default day sky is full of streaked wisps — done

sky · low · small · All day views. Taste call for the owner. Not alongside #1 (sky.js).

Bright smeared streaks sit over a pale blue; footage mostly shows deeper clear blue or small cumulus.

**Fix.** Raise the fair-weather cover threshold, reduce horizon stretch in cloud() and deepen the zenith slightly.

**Seen in.** civ-axis, ring-ne, pas-ave renders.

Files: `src/engine/sky.js`

## Notes

MUST NOT RUN AT ONCE (by shared file):
- sky.js: #1, #40
- campusRooms.js: #2, #15, #27
- skyline.js: #3, #39
- lighting.js: #6, #7, #9
- glazing.js: #6, #9, #16
- build.js: #6, #9
- motorcourt.js: #6, #11
- officeCourt.js: #7, #9
- kit/campus.js: #8, #19
- streets.js: #8, #30
- lakeAvenue.js: #9, #39
- browne.js: #9, #13
- athenaeumCourt.js: #10, #38
- southHouses.js: #14, #29

A safe first parallel batch is #1, #2, #3, #4, #5, #6, #8, #10, #12, #14, #18 and #20.

Survey rebakes: #5, #11, #12, #14, #20, #26, #28, #29, #32 and #38 can change solids or seats. Rebake once after merging. #26 also needs a room server deploy.

CORRECTED OR REJECTED:
- "Wilson/California crosswalk missing" is wrong. wilson() paints it, but white.
- "No reeds or cattails" is wrong for the Throop ponds: pondBanks.js builds reeds. I did not check beside the Millikan pool.
- "Blank wall tour viewpoint" (hub-liftnear): I found no such name in src, so it looks like a capture pose only.
- The Fairchild vault "missing" claim was already known to be false and is not carried.

LEFT OUT:
- Not confirmed by me: Braun gym-approach paving overlay (may be the authored door mat), Resnick apron hump (may be real grade), East Bridge tower carving (photo not opened), Lookout frosted screens, Dabney library books.
- Too broad for one branch: "glass has no depth", "surfaces share one grain", "interiors are spotless".
- Minor: window light spilling onto paving.
- Owner's call: the late-dusk night sky, and the Browne porch panels glowing at night.

LIMITS: The renders are from ccfa87d. I assumed later commits (file moves and bug fixes) did not change appearance. Source paths and line numbers are from the current worktree. Nothing was run or rendered, so the proposed values are untested. Evidence lines say where I relied on another review's source reading. Scratch images are in /Users/omsanan/.claude/jobs/6f8ce5f7/tmp/synth/scratch/merge.

## Claims checked and rejected

- night-lamps: Lap pool glows cyan like daytime (aq-*, bg-roof): it is a Lambert surface under the night hemisphere only and is visibly dimmer than by day in the aq-lane crop. It looks saturated because blue albedo sits under a blue fill.
- night-lamps: Track and field lit with no source, towers dark: southField.js registers beam fixtures from its six towers, and net-hammer shows lit heads. From behind, the housing hides the lens.
- night-lamps: crown-hedge lamp head is black: the view looks down on the hood, and the lit rim of the bulb disc is visible in a crop.
- night-lamps: Barn ceiling tubes and panels glow white: deliberate, since trackBarn.js keeps them on and adds dusk emission. The amber floor under them is covered by the lamp colour item.
- night-lamps: Dining hall fascia panels glow like windows (dedic-*): deliberate uplit 'glass' boxes in browne.js. I did not compare them with a photo.
- night-lamps: Pools with no visible source (kerck-rose, eb-step corner, jor-porch): footprints are circles with no occlusion and many fixtures are out of frame. The Kerckhoff wall lanterns can reach past the parapet. I did not trace the eb-step or jor-porch pools to a specific fixture. Keep this in mind for the facing test in the wall-lighting fix.
- night-lamps: broad-terrace pool ends in a razor edge at the grass: mostly albedo contrast. Grass by the curb samples (23,37,25) against (15,31,23) far from lamps, so it is weakly lit.
- night-lamps: Parking lots and streets are pitch black: sampled lots and roads are dim navy, for example (18,28,49), not black. The only outdoor street-lamp builders I found are the signal masts and the median lamp. Adding lot lamps is a content decision that needs photos.
- night-lamps: White gym dome and pale walls or sand look too bright: this is pale albedo under night ambient, not a light fault.
- night-lamps: Distant city blocks read pale beige (pas-ave, civ-east): skyline.js fades the window grid to its average at range. It is not a lamp fault, and I did not investigate further.
- night-windows-sky: Too few stars, no stars, or a star over a cloud: city-sky mode limits stars to about magnitude 4 on purpose (sky.js:225), and clouds attenuate them by their cover.
- night-windows-sky: Backyard pools glow cyan (bat-high, pas-ave, lake-approach): crops show a muted dim blue, not a glow.
- night-windows-sky: Barn ceiling panels and tubes blaze at night: authored to switch up at dusk (trackBarn.js:87-96).
- night-windows-sky: Walkers vanish at night (lg-track, ten-banner, rsc-parkway): intentional turnout by hour (stroll.js:9-26).
- night-windows-sky: Thin dark lines across the jacaranda crown (crown-hedge): also in the day render, so not a day/night change; leave to a geometry pass.
- night-windows-sky: Tree sitting on a flat roof (lake-approach): reported as present day and night, so not a night theme; not checked further.
- night-windows-sky: Warm blotches on far terrain (civ, pas views): the town light map speckle, which reads as distant lights.
- night-windows-sky: Wholly dark facades on dabney-west and the Athenaeum: consistent with the 61% dark draw; dabney-west has lit windows higher up.
- night-windows-sky: Wall lettering nearly vanishing (Spalding, Browne): dark ink on a darkened wall; covered by the sign material item where relevant.
- night-windows-sky: Dark glass still reflecting daytime scenery (ka-near, lg-inscription): the reflection is cut to a few percent and barely visible at native exposure.
- motion: garden-mainwalk 13.5-14.75 walks through the low wall: rejected. The replay stops the walker on the wall's contact (z=18.48). The wall is about 0.73 m high and simply drops out of the bottom of the view.
- motion: garden-mainwalk 34.75-35.75 walks through the olive trunk: rejected. The camera passes beside the fork, with no cut bark in the frames and no near-plane cut on the replayed path.
- motion: garden-mainwalk 53-76 immobilised: ordinary behaviour. W is held into a tree contact with the hedge barrier to the east, and north stays free. It only looks bad because the walker is already at the hedge (first item). The 77-82.9 claim is that same hedge, merged into the first item.
- motion: Stutter during turns (kerck-both, ld-aisle, tp-drive): rejected as an artefact of the slowed copies. The 25 fps sources have no repeated frame in any turn window. The held frames exist only in the -slow.mp4 files, which take 32 samples per source second.
- motion: kerck-both 2.2-3.8 walks through the rose hedge: rejected. The walker stops at x=-216.0, outside the leaves (face about -215.85), with no near-plane cut. The 0.8 m hedge leaves the bottom of the frame.
- motion: kerck-both 22.5-30 bushes and portico column: rejected. No foliage instance is on the replayed path, and the column is not sliced.
- motion: lake-street 55.7-57.5 through a palm trunk: ordinary. The beaver passes 1.0 m from the trunk axis, through fronds only. Separately, upright palm trunk contacts stop at 75% of tree height (engine/build.js:1477), so the top quarter is not solid; this flight did not hit it.
- motion: lake-street 60.5-61.8 second palm: rejected. The palm top is 8.6 m above ground and the beaver flies at 12 m, so it is only screen overlap.
- motion: ld-aisle 55.5-68.5 walks through a dining table: rejected. The replay against the room blocks has the walker sliding along the chair solids at x=1.36 and never inside a table footprint.
- motion: ld-aisle ceiling vent shimmer: rejected. Consecutive source frames of the near and far grilles are essentially stable.
- motion: mall-mid 52.5-53.7 pedestrian walks through a trunk: not supported. The nearest pedestrian route to any Dabney-front trunk is 1.68 m, so he is most likely behind the tree. His exact position was not reproduced.
- motion: mall-mid 54.5-56 and 61.8-62.8 pedestrian walks through bushes: not supported. No pedestrian route near Dabney enters a foliage instance.
- motion: mall-mid bushes and branches passing through the camera: ordinary, since foliage is not solid.
- motion: pond-shore2 28-47 wedged inside a tree: rejected. The walker stops on the trunk contact, the nearest bark is about 0.36 m away and nothing is cut by the near plane. The view is pitched down, so bark fills it, and the walker can turn away.
- motion: sfl-west 25-31 walks through the service desk: rejected. The replay never enters the desk footprint; the walker rounds its corner and the eye looks over the 1 m counter.
- motion: sfl-west 3-15 self-checkout: ordinary. The walker is stopped 0.22 m short of the counter and slides slowly because the heading is almost square to it.
- motion: sfl-west 40-42 walks through a printer: rejected. The walker stays outside both printer footprints and the lids pass below.
- motion: tp-drive 44-44.8 walks through a tree trunk: rejected. The trunk passes along the right edge, intact, in the 44.75, 44.875 and 45.0 frames.
- motion: tp-drive fence picket shimmer and Morrisroe louvre moire: not confirmed. Consecutive source frames at near and middle range show continuous, stable lines.
- core: Earlier West Patio finding 'no fabric roof or chandelier': the draped satin with fringe and the chandelier in e677c7HmHZM look like wedding dressing, so they should not be modelled. This is a judgement from the footage, not from an open-sky shot of the same court.
- core: New notes on Beckman Auditorium need no work: the panelled drum relief, hanging globe-cluster lamps, scalloped eave openings, finial and four round basins are all built (world/kit/campus.js, world/beckman). Source check only; no render frames it.
- core: New notes on the Beckman reflecting pool need no work: the blue, rust and gold tile mosaic, arcing side jets, coping, benches, lamps and hedges are built (world/grounds/genePool.js). The Beckman Institute shell fan, lettering and vine arcade are in world/beckman/institute.js.
- core: The Fleming cannon and the tall French doors in the cloister court, both described in the new notes, are already modelled.
- outer: Earlier review, Alumni Swimming Pool group: the 'ALUMNI / SWIMMING POOL' wall lettering is not missing. alumniWall.js engraves both lines and builds the thin vertical pipes, and engine/build.js:744 calls it on the Brown Gym face. The four aq views do not frame it.
- outer: Same group: the orange ribbed panel by the lettered wall is also modelled (orangePanel in alumniWall.js:29-36). It was not framed.
- outer: Earlier review, Track group: the throwing pad is not a bare square. athletics.js:88-97 paints the throwing circles, and the ring is visible in net-hammer.jpg when cropped. The reference (IOJObPpPlag 77 s and 108 s) confirms a pad with a circle.
- outer: Model notes asked for the Beckman Auditorium drum scoring, flared columns, perforated eave and quatrefoil fittings. All are in the source (kit/campus.js:115-296, beckman/auditoriumPlan.js), so nothing to report.
- outer: Model notes asked for the CALTECH turf wordmarks, Linde observatory and sunburst front, Keck's dark stone name panel, Moore Walk brick, Merkin arcade vines and the weight shed. Each is modelled in the source or renders.
- indoor: Earlier ranked #10 / Browne dining 'no ochre panels, cove light or framed pictures' is wrong. diningFurniture.js:189-211 builds ochre piers, three framed prints, sconces and a cove strip on the south wall (x about +9), and .cache/realism/coordination/youtube-2026-12-30/comparisons/browne2/browne-perch.jpg and browne-highs.jpg show them. The browne-seating view looks the opposite way. What remains is minor: they are on that wall only, and the piers are plain rectangles while NEQ6OOemCjQ @516 s shows stepped shoulders.
- indoor: Earlier Lloyd dining 'gong is extra' is wrong: the gong on its frame is clearly in 0GbKhrsqvkM @381 s and @396-406 s, near the serving end beside the mural.
- indoor: Earlier Athenaeum 'bare wood splat-back chairs should be burgundy upholstered' should not drive a change: A9Yfk1XMoTE @106 s (June 2026) shows dark wood vase-splat chairs like the model's in the room, alongside banquet chiavari chairs.
- indoor: Earlier Athenaeum 'dark blue and gold damask' is misleading as a fix target: June 2026 footage reads gold on olive-brown (see the Athenaeum item).
- indoor: Place note that the Fleming dining coffers should be very dark brown: the 2022 Housing photo shows honey-brown coffers much like the model. The darkness in 0GbKhrsqvkM is largely exposure.
- indoor: Place note of a wood-slat ceiling dining hall (0GbKhrsqvkM @383-391 s) should not be applied to Lloyd dining: the mural and gong shots (@378-406 s) show Lloyd's cream ceiling with square troffers. I could not confirm which house the slat room is.
- city-people: Earlier finding ranked 17, South Lake part only: the stone-based mid-century block and street trees are modelled (lakeAvenue.js bullocks() and allees/lakeCrowns) and show in lake-set and pas-ave. Shop lettering and storefront detail are still absent, and the generic-box part stands.
- city-people: Tall fan palms along the campus-edge streets are not missing: they appear in lg-track and wilson-west.
- city-people: Fountain jets and the reflecting-pool sculptures are not missing: flow.js, waterForms.js and relief.js model them, although most day renders do not frame them.
- city-people: Traffic signals and street-name signs are modelled (streets.js streetObjects and streetLights).
- city-people: The San Gabriel Mountains and the City Hall dome silhouette are modelled (valley terrain, civicHall.js); no significant difference was confirmed.

## Not checked

- night-lamps: Nothing was rendered or run, so all frame-cost statements are estimates.
- night-lamps: Unregistered fixtures at the Dabney north end, Chen lane, olive-lab bollards and hill house porches are confirmed in source only.
- night-lamps: Pool-deck and gym-annex floodlight heads are unlit. I do not know whether they would be on at 9:30 pm.
- night-lamps: court-sand posts: the bases of the nearer ones are hidden behind a raised wall, so I could not confirm whether they cast pools.
- night-lamps: Out of scope and not assessed: sky and horizon glow, random per-pane window lighting (split windows, one lit door leaf), and the motion and collision findings.
- night-lamps: Reference videos were not consulted for real night-time lamp colour or placement.
- night-windows-sky: Code only, no 9:30 pm view shows it: the Millikan/Hall reflecting pool fallback mixes toward a daylight blue with no night term when its reflection is off (relief.js:600-602).
- night-windows-sky: Code only: glazing finishes 17 and 18 wider than 4.8 m can never light, because their shader branch uses max(0, glow) and skips the room mask (glazing.js:289 onward).
- night-windows-sky: Whether the Brown Gym upper band should glow (oval-east, bg-roof): it appears to be screen or grille panels rather than glazing, and I have no night reference.
- night-windows-sky: Lamp light spill, ground pools, lit sports fields and the motion-* jobs were outside these themes.
- night-windows-sky: Reference videos: only sparse frames from three of them; no night photo of the campus buildings was found or searched for beyond those.
- motion: Real frame pacing at 60 fps on the GPU: the Playwright recordings cannot show it either way.
- motion: Fine aliasing at long range, including the Morrisroe shrub sparkle (tp-drive 64-78 s): the 1280x720 compressed recordings are not a fair test.
- motion: The exact positions of pedestrians such as Theo: only their routes were checked.
- motion: The replays leave out parked carts and people as obstacles, and use fixed frame steps, so positions are close to the recordings but not frame-exact.
- core: No rendered view covers the South Houses courts, Olive Walk, Beckman reflecting pool and Auditorium, Beckman Mall, Athenaeum west lawn or the Caltech Hall tower; those places were compared as video against source only, or not at all for fine appearance.
- core: Night and motion in these places were not assessed.
- core: Already in the earlier findings and not repeated: grey stucco, sparse planting beds, pond boulders and trunks, Hale arcade second arch row, parapet and bust (frames at 1189-1200 s confirm the second row), and the faceted Athenaeum capitals.
- core: Church interiors in the wedding films are off campus and not modelled.
- core: The long north-campus arcade and twin-stair courtyard in LDFTIZ-_b8c at 444-560 s (possibly the Avery area) were not compared.
- core: Athletic fields, north-campus laboratories, service yards and off-campus streets are outside this share.
- outer: Tournament Park interior (sunken trail, cobble pillars inside, ivy fences): tournament.js says the walking boundary ends at z=561, so the interior is not modelled for visitors.
- outer: Streets and houses beyond the campus edge (Arden Road, residences across Wilson and Holliston) and temporary construction zones in the footage.
- outer: Campus roofs from altitude in general: no current render gives an aerial view of the laboratory core, so solar arrays and roof plant were only checked in source, not compared by eye.
- outer: No current render frames the Athletics tennis courts, the Wilson crossing, Powell-Booth, the Alles terrace, Schlinger's front, Morrisroe's frontage, Moore Walk, Holliston Avenue, Michigan Avenue or Beckman Auditorium outside. Findings there rest on source plus reference frames and should be confirmed in the running app.
- outer: Night athletics route, the Midnight Madness servery (dining interior) and the graduate lab interior were not reviewed.
- outer: Seasonal planting (blue and white agapanthus in the summer walks), directory pedestals, blue-light call posts and drinking fountains: noticed in footage but not verified thoroughly enough to report.
- indoor: Fleming dorm corridor and dorm room (0GbKhrsqvkM @143, @155): no corridor or bedroom modelled for 057.
- indoor: Lloyd lobby and stair, vending alcove, striped and mural corridors, and dorm room (@277-341): only the billiards room and dining hall are modelled.
- indoor: Athenaeum walnut-panelled hall, library or study, entrance foyer and upstairs suites (wedding videos): only the main dining room and Einstein Suite are modelled.
- indoor: Classrooms and lecture halls I could not tie to a modelled room (RQnkawcabx0 @487, @595, @911; IOJObPpPlag @9).
- indoor: East Bridge 201 before renovation and its prep room (L_xP1LLYjAQ): the model shows the post-renovation hall.
- indoor: Weight room (RQnkawcabx0 @175): not modelled as a room.
- indoor: Residence corridors and lounges with no identified modelled room (NrOncqctEoM @36, @44; RQnkawcabx0 @37).
- indoor: Humanities building vestibule and coffered lobby, Behavioral Biology corridor and curved academic corridor (0aFjuSqW0qE @288, @150, @444): not modelled.
- indoor: Avery Interhouse party hall (Ibg3EVRu8bk @52, @149): frames too dark to compare.
- indoor: Graduate lab group: its notes are exterior shots. CAST and Endres lab videos have no notes in places.json and were not checked.
- indoor: Off-campus interiors (department store, cafes, church): not modelled.
- city-people: Old Pasadena, Colorado Boulevard, Paseo Colorado, Civic Center, Memorial Park, Central Park and Castle Green at street level: the model has only distant massing there.
- city-people: South Lake storefronts, Burlington Arcade and department store interiors at street level: Lake Avenue is scenery beyond the walkable area.
- city-people: Commencement, wedding, move-in and Midnight Madness crowds and dressing: these events are not modelled.
- city-people: Empty interiors (libraries, lecture halls, gym): already covered by earlier finding 30.
- city-people: The Wilson/California intersection in a render: no existing view frames it.
- city-people: Rain, marine layer, sunset colours and the night sky were not compared against frames.
- city-people: Walker counts and motion in the running app: no browser or render was run.

# Night and motion recheck, 2027-01-01

Gemini's 168 serious night notes and 16 motion notes, checked against the current build: 96 night notes were already fixed, 19 were not defects, 51 still showed and 1 was unclear. Of the motion notes, 5 were fixed, 8 were not defects and 3 still happen. Street lamps are already entry 30; the recheck extends it to the large Pasadena lots and avenues.

## 41. Fleming and Ricketts fronts: lanterns do not light their own stucco

small · noticeable

portal() applies the vestibule bounce b.uplight(start, ...) to everything built since before walls(), including the two tall front wall boxes (values 0.050-0.088, and 0.076-0.211 on the box over the door). glazing.js:507 gives lamp-map light only where glow<=0, so the stucco gets none, although the map holds 160/255 at that wall. The stone surround, added later, is lit. This causes the cool stucco behind the lanterns, the warm wash up to the eave, the hard-edged vertical strip over the door and the cool vestibule walls beside a tan vault. Verified by running portal() and sampling the built light map. Ricketts shares the code. Left over after entry 6 (marked done), which did not cover this cause.

**Fix.** Keep the front-face vertices out of the uplight (return 0 where v <= house.face + 0.001), and drop or narrow the vestibule uplight on plaster so the pendant's lamp-map light reaches the side walls. Render-check the vault-to-wall seam. Check other positive b.uplight ranges (cloister.js, ricketts.js) for the same gate.

**Seen in.** fleming-corner2, fleming-lintel, fleming-profile, fleming-upper2

Files: `src/world/houses/housePortals.js`, `src/materials/glazing.js`

## 42. Walkers stick on round tree trunks

small · noticeable

Reproduced headless with move() and obstruction(): at the olive, headings 90-270 degrees give no movement over 60 frames (a pocket between the trunk and the hedge barrier; north stays free). At the pond tree, headings 0-90 give none. move() tries only the x step and then the z step, so on the diagonal side of a circular contact both are refused although the tangent is open.

**Fix.** When both axis steps are blocked, try the step rotated about 30 and 60 degrees each way, scaled by the cosine, and take the first clear one. Leave slide=false (bikes) as it is, check flight and the connected-room step still agree, and add a test with a circular contact.

**Seen in.** motion: olive trunk and east hedge (24.29, 27.57), motion: pond-side tree (28.67, 69.45)

Files: `src/gameplay/geo.js`

## 43. Parking garages and the field garage mouth are black

small · noticeable

Confirmed: every deck bay of the large garage on the right in rsc-sidewalk, and the far structure in rsc-parkway, is black. The ramp mouth in sbo-ramp is a flat black rectangle in the middle of the view. Holliston bays are backed by a '#272523' quad and the drive ends in a '#373837' wall, neither with any night light (the mouth is also dark by day, by design).

**Fix.** Give the bay backing and soffit a dim warm wash with b.uplight, or thin lit strips under each slab, and a dim lit interior panel at the drive mouth. Avoid real bulb fixtures on upper decks: the light map has no occlusion and would throw pools outside.

**Seen in.** rsc-sidewalk, rsc-parkway, sbo-ramp, sbo-plaza

Files: `src/world/holliston/hollistonGarage.js`, `src/world/athletics/parkingDrive.js`

## 44. Campus lots, drives, patios and a statue have no lamps at all

medium · noticeable

Confirmed in all but rsc-front's far side: the gym drive and lot, the Avery patio and courtyard, the plaza by Kerckhoff and the Resnick forecourt have only blue ambient and window glow. The Braun beaver statue is near-black (8,6,7 against 43,38,34 by day) and the light map reads 0 at its position. Not a numbered entry; the earlier review set lot lamps aside as needing photos of the real fixtures.

**Fix.** From photos, add the real fixtures (post lamps, porch and patio lights) to pathLamps.js or the building builders. Add a small low uplight at the beaver statue, or if none exists in life, a slight night lift for bronze (finish 14).

**Seen in.** gdr-arrow, gdr-corner, bg-roof, avf-patio, avx-air, kerck-landing25, rsc-front, gym-name

Files: `src/world/grounds/pathLamps.js`, `src/world/braun/braunGarden.js`, `src/world/avery/avery.js`, `src/materials/glazing.js`

## 45. Tennis floodlights glow but the courts stay dim

small · noticeable

Confirmed: the heads glow, with only small pale pools on the courts. Measured on the built light map, only 15% and 9% of the two court sites get meaningful light and the court centres read 0. The lenses are ordinary '#fffae3' bulbs, so each footprint is capped at 6.8 m (lighting.js:347) under heads 8.3 m up beside the court. southField.js instead registers wide aimed beams.

**Fix.** Push beam entries [x, top, z, radius, power] from each pole toward its court half, as southField.js does, and tune the radius and power in a render. Whether these courts are lit at 9:30 pm in life is not verified.

**Seen in.** ten-banner, ten-seat

Files: `src/world/athletics/courtModels.js`, `src/engine/lighting.js`

## 46. Navy horizon band and tan far blocks at night

small · noticeable

Confirmed: a hard saturated navy strip (25,37,72) sits under a warm grey sky (63,56,63). valley.js fades far terrain toward the night fog colour 0x26375e (sky.js:204), but the city-sky horizon is brownish grey. Separately, distant blocks read as flat warm tan because skyline.js averages the window grid to .094 of warm emission over whole walls (left over after entry 3).

**Fix.** At night, fade the far terrain toward the sky's horizon colour instead of the navy fog, and lower or cool the averaged window term at range. Compare ring-se and civ-east; leave day and dark-sky mode unchanged.

**Seen in.** ring-s, ring-se, ring-sw, ring-w, civ-east

Files: `src/world/city/valley.js`, `src/engine/sky.js`, `src/world/city/skyline.js`

## 47. Lit doors and glazing cast no light outside

medium · noticeable

Confirmed: arched doors glow amber while the brick porch, pots and stucco in front stay dark blue; Resnick's glazing stops abruptly at the concrete and steps. Windows are emission only and add nothing to the light map. The fix list left this out as minor.

**Fix.** Register weak, wide beam entries just outside the few large ground-floor openings (garden doors, Resnick entrances), tied to whether that opening is lit.

**Seen in.** garden-threshold, rsc-front, rsc-parkway

Files: `src/engine/lighting.js`, `src/engine/build.js`, `src/world/resnick/resnick.js`

## 48. Lamp pools are too strong and pass round corners

medium · noticeable · follows entry 7

Confirmed: the Fleming brick plaza is orange and brighter at night (117,74,54) than by day (70,58,58), and East Bridge paving is brighter than its daytime shade (164,140,127 against 137,136,144). The light map stamps plain circles with no occlusion, so tint leaks past corners (faint at wn-entrance) and patio chairs cast no shadow. Entry 7 asked for a softer pool colour and a retune after entry 6; the progress log also lists light through thin walls.

**Fix.** First lower ground-pool strength (the 183 peak or poolColor) to about .75 and compare. Later, if wanted, skip light-map texels whose line to the bulb crosses a wall contact. Furniture shadows are not worth the cost.

**Seen in.** fleming-corner2, eb-step, wn-entrance, broad-terrace

Files: `src/engine/lighting.js`

## 49. South Lake plaza canopies show glowing stripes and rims

small · minor · follows entry 7

Confirmed in crops: pas-plaza shows cream stripes through the canopy tops (depth fighting between the lit quad and the unlit one 0.3 m above), and pas-south shows a thin lit rim from above. The entry 7 fix is in place but not sufficient at this distance.

**Fix.** Inset the lit quads from the unlit top by a few tenths of a metre and widen the gap to about 0.6 m, or drop the canopy uplight.

**Seen in.** pas-plaza, pas-south, pas-court

Files: `src/world/city/officeCourt.js`

## 50. Broadleaf crown cards seen edge-on draw as dark wires

small · minor

Confirmed in the day render too: thin straight dark lines cross the jacarandas, one reaching the beaver's hand. The edge-on fade at grove.js:186-190 runs only for olive crowns (if (mature)). The earlier review left this for a geometry pass.

**Fix.** Apply the same edge-on alpha fade to the other spray crowns, then check from above and at range that crowns do not thin noticeably.

**Seen in.** crown-hedge

Files: `src/world/grounds/grove.js`

## 51. Top quarter of upright palm trunks is not solid

small · minor

Reproduced: flightBlocked on the trunk axis is true 9 m above ground and false from 11 to 15.5 m. build.js:1495 stops upright trunk contacts at 0.75 of tree height, while a palm shaft runs to the full height. Fronds passing through the beaver are expected, as foliage is not solid. The fix list mentions this only under its rejected claims.

**Fix.** Use the full height for palm contacts (k === 1), then run the route and survey tests and rebake if they report stale data.

**Seen in.** motion: palm at (-427.7, -30.25)

Files: `src/engine/build.js`
