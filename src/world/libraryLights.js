// Use the same light centres for the fixtures, the low-contrast glow in
// the stone and the moving specular image. Coordinates are local metres.
export const lobbyLamps = { x: 1.5, z: 2.008, center: -0.715, y: 3.075, side: 4.418, rear: -4.615 }
export const lobbyRows = [lobbyLamps.center - lobbyLamps.z, lobbyLamps.center, lobbyLamps.center + lobbyLamps.z]

export function foyerLights(frame) {
  const { box, drum } = frame.at(0, 0)
  const { x, side, y, rear } = lobbyLamps
  function recessed(u, z) {
    drum(u, 3.107, z, 0.225, 0.021, 0.225, '#77736b', 'metal')
    drum(u, y + 0.011, z, 0.167, 0.022, 0.167, '#fffbe7', 'light')
  }
  // A single slab between the two long bands avoids coplanar seams.
  box(0, 3.228, rear, 7.849, 0.224, 0.574, '#ede6db')
  for (const s of [-1, 1]) {
    box(4.506 * s, 3.228, -1.45, 1.163, 0.224, 6.9, '#ede6db')
    for (const z of [...lobbyRows, rear]) recessed(side * s, z)
  }
  for (let i = -2; i <= 2; i++) {
    recessed(i * x, rear)
    for (const z of lobbyRows) {
      drum(i * x, 3.324, z, 0.184, 0.032, 0.184, '#86898b', 'metal')
      drum(i * x, y + 0.12, z, 0.124, 0.24, 0.124, '#fffbee', 'light')
    }
  }
}
