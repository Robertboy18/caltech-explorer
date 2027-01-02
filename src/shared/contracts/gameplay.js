// Shapes that cross module or ownership boundaries. Types only: nothing here
// runs, and the modules named stay the authority on behaviour.

/**
 * What a room can do, told to each visitor as they join. An absent feature is
 * never offered or sent, so old and new builds can share a room.
 * @typedef {{moveFrames?:boolean, football?:1, buildingSpaces?:boolean,
 *   librarySpaces?:boolean, extendedVisits?:boolean, techHub?:boolean, castGallery?:boolean, lloydDining?:boolean,
 *   tours?:1, phones?:1, headings?:1, races?:1, hideseek?:1}} RoomFeatures
 */

/**
 * A parked or driven cart in the room snapshot. `to` is the stop-table key the
 * driver is heading to, kept only while they are at the wheel.
 * @typedef {{x:number, z:number, yaw:number, driver:number|null,
 *   passenger:number|null, to?:string}} CartState
 */

/**
 * A destination. `stop` (or a `slug`) names it in gameplay/tours/stops.json;
 * only that key is ever shared or stored. A tour or race sets `passing` on its own.
 * @typedef {{name:string, short?:string, code?:string, x:number, z:number,
 *   i?:number, stop?:string, slug?:string, passing?:boolean}} Destination
 */

/**
 * A way in, from wayfinding/approaches.js. Room arrivals and drive endings are
 * measured from `position` (x, z in metres).
 * @typedef {{position:[number,number], name?:string, face?:number, entry?:boolean}} Entrance
 */

/**
 * gameplay/navigation/drive.js: the road part, then `walk` metres to `goal`.
 * directions adds `drive: true`, `place` and `marker`. The host page may supply
 * `world.cartBlocked(x, z)`, the cart's own collision rule.
 * @typedef {{line:[number,number][], goal:Entrance, walk:number, metres:number}} DriveRoute
 */

/**
 * `tour` in the room snapshot, or null. The room decides `here`.
 * @typedef {{id:number, leader:number, stops:string[], index:number,
 *   paused:boolean, members:number[], here:number[]}} TourState
 */

/**
 * `race` in the room snapshot, or null. `gate`, `time` (ms) and `out` are keyed
 * by member id; `go` and `ended` are room times. The room referees.
 * @typedef {{id:number, course:string, host:number, entrants:number[],
 *   go:number|null, ended?:number, gate:Object<number,number>,
 *   time:Object<number,number>, out:Object<number,string>}} RaceState
 */

/**
 * Sent only to its owner, never in the snapshot.
 * @typedef {{type:'phone', off:boolean, blocked:number[],
 *   contacts:{id:number, state:'ok'|'sent'|'asked'}[]}} PhoneView
 */

/**
 * One text, sent only to its two ends. Never stored by the room.
 * @typedef {{type:'text', from:number, to:number, text:string}} TextMessage
 */

// Typing focus: every text field added for gameplay lives in the room dialog,
// and the page ignores movement keys while a dialog is open. A field outside
// it needs a shared focus signal from the page first.
//
// Audio: gameplay emits no sound events. Calls and narration will need them,
// agreed with the soundtrack's owner before either side relies on one.

export {}
