# Caltech World alpha

This work stays on `alpha-features`. It uses the same survey and scene coordinates as the production simulator. Local galleries, test traces, reference photos and video frames stay under the ignored `.cache/realism/` directory.

## Reproduce a comparison

Use Node 24 and an isolated archive of the baseline. Run one timing pass at a time on the same machine. Close the test browser between runs and keep the same Chrome binary. The harness makes its own temporary Vite build, seeds the scene and fixes the clock to December 18, 2026 at 1:30 pm and 9:30 pm Pasadena time.

```sh
mkdir -p .cache/realism/reference
git archive c116ab4 | tar -xf - -C .cache/realism/reference
ln -s "$PWD/node_modules" .cache/realism/reference/node_modules
export CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export TIMING_ONLY=1 FLY_THROUGH=1 COLLECT_GC=1
ROOT=.cache/realism/reference node scripts/realism.mjs before
node scripts/realism.mjs after
node scripts/compare-realism.mjs before after
```

For a second matched pair, prefix both timing commands with `MOBILE=1 QUALITY=auto` and choose new output names. This emulates a Pixel 7 viewport and touch input on the host GPU. It cannot reproduce a physical phone's thermal limits or WebGL memory budget. A separate run with `TRIALS=1` sweeps internal resolution, reflection passes, postprocessing, shadows and manual quality levels.

The long path runs for 710 flying frames followed by a 210-frame camera turn. Shorter active samples exclude 20 warmup frames. GPU timer queries are optional. Entry and exit times cover the input event through submission of the first frame in the new space. Cold and warm transfer refer to the browser's reported subresource bytes from the local test server. A warm load is a reload in the same context. These measurements exclude real internet latency.

## Startup and flight

Recorded December 20, 2026 in Chrome 159 on Apple M3 Max Metal. Matched snapshots compare c116ab4 with the terrain worker, compacted geometry and staged construction before the additional district culling pass. Values are representative paired runs. Frame times are 95th percentiles.

| Metric | Desktop High before | Desktop High after | Mobile Auto before | Mobile Auto after |
| --- | ---: | ---: | ---: | ---: |
| Cold ready, ms | 3554 | 2802 | 2997 | 2507 |
| Warm ready, ms | 3136 | 2559 | 2690 | 2316 |
| Longest recorded startup task, ms | 3256 | 400 | 2750 | 284 |
| Attached geometry, MB | 326.9 | 262.0 | 327.4 | 259.6 |
| Retained backing after ten café returns, MB | 417.1 | 377.3 | 404.1 | 339.2 |
| Bike, ms | 16.8 | 16.7 | 16.8 | 16.7 |
| Flight, ms | 16.7 | 16.8 | 16.8 | 16.7 |
| Interior, ms | 16.8 | 16.8 | 16.7 | 16.7 |
| Night, ms | 16.7 | 16.7 | 16.8 | 16.8 |

The compiled worker adds about 8 kB of cold transfer. The offline snapshot keeps one validated elevation survey, saving the redundant 2,404,402-byte raw file on browsers that decode the packed data. Ten visits added zero renderer geometry or texture objects in the two revised runs. Retained backing comes from Chrome after forced collection. Attached geometry counts shared buffers once and excludes inactive detail levels, textures and render targets. Neither measure captures all GPU allocations.

The worker takes the road coverage buffer and computes edge distances while the main thread builds the campus. Initial trials using OffscreenCanvas stalled on canvas readback. Keeping raster capture on the main thread and waiting briefly for the first worker acknowledgement allowed the distance calculations to overlap construction. The same routines run synchronously if worker startup or delivery fails.

Terrain, entrances, paths and collision remain resident. The renderer shares matching corners only after checking normals, colors, emissive values and glazing. District and foliage culling retain offscreen shadow casters and pool reflections. Room staging and shader warmup remain tied to proximity. No separate network fetch is needed for each district.

A local KTX2 encoding trial used the procedural 512 × 512 four-channel terrain grain. UASTC took 341,798 bytes and ETC1S took 95,514 bytes with mipmaps. The Three.js transcoder adds about 260 kB compressed. The current grain needs no texture download and took about 59 ms to generate in Node. The test did not justify adding a runtime codec for this asset. No decoder or test image ships.

Auto starts at High on desktop and Low on compact devices. It uses sustained frame timing during movement to step down and requires longer stable runs to recover. Like adaptive video quality, it keeps the user's preference separate from the level currently playing. Here the browser changes the rendering work and pixel count. The HUD and controls retain display resolution. Manual settings stay fixed. Maximum is available explicitly, including on mobile where it can exceed the device's memory budget.
