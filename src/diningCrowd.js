import { figures } from './people'

export function diningCrowd(scene, patrons, workstations) {
  const staff = figures(scene, workstations.length + patrons.length)
  const uniform = {
    shirt: 0x352e2d,
    pants: 0x31353b,
    hair: 0x211c19,
    skin: 0xb87757,
    id: 3,
    size: 0.99,
    stationary: true,
    serving: true,
  }
  let lastCount
  return (day) => {
    const count = day > 0.63 ? patrons.length : Math.min(patrons.length, day > 0.2 ? 5 : 3)
    if (count === lastCount) return
    lastCount = count
    staff.begin()
    for (const [i, [x, z, yaw]] of workstations.entries()) {
      const server =
        i % 2 ? { ...uniform, id: 5, long: true, size: 0.965, skin: 0xdaa176 } : uniform
      staff.draw(server, x, 0, z, yaw, 0, true)
    }
    for (let j = 0; j < count; j++) {
      const [x, z, yaw, seatHeight, tableHeight, footrest] = patrons[j]
      staff.draw(
        {
          id: j + 9,
          seatHeight,
          tableHeight,
          footrest,
          size: 0.945 + 0.032 * (j % 4),
          long: j % 3 === 1,
          shirt: [0x305675, 0x974536, 0x7e8b73, 0x453e39, 0xbbaa83, 0x343842][j % 6],
          pants: 0x373744,
          skin: [0xbb795b, 0xdca98d, 0x92562f, 0xeac29d][j % 4],
          hair: [0x241c1b, 0x473325, 0x271f20, 0x91643b][j % 4],
        },
        x,
        0,
        z,
        yaw,
        0,
        true,
      )
    }
    staff.finish(true)
  }
}
