export { fanBanks } from '../north/northRoofs'

const segments = 20

// The taper, lip width and dark recess are estimates.
// The survey does not resolve the inside of the stacks.
function well(b, deck, [x, z, r, top]) {
  const point = (i, radius, y) => {
    const a = ((i % segments) * Math.PI * 2) / segments
    return [x + radius * Math.cos(a), y, z + radius * Math.sin(a)]
  }
  const base = r * 0.92,
    mouth = r - 0.12,
    throat = r - 0.22,
    rotor = top - 0.75
  for (let i = 0; i < segments; i++) {
    const j = i + 1
    b.quad(point(j, base, deck), point(i, base, deck), point(i, r, top), point(j, r, top), '#dad9ce', 0.72)
    b.quad(point(i, mouth, top), point(j, mouth, top), point(j, r, top), point(i, r, top), '#ebece2')
    b.quad(point(i, throat, rotor), point(j, throat, rotor), point(j, mouth, top), point(i, mouth, top), '#acb1a8', 0.33)
    // The north pair reads as a diffuse disc. Keep the middle lighter.
    b.vertex(x, rotor, z, z < -269 ? '#8a9599' : '#363d40')
    b.vertex(...point(j, throat, rotor), '#242c30')
    b.vertex(...point(i, throat, rotor), '#242c30')
  }

  // Six pale blades resolve in the eastern pair and single opening of
  // the Facilities overhead. Only a diffuse hub shows on the north pair.
  const sharp = z > -269
  const hub = z > -260 && x < 273 ? .32*r : .19*r
  if (sharp) {
    const at = (angle, radius, lift) =>
      [x+Math.cos(angle)*radius, rotor+lift, z+Math.sin(angle)*radius]
    for (let i=0; i<6; i++) {
      const a = i*Math.PI/3 + x*.29 + z*.11
      b.quad(at(a-.39,.12*r,.18), at(a+.36,.12*r,.23),
        at(a+.11,.80*r,.17), at(a-.13,.83*r,.048), '#b4b7af')
    }
  }
  for (let i=0;i<segments;i+=2) {
    const j=i+2
    const baseY = rotor, cap = rotor+.36
    b.quad(point(j,hub*1.04,baseY), point(i,hub*1.04,baseY),
      point(i,hub*.86,cap), point(j,hub*.86,cap), sharp?'#828c8d':'#697475')
    b.vertex(x,cap+.01,z,'#dbddd8')
    b.vertex(...point(j,hub*.86,cap),'#acb1b0')
    b.vertex(...point(i,hub*.86,cap),'#acb1b0')
  }
}

export function satelliteFans(b, { deck, fans }) {
  for (const fan of fans) well(b, deck, fan)
}
