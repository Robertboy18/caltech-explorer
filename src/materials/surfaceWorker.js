import { edgeDistances, roadPixels } from './surfacePixels'
import { finishPixels } from './finishPixels'
import { grainPixels } from './grainPixels'

// Compute the distance fields and grain here. Tree placement and shading stay
// on the main thread so they sample the same canvas and random sequence.
self.onmessage = ({ data }) => {
  if (data.kind === 'roads') self.postMessage({kind: 'started'})
  const pixels = data.kind === 'roads'
    ? roadPixels(data.mask, data.surfaces)
    : data.kind === 'grain'
      ? grainPixels()
      : data.kind === 'finishes' ? finishPixels() : edgeDistances(data.coverage, data.width, true, 1)
  self.postMessage({ kind: data.kind, pixels }, [pixels.buffer])
}
