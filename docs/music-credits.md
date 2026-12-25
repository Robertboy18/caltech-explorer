# Music credits

The recordings in `public/music/` were chosen by listening. Each is the work of
its composer under the licence shown; the game lists the same credits under
**Settings → Music credits**. Licences were read from each source page in
December 2026. OpenGameArt refuses automated checks, so those pages were read from
copies saved when the files were downloaded: open them in a browser before
publishing.

| Track | By | Licence | Played | File |
| --- | --- | --- | --- | --- |
| [Cliff Road Chill](https://freemusicarchive.org/music/Komiku/Helice_Awesome_Dance_Adventure_/cliff-road-chill/) | Komiku | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | day, evening | `cliff-road-chill.mp3` |
| [Cozy Puzzle Stage Select](https://opengameart.org/content/cozy-puzzle-stage-select) | MintoDog | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | evening | `cozy-puzzle-stage-select.mp3` |
| [Cozy Puzzle In-Game 1](https://opengameart.org/content/cozy-puzzle-in-game-1) | MintoDog | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | day | `cozy-puzzle-in-game-1.mp3` |
| [Relaxed Village](https://opengameart.org/content/relaxed-village) | Joseph Collard<br>Copyright 2021 Joseph Collard | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | night | `relaxed-village.mp3` |
| [Cozy Puzzle Title](https://opengameart.org/content/cozy-puzzle-title) | MintoDog | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | morning | `cozy-puzzle-title.mp3` |
| [Road 2 Chill](https://freemusicarchive.org/music/Komiku/Helice_Awesome_Dance_Adventure_/road-2-chill/) | Komiku | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | morning, day | `road-2-chill.mp3` |
| [Jungle Jumpin'](https://opengameart.org/content/jungle-jumpin) | Scott Elliott<br>“Jungle Jumpin’” by Scott Elliott | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | morning, day | `jungle-jumpin.mp3` |
| [Summer Resort Theme](https://opengameart.org/content/summer-resort-theme) | Ted Kerr<br>Ted Kerr 2019 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | morning, day | `summer-resort-theme.mp3` |
| [Happy Pixie Town](https://opengameart.org/content/hitctrl-happy-pixie-town) | HitCtrl | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | day | `happy-pixie-town.mp3` |
| [Cozy Puzzle In-Game 3](https://opengameart.org/content/cozy-puzzle-in-game-3) | MintoDog | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | evening | `cozy-puzzle-in-game-3.mp3` |
| [Cozy Puzzle In-Game 2](https://opengameart.org/content/cozy-puzzle-in-game-2) | MintoDog | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | evening | `cozy-puzzle-in-game-2.mp3` |
| [Late Evening in Newbie Town](https://opengameart.org/content/late-evening-in-newbie-town) | Spring Spring<br>Produced by Julie Damsgaard / Spring Spring / Spring Enterprises | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | evening, night | `late-evening-in-newbie-town.mp3` |
| [Beach Resort](https://opengameart.org/content/beach-resort) | Purrple Cat | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | day, evening | `beach-resort.mp3`, silence at the end removed |
| [Blueberries](https://opengameart.org/content/blueberries) | Viktor Kraus | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | night | `blueberries.mp3`, shortened: a run of high beeps is left out, and it fades at the end |
| [Snowy Village](https://opengameart.org/content/snowy-village) | Louswan | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | night | `snowy-village.mp3` |

All files were converted to MP3 from the downloads. Loops carry half a second of
themselves at each end so they repeat without a gap, and their volume is matched
while playing. To rebuild them, save the originals as `<id>.mp3` or `.ogg` in
one folder and run `python3 scripts/prepare_music.py <folder>` (needs ffmpeg and
numpy). `node scripts/music-preview.mjs` renders the changes of track as clips to
listen to.

The composer of Relaxed Village asks to be told where it is used.
