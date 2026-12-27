// Both a saved camera and a substitute multiplayer arrival should stay in
// the room until the visitor deliberately crosses a threshold.
export function atRoomExit(room, p) {
  return room.exitGap?.(p) < .56 || !!room.exitTo?.(p) || !!room.leaveAt?.(p) ||
    (!room.exitTo && !room.leaveAt && p.z > room.exit && Math.abs(p.x) < 1.2)
}
