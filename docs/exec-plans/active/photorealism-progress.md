# Photorealism progress

## 2026-12-31

- Started from `ccfa87d`.
- First review of the earlier build: no image textures; outdoor light renders in 8 bits with no tone mapping; many factual and visual gaps in recently modelled places.
- Grouped 528 loose files in `src/` (and 90 in `src/world/`) into folders.
- Six independent code reviews returned 68 findings, now being verified.
- Of the 68 code-review findings, 53 held up. The fixes are merged, and a second review round fixed what the first fixes broke.
  Merged result: 6,897 unit, 165 browser and 33 room tests pass, and the build succeeds. Room server changes need a Worker deploy to take effect.
- Left open on purpose:
  - Flight can lift about 0.5 m over roof edges; the chase camera is recomputed more often than needed.
  - A modified client could claim a Catalina walkway height during hide-and-seek. Checking it on the server snapped honest players back, so it was reverted.
  - Hide-and-seek corrects stance changes more often on a poor connection than before.
- Seen in recordings, not yet fixed: a walker can push into the hedge and wall in one garden view.
