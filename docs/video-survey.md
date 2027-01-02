# Private walkthrough review

Use authorized source files and keep the originals, thumbnails, review notes and comparison sheets local. Publish only original geometry, allowed assets and public source citations. Record whether each clip permits local analysis, review by an external model and redistribution separately. If a permission is unclear, keep the material local.

Run from the repository root with Node 24, FFmpeg with the `scdet` filter, ffprobe and ImageMagick 7. The survey reads one folder without recursing. Files named like temporary downloads are ignored. Stop heavy local work during timed simulator benchmarks.

## Choose the survey

| Command | Result |
|---|---|
| `node scripts/video-survey.mjs refs` | The original 12-frame overview in `.cache/realism/video/`. |
| `node scripts/video-survey.mjs --deep refs --jobs 2` | Detailed sheets and an independent sample in `.cache/realism/video-deep/`. |
| `node scripts/video-survey.mjs --deep refs --clip CLIP_ID` | Refresh one clip without changing the collection index or blind sample. |
| `node scripts/video-survey.mjs --check notes.json` | Check a private list of observations against the last complete deep index. No video decoding. |

The deep survey processes one clip at a time by default. Set `--jobs` to 1–4 to bound concurrent clips. Keep one survey process per output directory. The first eleven characters of a name like `abcdefghijk - Tour.mp4` supply its ID. Other files use their stem. Give different recordings distinct IDs.

## What the sheets show

Each assignment owns a half-open 60-second interval, including a shorter final one. The decoder reads up to two extra seconds at both ends. It selects frames by presentation time at up to eight frames per second before resizing. A sheet includes a frame from each occupied two-second bin, the final available frame, a boundary view from each neighboring interval and possible changes in the image. Labels use elapsed seconds when a supported local font is available.

- A `cut` hint marks a scene-change score of at least 10. Check the preceding frame as well.
- A `motion` hint marks the strongest change above 8 on the mean absolute difference scale in each bin, excluding detected cuts.
- Light changes, moving people and edits can trigger either hint. Brief shots may fall between samples. Replay original footage around transitions, check adjoining windows in order and verify important details at full resolution. Use the recorded time for seeking. Never derive measurements from interpolated pixels.

The index lists clip IDs, filenames, SHA-256 hashes, durations, dimensions and manifest paths. Each clip manifest lists `windows` with `start`, `end`, `contextStart`, `contextEnd`, `sheet` and `frames`. Every selected frame has `time`, `file` and `reasons`. Paths in this manifest are relative to the deep survey root. The per-window cache stores local filenames and checksums. Treat that cache as generated data.

Rerunning the same command checks the source hash and finished windows. Changed source bytes create a new directory. Missing or corrupted frames trigger a fresh decode of their window. If a clip fails, unrelated clips can finish and the previous collection index stays in place. Check the exit code before using the index.

## Account for the whole timeline

Keep a separate private source record keyed by ID and SHA-256. Record the local filename, source URL, permission scope, capture and publication dates where known, and any conflicting dates. A download timestamp does not establish when the view was filmed.

The review file is a JSON array. For example, a reviewer might mark a first interval after seeing its sheet.

```json
[
  {"id":"abcdefghijk","start":0,"end":60,"status":"uncertain","method":"samples"}
]
```

Copy `sha256` from the index into each row. The checker rejects a changed source only when the row supplies a hash. Additional fields may record a feature ID, source timestamp, camera, confidence, observed details and unresolved questions. Assign each interval one status from `identified`, `uncertain`, `duplicate`, `irrelevant`, `private` or `unreadable`. Use `samples` for sheets and `playback` only for time actually viewed continuously. Split a row when only part of the interval has been watched.

Keep neighboring context outside the credited interval. A window marked `contextOnly` has no frame inside it. This can occur when audio outlasts the video. Check playback or mark it `unreadable` with an explanatory `note`. The checker rejects invalid or overlapping records and reports total seconds, classified seconds, playback seconds and remaining gaps. Gaps cause a nonzero exit. Complete classification alone does not establish complete playback.

## Check missed shots

Give an independent reviewer `blind-audit.json` with access to permitted original clips. Hide the first review. The sample is deterministic and targets 60 non-overlapping windows of up to 20 seconds, with more windows for longer recordings. Clips up to 40 seconds are covered in full. A very small collection can yield fewer than 60 windows. A collection with many short clips can exceed 60 to keep every clip represented.

Log the shots found independently before comparing notes. Recheck any missed entrances, changes of grade or room transitions around their original timestamps. Record the number of clips, windows and missed observations separately from the total duration watched.
