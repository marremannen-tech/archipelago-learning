# Archipelago Learning

**[▶ Play in your browser](https://marremannen-tech.github.io/archipelago-learning/)** · Swedish · Desktop and mobile · No sign-in

[![Motorboat approaching the islands in Archipelago Learning](docs/screenshots/sailing.jpg)](https://marremannen-tech.github.io/archipelago-learning/)

Explore a Swedish archipelago by motorboat and on foot. In **Den försvunna ritningen** (The Missing Drawing), a digital assistant has misplaced a historic drawing. Compare clues from five islands, check the assistant’s claims and solve the mystery. Learning buoys introduce practical AI literacy. The game and lessons are in Swedish.

## Screenshots

| Start your journey | Explore the village | Follow the clues |
| :---: | :---: | :---: |
| [![Opening view over the archipelago](docs/screenshots/title.jpg)](docs/screenshots/title.jpg) | [![The village in the story album](docs/screenshots/village.jpg)](docs/screenshots/village.jpg) | [![The captain’s logbook](docs/screenshots/journal.jpg)](docs/screenshots/journal.jpg) |

## Run locally

Use Node.js 24, npm and a browser with WebGL 2. From the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No cloud account, API key or backend is needed. Use W/S for throttle and reverse, A/D to steer, Shift for extra speed, Space to brake, M for the chart and L for the logbook. Touch controls are available on mobile. Progress is stored in the browser for the current origin. No analytics are included.

## Test and publish

```sh
npm test
npm run build
npm run preview
```

The [Pages workflow](.github/workflows/pages.yml) tests and builds each push to main, then publishes only the static build. For a fork, choose **Settings → Pages → Source → GitHub Actions** and update the play links above.

Serve the **contents** of `dist` together over HTTP(S), not by double-clicking the HTML. Relative URLs support hosting under a subdirectory. Keep the bundled license notices. The preview server is for local checks only. All files in the public directory are deployed as-is; never put credentials or personal records there.

## Customize

- [World](public/worlds/archipelago.json): island positions, landing points and docks. A new island type also needs geometry and walking rules in [the world modules](src/world). Test routes and collisions after moving islands.
- [Lessons](public/courses/ai-introduktion): edit the numbered JSON files. Preserve IDs and check the [lesson validator](src/education/course.ts). Keep [the exploration data](public/courses/explore.json) consistent.
- [Story](public/adventures/den-forsvunna-ritningen/adventure.json): dialogue, clues and finale. The [opening album](src/ui/album.json) introduces the story.
- [Rendering](src/engine/graphics.json): adaptive quality settings. [Shaders](src/shaders) handle sky, water and wake. Replace [the wave motif](public/textures/waves.svg) to change the flag and badge.

Contributions are welcome. Include the steps to reproduce a problem and run the tests and build before proposing changes. For graphics changes, compare the same route on desktop and mobile.

## License and credits

[MIT](LICENSE) covers the project code and original game content. Models and sound are generated locally. The illustrations are SVG; the procedural coastal texture packs wood, tiles and stone into RGB channels. Three.js is distributed under [its own MIT license](public/THREE-LICENSE.txt). Development dependencies retain their respective licenses.

Portions of the code are adapted from [Storm Passage](https://github.com/heldeneye/storm-passage), Copyright (c) 2026 Heldeneye, under the MIT License. The [original license and copyright notice](public/STORM-PASSAGE-LICENSE.txt) are included in this repository and in the published game build.
