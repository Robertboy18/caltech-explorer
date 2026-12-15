import { averyBarrier } from './avery'
import { eastBarrier } from './eastCourts'
import { sharedBarrier } from './sharedEntry'
import { courtObstruction } from './houseCourts'
import { labBarrier } from './jorgensenEntry'
import { porticoPost } from './southHouses'
import { stairBarrier } from './annenberg'
import { entryBarrier } from './lilyEntry'
import { garageWall } from './p3'
import { wellBarrier } from './labCourt'
import { courtBarrier } from './athletics'
import { plazaBarrier } from './plazas'
import { fieldBarrier } from './fields'
import { mallBarrier } from './mall'
import { deckBarrier } from './aquatics'
import { parkingBarrier } from './parking'
import { tennisBarrier } from './tennis'
export function obstruction(buildingAt, wet, ground, x, z, y, bike) {
  const height = y === undefined ? 0 : y - ground(x, z)
  return (
    Math.abs(x) > 495 ||
    z > 561 ||
    z < -575 ||
    eastBarrier(x,z,height,bike ? .52 : .22) ||
    averyBarrier(x,z,height,bike ? .52 : .22) ||
    sharedBarrier(x,z,height,bike ? .52 : .22) ||
    courtObstruction(x,z,height,bike ? .52 : .22) ||
    (height < 3.3 && porticoPost(x,z,bike ? .52 : .22)) ||
    (y === undefined && stairBarrier(x,z)) ||
    (y === undefined && labBarrier(x,z,bike ? .55 : .23)) ||
    (y === undefined && entryBarrier(x,z,bike ? .55 : .23)) ||
    (height < 3.4 && garageWall(x,z,bike ? .55 : .23)) ||
    (y === undefined && x > -65 && x < -62.7 && z > 396 && z < 408) ||
    (y === undefined && wet(x, z, bike ? 1.02 : 0.23)) ||
    (height < 1.05 && ground?.railBlocked(x, z, bike ? 0.52 : 0.21)) ||
    plazaBarrier(x, z, height, bike ? 0.55 : 0.22) ||
    courtBarrier(x, z, height, bike ? 0.55 : 0.22) ||
    fieldBarrier(x, z, height, bike ? 0.64 : 0.24) ||
    wellBarrier(x,z,height,bike?.55:.23) ||
    mallBarrier(x, z, height, bike ? 0.56 : 0.23) ||
    deckBarrier(x, z, height, bike ? 1.02 : 0.28) ||
    parkingBarrier(x, z, height, bike ? 1.02 : 0.27) ||
    tennisBarrier(x, z, height) ||
    buildingAt(x, z, y) ||
    (y === undefined &&
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].some(([a, b]) => buildingAt(x + a * 0.82, z + b * 0.82)))
  )
}
