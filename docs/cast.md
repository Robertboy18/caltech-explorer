# CAST Aerodrome lobby

Open `#inside-046-1` or choose **CAST · Aerodrome lobby** from the space picker in
Von Kármán. The original lecture hall remains at `#inside-046`. These visits
share a building number. The picker does not establish a connecting corridor.

## Evidence and scale

Reviewed December 30, 2026.

- [CO Architects](https://coarchitects.com/projects/interior-design/caltech-center-for-autonomous-systems-technologies/)
  places the remodel on the first floor of the 1940s building. The project
  photographs give opposing views of the stair, case, closed lift, meeting
  table, donor wall, ceiling fins, stools and workshop doors.
- [MATT Construction](https://www.mattconstruction.com/projects/higher-ed/caltech-cast/)
  and the [opening photo tour](https://magazine.caltech.edu/post/cast-a-photographic-tour)
  show the canopy spanning the former courtyard, the older windows above
  the flight space, the overhead rails, utilities and rolling test stand.
  A May 2025 tour confirms the glass boundary, floor grid, dark fan bank
  and workshop equipment. Displays and equipment vary between views.
- [CAST Facilities](https://cast.caltech.edu/facilities) specifies a
  10 by 10 ft fan array (3.048 m square) with 1,296 fans and a 41 ft
  (12.50 m) high arena. A single mipmapped texture represents the array.
  The site gives over 1,500 sq ft. The [2017 fact sheet](https://mediaassets.caltech.edu/documents/6574/cast_fact_sheet_wlkGhdK.pdf)
  quotes a larger figure. The visible court section of about 141 m² is an
  estimate. The sources do not establish identical survey boundaries.
- The placement of the case opposite the two glazed bays, dark floor,
  white exhibit lighting, ochre stools and yellow workshop wall are well
  supported. The 9.7 by 11.56 m lobby, 3.16 m ceiling, stair run, table
  layout, sight lines and view of trees through the windows use photo
  proportions. Wall relief, donor marks and the display model are illustrative.

Walk past the exhibit to the doors by the relief, try the four seats or
leave at the stair landing. The workshop and flight bay are views through
the glass. The lift and neighboring rooms stay closed. The simulation
makes no claim about visitor access. A room server without the corresponding
interior survey should offer only the lecture hall.

`tests/castLobby.test.js` checks the view through the doors, lighting,
supports, disposal and circulation. `tests/buildingSpaces.spec.js` exercises
the picker, seating and walk-out in the browser.
