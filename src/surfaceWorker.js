import { edgeDistances, roadPixels } from './surfacePixels'

// Only the distance fields are portable. Tree placement and shading stay
// on the main thread so they sample the same canvas and random sequence.
self.onmessage = ({ data }) => {
  if (data.kind === 'roads') self.postMessage({kind: 'started'})
  const pixels = data.kind === 'roads'
    ? roadPixels(data.mask, data.surfaces)
    : edgeDistances(data.coverage, data.width, true, 1)
  self.postMessage({ kind: data.kind, pixels }, [pixels.buffer])
}
