# Photorealism

Make the campus look as real as the reference footage allows: better materials and light, a top quality level for strong GPUs, no slowdown on ordinary machines.

Reference footage is for matching colour and shape only. None of its pixels, and no frame or clip, goes into Git or the game. Textures come from CC0 libraries or are made by the project.

## Steps

1. Group the source into folders; add the agent instructions and review tools.
2. Render the current build and compare it with the references, with two independent sets of reviewers. Include night, motion, water, sky and people.
3. Showcase one interior (the Sherman Fairchild reading room) and one courtyard behind an opt-in quality level. A maintainer approves the look before it spreads.
4. Light and materials: tone mapping, better shadows and reflections, a library of about 40 materials.
5. Quality levels: Standard (as before), High, Ultra chosen by a short speed test, and a still "photo" mode.
6. Roll out building by building, fixing verified errors on the way.
7. Precompute soft, bounced light offline into small files every device can use.
8. Later: a WebGPU trial, path-traced photos, a desktop app.

## Ground rules

- Keep WebGLRenderer. WebGPU is a later experiment.
- The current look stays the default until a maintainer approves the new one.
- Large textures load only when their quality level needs them, and stay out of the offline precache.
- Every step is measured: fixed-view renders, frame time, download size.

Progress is in [photorealism-progress.md](photorealism-progress.md).
