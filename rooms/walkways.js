// The upper walks and stairs of the Catalina apartments, which the room's single
// ground does not hold. The plan and the footing on it are the code a walker's
// own screen runs.
import { accessPlan, catalinaWalk } from '../src/world/catalina/catalinaAccess.js'
import { ground } from './playfield.js'

// Each wing with walkways, as the campus builds it (tests/catalina.test.js):
// [cat, join, address, x, z, c, s, length, base].
const wings = [
  [113, 0, 346, -341.81, -239.8, 1, -0.0051, 25.3203, 4.1007],
  [115, 0, 1036, -351.25, -256.2, -0.0125, -0.9999, 29.7123, 4.5331],
  [120, -1, 1028, -329.4, -302.01, 0.0072, 1, 27.6907, 4.5758],
  [117, 0, 1032, -355.68, -288.66, 0.7234, -0.6905, 29.7914, 4.7197],
  [120, 1, 1028, -332.32, -325.23, 0.0065, 1, 23.2405, 4.5067],
  [104, 0, 450, -313.05, -84.23, -0.9997, 0.0225, 29.8075, 2.2202],
  [102, 0, 442, -351.16, -104.78, 0.7083, -0.7059, 29.7622, 3.0283],
  [110, 0, 366, -332.17, -201.69, -0.8673, -0.4977, 25.2957, 3.8411],
  [108, 0, 370, -348.48, -167.61, -0.0036, -1, 25.2502, 3.6516],
  [119, 0, 1024, -343.7, -329.95, 1, -0.0063, 25.3705, 4.8762],
  [103, 0, 446, -347.44, -72.67, -0.0111, -0.9999, 29.7118, 2.7129],
  [107, 0, 378, -317.3, -174.94, -1, 0.0059, 25.3604, 3.3342],
  [109, 0, 362, -324.44, -215.96, 0.009, 1, 36.7615, 3.4812],
  [118, 0, 1020, -351.16, -311.76, -0.0121, -0.9999, 29.7222, 5.0356],
  [112, 0, 348, -348.85, -221.26, -0.0111, -0.9999, 25.2516, 4.1202],
  [101, 0, 430, -348.11, -127.79, -0.0125, -0.9999, 29.7023, 3.4283],
  [114, 0, 1040, -316.94, -268.36, -1, 0.0081, 29.791, 4.1617],
  [105, 0, 438, -326.32, -140.58, 0.0101, 0.9999, 50.7026, 2.791],
  [100, 0, 434, -344.05, -147.19, 0.9999, -0.0107, 23.3913, 3.2033],
]

export const walkways = accessPlan(
  wings.map(([cat, join, address, x, z, c, s, length, base]) =>
    ({ base, catalina: { cat, join, address, x, z, c, s, length, bays: 1 } })),
  ground,
)

// The room has no guard rails to weigh, only the floors.
const clear = { hits: () => false }

/** Whether a walker claiming height `y` is standing on a walkway or a stair. */
export const onWalkway = (x, z, y) => Number.isFinite(catalinaWalk(walkways, x, z, y, clear))
