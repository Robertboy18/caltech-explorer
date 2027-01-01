import { readFileSync } from 'node:fs'
import data from '../public/data/campus.json'
import terrain from '../public/data/terrain.json'
import { terrainSampler, groundMesh } from '../src/world/grounds/relief'
import { terrainGrid } from '../src/engine/terrainGrid'
import { mappedStairs, stepIndex, walkingSurface } from '../src/gameplay/stairs'

export const survey = terrainSampler(
  {
    ...terrain,
    relief: new Int16Array(readFileSync('public/data/relief.bin').buffer),
  },
  data,
)
export const grid = terrainGrid(groundMesh(survey))
export const steps = stepIndex(),
  treads = []
export const count = mappedStairs(
  {
    steps,
    box() {},
    cyl() {},
    tread(...args) {
      steps.add(...args)
      treads.push(args)
    },
  },
  data,
  survey,
  grid.elevation,
)
export const walk = walkingSurface(survey, grid.elevation, steps)
