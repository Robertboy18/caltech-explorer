// Room surveys historically stored [centreX, edgeZ, halfWidth] for
// south-facing exits. Preserve those tuples and tag other orientations.
export function crossesExit(zone, x, z) {
  if (!zone) return false
  const [u,v,half,edge]=zone
  // East Bridge has a lower double door and an upper stair door.
  if (edge==='east') return x>u && (Math.abs(z-v)<half || Math.abs(z-zone[4])<zone[5])
  if (edge==='west') return x<u && Math.abs(z-v)<half
  return (edge==='north-south' ? Math.abs(z) : z)>v && Math.abs(x-u)<half
}

export function doorExit(...exitZone) {
  return { exitZone, leaveAt:({x,z})=>crossesExit(exitZone,x,z) }
}

// Both a saved camera and a substitute multiplayer arrival should stay in
// the room until the visitor deliberately crosses a threshold.
export function atRoomExit(room, p) {
  return room.exitGap?.(p) < .56 || !!room.exitTo?.(p) || !!room.leaveAt?.(p) ||
    (!room.exitTo && !room.leaveAt && p.z > room.exit && Math.abs(p.x) < 1.2)
}
