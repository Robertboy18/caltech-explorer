# Caltech Explorer

Explore Caltech in your browser as a beaver. Fly over Pasadena, bike across the reflecting pool or take an orange cart for a spin. The campus has 58 tour stops, three earthquake replays and five playable challenges.

[Play Caltech Explorer](https://robertboy18.github.io/caltech-explorer/) · [2026 building directory](docs/directory.md) · [Screenshots and controls](docs/) · [Before and after](docs/views/#campus-material-comparisons)

[![Flying toward the mountains with the compass, campus map and travel controls visible](docs/views/campus.png)](https://robertboy18.github.io/caltech-explorer/)

| [Caltech Hall in photo view](https://robertboy18.github.io/caltech-explorer/?photo=1#hall) | [Ride the reflecting pool bridge](https://robertboy18.github.io/caltech-explorer/#bike) |
| --- | --- |
| [![Caltech Hall reflected in the pool](docs/views/hall.png)](https://robertboy18.github.io/caltech-explorer/?photo=1#hall) | [![The beaver riding a bike across the bridge](docs/views/bike-ui.png)](https://robertboy18.github.io/caltech-explorer/#bike) |

## How we built this

Hi, we’re [Robert](https://github.com/Robertboy18), [Ari](https://github.com/Arimitsu06), and [Om](https://github.com/anti-integral). We built this together in about three days of work using a mix of Astra 6.3 and Skydive.

A lot of it was us biking around virtual Caltech, talking to the AI and occasionally shouting “BRO WHERE IS THE ELEVATION” lol. We kept asking it to pull up aerial imagery, zoom in and check again.

## Help us improve the map

We aimed for a 1:1 recreation of Caltech’s campus, but we know we didn’t get every detail right. If you spot something that looks off, we’d love a pull request with a fix. Please include the reference photo in the PR description and tell us where on campus it was taken so we can compare the same view.

Compare [exterior details and sources](docs/exteriors.md) or find a building in the [footprint index](docs/exterior-ledger.md). Each row opens a simulator view alongside aerial and street references.

Stand where the problem shows and choose **Settings → Report a fix**. Describe the problem, then choose **Review on GitHub**. This opens a draft in [the project’s public issue tracker](https://github.com/Robertboy18/caltech-explorer/issues). Sign in, review the description and view link, paste or attach the screenshot if desired, and select **Create issue**. Leave out personal details and check photos for faces and location metadata. You can save a local copy if you are offline or pop-ups are blocked.

The simulator limits draft openings and shares to three per minute with a three-second gap. This is a browser safeguard against repeated taps. GitHub handles accounts and submission controls. Sharing a copy with a different recipient does not file an issue.

Indoor reports include the room, entrance, camera and seat when available. If a saved spot is blocked, the room opens at its entrance instead.

For private review, open **Report a fix → Save or review on this device**. Save a view with an optional photo, check the images, then approve for local download or decline and delete. Approval never posts a report. The queue stores up to eight reports and 10 MB of images in this browser profile. Anyone with that profile can see them. A reference photo needs permission, a place and a date. A new JPEG discards camera metadata. Check for personal details visible in the image itself.

## Explore on foot

Open **Map → Tour** for 21 stops from [Caltech’s self-guided walk](https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf). Start anywhere. In Walk mode, open **Walking tour** on a place card for a detail to look for. A checkmark on the map list means you’ve visited that stop. The next suggestion follows the booklet order.

Choose **Walk** or **Bike** at the top of the map, then pick a place. Check the entrance and travel time, leave the turquoise line on or hide it, then start. Tap the distance to reopen the map, change the line or end the route. The path updates if you turn off it. **Jump** still takes you straight to a viewpoint. For the Bechtel study tables, choose **Route to Bechtel entrance** to preview an exterior route or **Jump to terrace** to visit the separate viewpoint. These are simulator directions only. They use your character's position and don’t use device location.

Choose **Fly** on the map to steer toward a destination using the arrow, compass and straight-line distance. Fly over or around buildings yourself. Switching between walking, cycling and flying keeps the destination. Landing recalculates the ground route.

Talk to a student using **T** or the nearby prompt. Choose two different conversation topics to unlock **Make friends**. Choose **Walk with me** to invite a friend along. They travel on foot, even if you fly, and wait outside buildings. To part ways, choose **Stop following** in chat or Settings. **Unfriend** removes the friendship. Friends greet you with lines of their own. A green pin marks each friend on the minimap, with an arrow at the rim for those farther away, and the campus map shows their names. This device remembers your friends and conversation topics.

Open a tour note and choose **Listen** to read it aloud with an English voice installed on the device. Close the note or choose **Stop listening** to end playback. Text works even when the browser has no local voice.

At Red Door (`#inside-051`), approach the registers beside the pastry case. Use **Order at the register** or **E**. Pick a category, choose an item and its options, then review up to eight items together. **Place order** gives you one pickup number. The two **Order now** shortcuts skip review. You can leave and come back to collect your order around the corner at the main counter.

Face the barista or a seated student and use **T** to talk. In a shared room, **Nearby** or **N** opens the room conversation when another visitor is close. Talking works while seated.

The simulator remembers visited stops for 180 days from your last new stop and an uncollected order for up to a day. It uses two cookies scoped to this site’s app directory. Progress stays in the current tab if cookies are blocked. Clearing this site’s cookies resets both. A new preview address has its own progress.

## Run

The simulator uses three.js WebGLRenderer and Vite. All assets and simulation data load locally.

Use Node 24. Run `npm install` and `npm run dev`, then open the displayed URL. For static hosting, serve the contents of `npm run build`’s `dist/` over HTTP. The Vite base is relative. GitHub Pages must use GitHub Actions as its source. Check the visibility of the resulting site before deploying.

### Private rooms

On [caltech.world](https://caltech.world/), choose **Play together** beside Settings, then **Create private room → Copy invitation**. Send the link privately to up to seven other visitors. Each guest must select **Join room**. The owner can reopen the world in the same browser or delete it. Keep that browser's site data to retain owner access. GitHub Pages and offline play stay solo. See [hosted room operations](docs/alpha.md#hosted-rooms-on-pages) for availability and limits.

### Cloudflare multiplayer practice

Run `npm run rooms:cloud` with Node 24 and open [the practice preview](http://127.0.0.1:4202/). Choose **Play together → Create private room → Copy invitation**. Open that link in another browser or tab on this computer and select **Join room**. The simulator runs locally, while a Cloudflare Worker runs the room. The link opens a loopback address, so it needs a configured preview on each participating computer. Use **Delete world** in the owner's browser when finished.

See [practice setup and testing](docs/alpha.md#cloudflare-practice) for the private gateway configuration. Practice worlds and public site worlds use separate storage.

### Local multiplayer preview

Run `npm run rooms` and visit [localhost on port 4201](http://127.0.0.1:4201/). Choose **Play together** next to Settings, then **Create private room**. Open the copied invitation in a second browser tab on this computer. Use **M** to see the group on the campus map, where each visitor has a rounded name tag in their scarf color. The minimap shows nearby players and arrows point toward teammates outside your view. Each room keeps its own campus, vehicles, pedestrians, café orders and activities. Use **Play together → Reopen world** in the creator’s browser to continue after everyone leaves. The owner can delete it there. Keep the invitation private and preserve the creator’s browser storage. The [local room notes](docs/alpha.md#local-multiplayer) explain controls, limits and tests.

## Install the app

Open a production build over HTTPS or localhost (`npm run build` then `npm run preview`). In Chrome or Edge, choose **Settings → Install app** and confirm the browser prompt. On recent Macs with Safari, use **File → Add to Dock**. On iPhone and iPad, use **Share → Add to Home Screen**. Open the installed app once online and wait for **Ready offline** in Settings before disconnecting. The campus is stored in browser storage. Clearing site data removes the offline copy.

The installed app runs in its own window using the browser’s graphics engine. **Settings → Graphics → Maximum** enables full detail immediately. Choose **Restart** to request the high-performance GPU when the browser creates the next WebGL context. Switching back to another setting also resets the GPU preference on restart. The system decides which GPU to use. Auto can reach Maximum detail without requesting extra power.

For updates, visit the same address online and close all Explorer tabs and windows after the new build downloads. The next launch uses the new files. The development server skips offline caching.

**Settings → Performance and offline copies** shows recent movement times, render size, draw calls and browser-reported downloads. Copying the numbers is optional. The sample stays in memory. If a download is incomplete, try **Repair offline copy** while connected. With two compatible builds saved, **Open previous version** switches just this tab. The same option appears on the loading screen after 16 seconds if the app stalls and the browser has a complete earlier copy.

## Controls

| Input | Action |
| --- | --- |
| WASD, Shift | Move, travel faster |
| Drag or click, mouse, arrow keys | Look around. Escape releases the pointer |
| 1, 2, 3 | Walk in third person as the beaver, fly, bike |
| Space / C | Climb / descend in flight |
| Space | Brake a bike or cart |
| M / L | Search the map / toggle labels |
| P | Toggle photo view. Scroll to zoom. Press Esc or tap to return. |
| E | Enter, use a cart, sit down, stand up or start an activity |
| I | Browse building interiors |
| T | Talk to a nearby student |
| H / Esc | Controls / menu or end game |

**Ground view.** Press **V** outdoors or choose **Settings → Ground view → First person** to sit at the handlebars, look out of a cart or explore on foot. Switch back with **V** or **Follow**. The browser remembers your choice. Flying, games, interiors and Photo view keep their own cameras.

[Ride the bridge](https://robertboy18.github.io/caltech-explorer/#bike). In Bike mode use W and S to pedal, A and D to steer, and drag to look around. Select Bike again to recenter. The bike brakes at ponds and pool edges. Reverse or steer away to continue. You can ride the entire arched bridge.

[Start beside the Facilities carts](https://robertboy18.github.io/caltech-explorer/#carts) or use `#carts` on your local build. Press **E** to get in or park. Use **W** to drive, **A** and **D** to steer, and **Shift** to go faster.

On a bike or in a cart, release the controls to coast. Press **Space** to brake. You can also pull the joystick back or press **S**. Keep holding after the short stop to reverse at half speed. With the music on, a moving cart hums quietly. It is silent when stopped or when the music is off.

Touch controls appear on touch devices. The clock opens at the current time in Pasadena. After dark the page offers the afternoon once. Choose a preset and time speed, or select **Live** to return to the current time. Use the music button to start the music: 15 recordings that follow the sky through morning, day, evening and night, with the original synthesized theme as an offline fallback. **Settings → Music** can hold one track, skip to the next or list the [credits](docs/music-credits.md). Open **Settings → Graphics** to see the active level or lock a preset across visits. **Auto** starts at High on most desktops and at Low on phones, tablets and low-memory devices. It measures movement and turns. Slow frames lower the level. A longer smooth stretch earns more detail. On compact devices, Auto can sharpen the image while keeping lightweight lighting. **Settings → Performance and offline copies** shows the current render size. **Maximum** keeps fine architectural and planting detail farther away. **Low** lowers render resolution and disables real-time shadows and water reflections. The scene uses instanced vegetation, merged building geometry by district and one shadow light.

**Weather and campus sound.** Open the clock and choose **Weather & sound**. Set a marine layer, rain or clearing skies and adjust the wind. Start on Red Door’s east terrace with `#rain`. Turn on Campus sounds to hear the wind, rain, footsteps, fountains and espresso machine. Sound is opt-in for this session and separate from music. All weather runs locally, including offline. Live sync follows Pasadena time only.

**Stargazing.** Open the clock to set a Pasadena date and time, pause the sky or speed it up. Try the local route `#stargazing` for a north-facing view at 9:30 pm with dark skies, clear weather, star names and constellations. Turn off Dark sky for approximate Pasadena skyglow. The live clock uses your device time. Clouds, visibility and the Milky Way are illustrative.

**Telescope.** Open **Clock → Telescope** or visit `#telescope`. Search for a name or an HR catalogue number, such as HR 2491 for Sirius. Choose **Finder** and tap a plotted star or planet. Choose **Eyepiece** to look closer. Pinch, scroll or use the zoom slider. **North up** matches an equatorial chart. Step an hour at a time, or zoom out from Jupiter to see its Galilean moons. **View from campus** aims the camera and pauses the clock. The telescope can preview targets hidden by terrain, clouds, daylight or the horizon. Uranus and Neptune are telescope-only.

**Moving around campus.** Approach a bench from the front, the back or either end and press **E**. A wall or screen behind the bench leaves only its open sides. Press **E** again or move to get up. In Bike mode, line up both wheels with a stair run. A rail or wall stops the bike. Short open drops settle under gravity. Fast bike and cart impacts briefly knock a pedestrian down. They get up and resume their route.

At the [Fleming cannon](https://robertboy18.github.io/caltech-explorer/#fleming-cannon), walk onto the end of the trail from behind in Walk mode and keep going up the barrel. Near the muzzle the barrel tips on its trunnions and carries you down until it rests on the bricks, while the carriage stays put. It stays down until someone raises it. Step off, stand beside it and press **E** to squat and lift it back. If nobody does, after a minute a student leaves Olive Walk to set it right and then carries on. The tipping and the lift are inventions, not a record of the real cannon. [Tom Mannion’s office](https://robertboy18.github.io/caltech-explorer/#mannion-office) is the door right of the Lloyd House entrance. Its position is an estimate from the walking video.

Use **M** to find a place by name or building number. Drag and zoom the map or select a destination to walk there. The 3D labels in flight give horizontal distance from your current position. Tour cards offer optional links to Google Maps satellite views. The simulator loads no external map tiles.

**Explore inside.** In Walk mode, approach a building and press E when prompted, or choose Enter building on its map card. Press I or open Settings → Building interiors to search 45 photographed rooms and the illustrated Page hall by name, number or room type. Clear **Only places you can enter** to include exterior stops. Walk with WASD or the joystick and drag to look around. Walk back to the entrance, press Esc or tap Exit to leave. For unnamed structures, the list uses a simulator #ID. Saved links to exterior-only buildings show the mapped stop or a view above the original footprint.

Enter [Feynman Lecture Hall](docs/feynman-hall.md) through the East Bridge stair tower or open `#inside-033E` to take an aisle seat in room 201.

Use the [room guide](docs/interior-references.md#buildings-with-multiple-spaces) for direct links to the Dabney and Avery libraries, CAST lobby, TechHub and Lloyd dining hall. In Dabney, use the stair door to move between the two library levels.

Try the red portal on the north side of Hameetman, or enter `#inside-051` directly. At Red Door, press **E** near the side register to order or near the long table to sit. See the [reference photos, dimensions and benchmark instructions](docs/realism.md). Browne (`#inside-052`) depicts an earlier [Chandler serving area](https://www.caltech.edu/map/landmark_ajax/314/campus/details). Dimensions, circulation and furniture placement are estimates. In-game entry does not indicate real access.

**Explore Fairchild.** Walk through either entrance, cross the lobby and leave on the other side. Choose the floor beside the map or press **E** by the stairs or elevator. Try the [basement, service desk, stacks and reading room](docs/alpha.md#sherman-fairchild-library--sfl-west). Open `#inside-043-b` for the basement window seats. The old `#inside-043` link still goes straight to the reading room.

Try the Annenberg Treehouse (`#inside-016`), Resnick’s timber lounge (`#inside-019`), Fairchild’s reading room (`#inside-043`) or Beckman Auditorium (`#inside-091`). Search by a feature such as `spiral stair` or `Gutenberg`.

**Check the models.** Open **Settings → Campus reconstruction** or `#reconstruction`. Tap a footprint or search for a name, map number or room. Select **View exterior** for its camera, or select **Enter** to visit a modeled interior. Try `#reconstruction-051` for Red Door. The notes and map work offline.

**Explore campus history.** Press **I → Caltech stories & traditions** or visit `#stories`. In Feynman’s office (`#inside-feynman`), approach the chalkboard and press **E** to find the original lecture recordings. In the Einstein Suite (`#inside-einstein`), approach the flowers on the coffee table to read about Einstein’s interest in music. The parlor follows the Athenaeum’s photos of the restored suite. The Athenaeum dining room has its own entrance at `#inside-061`.

**Try the covered walk.** Start at `#mudd-passage` and head east beneath the tiled pavilion. Walk or cycle along the gallery from North Mudd to Arms. Use `#turtles` for a close view of the swimmers and basking turtles at Throop Memorial Garden.

See the [campus review](docs/campus-review.md) for source coverage, local test routes and remaining accuracy limits.

**Walk into Braun Gym** by searching for Quantum Hoops, selecting Braun Gym, then holding W through the doors until the game prompt appears. Press E to play and Esc to end the game. Walk to the exit, tap Exit Braun Gym or press Esc again to leave. Touch players can use the prompts for each step. Look for more activities at Fleming, Dabney, Blacker, Guggenheim and South Field.

**Games** includes a pre-sunrise Fleming cart hunt, a Rose Bowl XOR wiring puzzle, three Ditch Day stacks, a GALCIT flight experiment and Quantum Hoops at Braun Gym. In the gym, shoot using Space or the button when the marker crosses the orange band. Rocket presets and the gym interior are artistic interpretations.

## Athletics and parking

[Pool gate](https://robertboy18.github.io/caltech-explorer/#pools) · [Look across both pools](https://robertboy18.github.io/caltech-explorer/?photo=1#pools-air) · [Athletics flyover](https://robertboy18.github.io/caltech-explorer/#gym-air) · [Beckman parking](https://robertboy18.github.io/caltech-explorer/#parking) · [Catalina courtyard](https://robertboy18.github.io/caltech-explorer/#catalina)

The 25-yard courses, boards and enclosure draw on [Caltech Athletics](https://gocaltech.com/facilities/pools-braun-and-alumni/5) and Facilities water and retaining wall outlines. Gate locations and deck fixtures are estimates. The simulation keeps the gates closed. The [Catalina housing gallery](https://housing.caltech.edu/grads/lottery-properties) informed the stairways, exterior galleries and recreation patios.

[Caltech Facilities permit parking](https://arcgis.facilities.caltech.edu/Server/rest/services/Hosted/Campus_Parking_Service_v2/FeatureServer/4) supplies the surface lot boundaries. Run `python scripts/parking.py` from the project root after generating `public/data/campus.json` to rebuild `public/data/lots.json`. Stall layouts are approximations based on aerial images. Vehicle placement is simulated and does not reflect current availability. The road and path exclusion mask applies to both mapped trees and generated planting.

## Student life

[Housing map](https://robertboy18.github.io/caltech-explorer/#housing) · [Catalina flyover](https://robertboy18.github.io/caltech-explorer/#catalina-air) · [Traditions](https://robertboy18.github.io/caltech-explorer/#traditions) · [Chen](https://robertboy18.github.io/caltech-explorer/#chen)

Use **M → Housing** to see all eight undergraduate Houses, Bechtel, Braun and Marks, plus the three Catalina groups. Search by campus number, including 100 through 120. The markers are building locations. The signs and entrances in the simulation are illustrative.

The eight House cards link to reporting in [The California Tech](https://tech.caltech.edu/). Visit [Lloyd’s light tree](https://robertboy18.github.io/caltech-explorer/#light-tree) for a night view of Caltech Hall. [Dabney’s pumpkin drop](https://robertboy18.github.io/caltech-explorer/#pumpkin-drop) has a replay button. The displays are interpretations of the traditions described by [Caltech Admissions](https://www.admissions.caltech.edu/why-caltech/student-life/traditions-pranks).

Housing references include [undergraduate housing](https://housing.caltech.edu/undergrads/undergrad-houses-and-residences), [graduate residential life](https://ore.caltech.edu/residential-experience/grad), the [Catalina property map](https://housing.caltech.edu/documents/21153/Catalina_Property_Map.pdf) and Caltech's 2026 campus directory. The long building numbered 120 spans two footprint polygons. The [Chen model](src/world/chen/chen.js) follows the campus footprint and the [project photo gallery](https://fpdc.caltech.edu/capital-projects/recent-past-projects/chen-neuroscience-research-building). Campus and student reporting URLs are stored with the tour stops.

## Architecture

The [campus directory](docs/directory.md) has a simulator link for every row in Caltech’s 2026 Buildings by Number list. Press M to search by exact number, with or without leading zeros. Baxter and Ramo share 77. The 109 index rows include one range for 100 through 120. Separate map entries cover the individual Catalina buildings.

- [Bechtel Residence](https://robertboy18.github.io/caltech-explorer/#bechtel) and its [outdoor study tables](https://robertboy18.github.io/caltech-explorer/#bechtel-study) use the [Caltech gallery](https://fpdc.caltech.edu/capital-projects/recent-past-projects/bechtel-residence), [ZGF photographs](https://www.zgf.com/work/191-california-institute-of-technology-the-bechtel-residence) and Facilities footprint. The low dining pavilion has a glass wall, wood ceiling, dark fascia and visible furniture. The placement of tables, books, lights and plantings is illustrative.
- [Resnick Sustainability Center, 19](https://robertboy18.github.io/caltech-explorer/#resnick) follows [Caltech’s exterior and timber gallery photos](https://www.caltech.edu/map/landmark_ajax/613/campus/details). The [Jorgensen Laboratory, 80](https://robertboy18.github.io/caltech-explorer/#jorgensen) model draws from [JFAK’s renovation](https://www.jfak.net/work/resnick-jcap-caltech/) and [the Caltech entry](https://www.caltech.edu/map/landmark_ajax/340/campus/details).
- Caltech's photo entries for [Fairchild Library](https://www.caltech.edu/map/landmark_ajax/360/campus/details), [the amphitheater](https://www.caltech.edu/map/landmark_ajax/361/campus/details), [Kellogg](https://www.caltech.edu/map/landmark_ajax/344/campus/details) and [Parking Structure 3](https://www.caltech.edu/map/landmark_ajax/374/campus/details) informed these exterior models. The simulated parking entrance faces the path south of North Field. The levels below the field are omitted.

[Fly over east campus](https://robertboy18.github.io/caltech-explorer/#east-campus) or start beside [the Athenaeum courts](https://robertboy18.github.io/caltech-explorer/#tennis). Three blue hardcourts sit north of the club. [Athletics](https://robertboy18.github.io/caltech-explorer/#athletics-tennis) has eight sun-faded orange hardcourts in four pairs south of California Boulevard. The map, ground, gates, nets and tree exclusions share [one layout](src/world/athletics/tennis.js). Court grades, wind screens, seating and fixtures are approximations.

Visit the [Center for Student Services](https://robertboy18.github.io/caltech-explorer/#css), [Red Door at Hameetman](https://robertboy18.github.io/caltech-explorer/#red-door), or the [Athenaeum](https://robertboy18.github.io/caltech-explorer/#athenaeum). Walk beneath the south wing of Hameetman or under the Athenaeum entrance arches. The [Student Activities Center stop](https://robertboy18.github.io/caltech-explorer/#sac) shows the South Houses from outside. The basement is not modeled.

The models in [east.js](src/world/athenaeum/east.js) and [hameetman.js](src/world/hameetman/hameetman.js) draw on Facilities footprints, aerial imagery and photos from Caltech's [Hameetman project gallery](https://fpdc.caltech.edu/capital-projects/recent-past-projects/hameetman-center) and campus map entries for [Student Services](https://www.caltech.edu/map/landmark_ajax/320/campus/details), [the Athenaeum](https://www.caltech.edu/map/landmark_ajax/297/campus/details), [the three club courts](https://www.caltech.edu/map/landmark_ajax/389/campus/details) and [the eight Athletics courts](https://www.caltech.edu/map/landmark_ajax/317/campus/details).

Try [Annenberg · CMS](https://robertboy18.github.io/caltech-explorer/#cms), [Chen](https://robertboy18.github.io/caltech-explorer/#chen), [Cahill](https://robertboy18.github.io/caltech-explorer/#cahill) or [the arched bridge](https://robertboy18.github.io/caltech-explorer/#bridge). The exterior renderer uses [a material and bay schedule](src/world/kit/profiles.js) keyed to all 130 modeled Facilities codes, [facade geometry](src/world/houses/facades.js) and [custom landmarks](src/world/kit/campus.js). Colors, dimensions and details are interpretations, especially where a directory photo shows only one wall or an interior. Glazing uses a generated panorama. The pool uses a mirrored view of the actual scene up close on high quality.

### How the scene is rendered

The high quality setting uses depth-based contact shading, cutout foliage shadows, planar water reflections, and procedural materials for surfaces including plaster, concrete, timber and turf. Glass uses an estimated skyline and a parallax effect. Interior details behind most windows are illustrative. The glass pavilions also have modeled interiors. Choose **Settings → Graphics → Low** for a lighter preset, which skips contact shading, planar reflections and sun shadows, draws less distant detail and reduces resolution.

The default combines Warm Patina’s grain and warm colors with Deep Shade’s cooler shade and stronger contact shadows. Compare the [default Ricketts courtyard](https://robertboy18.github.io/caltech-explorer/#at=248,130,0.14,0.09,1.78,1) with the individual presets on High. [Daylight](https://robertboy18.github.io/caltech-explorer/?texture=daylight#at=248,130,0.14,0.09,1.78,1) adds subtle grain and reflected light, [Warm patina](https://robertboy18.github.io/caltech-explorer/?texture=patina#at=248,130,0.14,0.09,1.78,1) emphasizes weathered plaster and uneven paving, and [Deep shade](https://robertboy18.github.io/caltech-explorer/?texture=contrast#at=248,130,0.14,0.09,1.78,1) strengthens shadows around arches and windows. Use `?texture=original` for the earlier materials or remove the `texture` parameter for the default. The colors and surface patterns are estimates informed by a [campus walk](https://www.youtube.com/watch?v=h0VQHSMOjwg&t=302s) and [Wilson Avenue Street View](https://www.google.com/maps/@?api=1&map_action=pano&pano=Nkbrzk4ahp-RrvuTGGBnhw&heading=277&pitch=2&fov=76).

The campus models and textures are original. [Caltech Hall](https://www.caltech.edu/map/landmark_ajax/288/campus/details) and [Beckman Auditorium](https://www.caltech.edu/map/landmark_ajax/301/campus/details) use Caltech’s exterior photographs as references. [Esri World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer) informed the visual review of rooflines, tree cover and courtyards. Roof equipment, glass reflections, planting species, terrain transitions and the two basin levels at Turtle Pond are estimates. Beyond the mapped streets, the city texture is illustrative. No aerial photos or map tiles are bundled with the simulator.

## Data and limits

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived campus database in `public/data/campus.json` is shared under ODbL. The script tries Overpass, then the [OSM map API](https://wiki.openstreetmap.org/wiki/API_v0.6). This snapshot used the map API. Bounds cover Del Mar and California boulevards, with nearby streets for context. Origin is 34.1377° N, 118.1253° W. Positive x points east, y up and negative z north.
- [LA County LARIAC6 building outlines, 2020](https://services.arcgis.com/RmCCgQtiZLDCtblq/arcgis/rest/services/Countywide_Building_Outlines_(2020)/FeatureServer) supplement footprints and heights. Each building records its height source. Missing measurements use storey counts or estimates. Recent construction including Ginsburg was checked against the [Caltech campus map](https://www.caltech.edu/map/campus). Facades, roofs, planted trees and details are approximate. Most buildings are exterior models.
- [Caltech Facilities public GIS](https://arcgis.facilities.caltech.edu/portal/apps/experiencebuilder/experience/?id=0d2f065c04d84e418193f087cec8342e) provides the campus footprints, dining locations and outlines of walks, lawns, planting beds and water. See [Buildings](https://arcgis.facilities.caltech.edu/Server/rest/services/Hosted/Sara_Building_Info/FeatureServer/0), [Dining](https://arcgis.facilities.caltech.edu/Server/rest/services/Hosted/Dining_Services/FeatureServer/0) and [Public Campus Canvas](https://arcgis.facilities.caltech.edu/Server/rest/services/Public_Campus_Canvas_Basemap/MapServer) layers 8–10. Also checked against the [2026 directory](https://www.caltech.edu/documents/162/2026_Campus_Map_with_Directory.2026-07-16.pdf), campus photos and Esri World Imagery for visual reference. The [Ginsburg project](https://fpdc.caltech.edu/capital-projects/current-projects/ginsburg-cqpm) lists September 2026 occupancy. Estimated arrivals for directory entries are for exploration only. The layout, sports markings and building interiors are illustrative.
- [USGS 3DEP, LA B23 tile 11 x39y378](https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/1m/Projects/CA_LosAngeles_B23/TIFF/USGS_1M_11_x39y378_CA_LosAngeles_B23.tif) is the one-meter survey for the core campus, published August 2025. The 1001 × 1201 crop in `relief.bin` contains signed 16-bit little-endian centimetres relative to 230 m. Local surfaces include the arched pool bridge, pool waterline and steps on the approach to Beckman. These details are fitted approximations. Terrain may predate recent construction.
- [USGS 3DEP](https://www.usgs.gov/3d-elevation-program) lidar returns supply approximate land cover and distant roofs and trees. See the [Pasadena survey](docs/pasadena.md) for landmark measurements and the southern horizon correction.
- [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) including USGS elevation data, sampled at 10 m near campus and 200 m across a 60 km square. Grid spacing can be finer than the underlying data. The surrounding neighborhood is simplified.
- [USGS Annual NLCD, CONUS collection 1.2](https://doi.org/10.5066/P14D8CJB) for the 2025 fraction of hard surfaces across the valley. `uv run scripts/valley.py` aggregates the [MRLC data service](https://www.mrlc.gov/data-services-page) to 60 m cells. Distant trees, roofs and lights illustrate density and are estimates.
- [NOAA solar calculator](https://gml.noaa.gov/grad/solcalc/) for solar geometry, refraction and sunrise. [Yale Bright Star Catalogue, 5th edition](https://github.com/brettonw/YaleBrightStarCatalog) via Bretton Wade’s conversion, 8,404 entries through visual magnitude 6.5. [Astronomy Engine](https://github.com/cosinekitty/astronomy) supplies the Moon, planets and Galilean moons. Run `uv run scripts/check_sky.py` to compare with Astropy.
- The telescope uses reduced public maps from [NASA / GSFC and LROC](https://science.nasa.gov/svs/cgi-moon-kit/), [USGS Astrogeology](https://astrogeology.usgs.gov/search/map/mars-viking-global-products) and [NASA / ESA Hubble OPAL](https://archive.stsci.edu/hlsp/opal/opal-jupiter-cycle-32). See [credits, dates and accuracy limits](docs/alpha.md#pasadena-telescope).
- [Southern California Seismic Network](https://doi.org/10.7914/SN/CI), Caltech and USGS, via [SCEDC FDSN](https://service.scedc.caltech.edu/). Event locations and magnitudes from USGS [Hector Mine](https://earthquake.usgs.gov/earthquakes/eventpage/ci9108652), [Parkfield](https://earthquake.usgs.gov/earthquakes/eventpage/nc30228270) and [Yucaipa](https://earthquake.usgs.gov/earthquakes/eventpage/ci14155260). CI.PAS HL channels end in October 2006, before the suggested 2008, 2014 and 2019 events. ObsPy removes the response using 0.08/0.16/18/22 Hz prefilter corners, then resamples 80 Hz data to 50 Hz. Each 40 s clip starts seven seconds before the filtered peak vector acceleration. Columns are east, north, vertical displacement in m, then acceleration in m/s² in the same order. Gain magnifies camera motion. These clips do not model structural damage or local soil response.
- [Caltech walking tour](https://www.caltech.edu/documents/153/Walking_Tour_2024.pdf), campus map, Caltech Athletics and Wikipedia. Individual sources are linked in `public/data/landmarks.json` and the game introductions. Manrope is distributed under the SIL Open Font License. No web images are used.
- The orange cart’s hum is a trimmed and equalized version of [19_2500_4062.wav by Chippy569](https://freesound.org/people/Chippy569/sounds/162510/), a [CC0](https://creativecommons.org/publicdomain/zero/1.0/) recording, lowered and filtered in the browser.

## Verification and updates

Run `PATH_AUDIT=1 npm test -- --reporter=verbose -t centerlines` to find bike routes blocked for more than two continuous metres. The [December 2026 audit](https://github.com/Robertboy18/caltech-explorer/blob/4c3f0b212dc4e3826fe4e836fd3174f3b1f4a856/PATH_AUDIT.md) documents the original 77 flags and estimated clearances. [Ride through the Calder Arches](https://robertboy18.github.io/caltech-explorer/#calder-arches) to see the Church–Crellin passage.

Run `npm test`, `npm run build`, `npx playwright install chromium` and `npm run e2e`. To use an installed Chromium, set `CHROME_PATH`. Playwright writes screenshots to `test-results/`. On pull requests and pushes to main, Check simulator runs the unit tests, builds once, and checks entry and exit at Red Door in Chromium. Documentation-only updates under docs/ or to root Markdown files skip this workflow. Once checks pass on main, Cloudflare Pages and GitHub Pages publish the same build. Run Full browser tests from the Actions tab for the complete suite without deploying. Failed browser jobs upload diagnostic artifacts.

Run `python scripts/directory.py` with Poppler installed to extract the numbered directory, then `node scripts/catalog.mjs` to refresh its links. The checked-in JSON is ready to use. To refresh it, install `scripts/requirements.txt` in a Python virtual environment. From the repository root run `python scripts/NAME.py` for each of campus, terrain, relief, stars, quakes and landmarks. Downloads are cached in `.cache/`. Recheck the hand-tuned tour arrivals and landmarks after a data refresh.
