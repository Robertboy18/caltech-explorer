# Feynman Lecture Hall

Start at the **1920** portal of [East Bridge](directory.md) with `#at=-43.75,146,-1.57,0,0,0,first`. Press **E** or tap **Enter Feynman Lecture Hall**. The shorthand `#inside-033E` opens room 201. The office at `#inside-047` is a separate historical scene.

Search for **Feynman Lecture Hall** on the map. Walking, cycling and flight directions target the east portal. The north and west approaches still identify East Bridge. In a shared room, [the room server](alpha.md#optional-interiors-in-shared-rooms) must advertise `eastBridge` for the hall to open. On an older server the exterior is visible and you can visit the hall in solo mode.

Walk beside either bank of seats. The middle landing runs across the room. The end chairs in each row offer **Sit down**. Try the upper aisle at `#room=033E,main,-5.29,5.86,0.42,-0.29`, or look back from between the demonstration benches at `#room=033E,main,0,-5.81,3.13,0.355`. Both exits on the right as you face the board return you to the point of entry. Travel through the lobby and exterior stairs is compressed into that transition.

## What supports the scene

| Evidence | Use and limits |
| --- | --- |
| [Caltech East Bridge second floor](https://lisa-sprint-2024.caltech.edu/documents/28178/EAST_BRIDGE-Floor_2-2024.pdf#page=1), January 2024 | Room 201, adjacent preparation area, east teaching end and south doorway. The drawing scale suggests a clear span of about 13.4 m. The classroom area on this sheet alone does not describe the whole sloped auditorium. |
| [Special Projects Group renovation album](https://www.flickr.com/photos/driverspecialprojectsgroup/albums/72157631667314248/), February 2012 | Nine views after the September 2011 work. The project description gives 2,375 square feet and 250 seats. The teaching wall, two benches, door positions, paired aisles, blue upholstery, square ceiling panels, luminous bowls and three projectors are visible across views. |
| [Caltech coverage of the science plays](https://www.caltech.edu/about/news/science-driven-plays-put-reason-and-emotion-on-display), May 29, 2026 | Two views support the blue chairs and dark backs, black rear clock, cabinet and blue plaque by the demonstration doors. The article also shows other spaces. The clock follows simulator time. |
| [Caltech venue information](https://amt.caltech.edu/resources) | Cross-check for the hall's identity. The photo index lists the public source groups separately. |

Earlier footage shows a different seat finish and demonstration equipment before renovation. Those details are excluded from this scene. The sketch of circular motion on the boards is illustrative. The framed print, cabinet contents and portable equipment that cannot be placed confidently remain unspecified.

## Estimates and checks

The reconstruction uses a 13.4 by 13.8 m room, approximately 6.9 m high. Depth, risers, tread widths, stair lighting, upper landing, lamp sizes and wall offsets are estimates. Thirteen rows contain 220 visible chairs, including 26 usable aisle seats. Row spacing leaves room for a level crossing and the upper doorway. The model deliberately leaves out the preparation rooms and unverified corridors.

Use `tests/feynmanHall.test.js` for sight lines, wall and stair contacts, seating, tier heights, exit clearance, the outdoor return pose, clock hands and geometry limits. `tests/feynmanHall.spec.js` covers entry from the exterior, the returning prompt and sitting in the upper bank. The local and shared floors both use [lectureTiers.js](../src/world/lectures/lectureTiers.js). A change to seats, doors or room bounds also needs a fresh shared-room survey.
