# Dailygoof

A static collection of original daily browser games. The first game, [Flydle](src/pages/games/flydle.astro), asks players to follow a fly, predict its path after the lights go out, and catch it with chopsticks.

## Develop

Use Node.js 24 and npm. Run these commands at the repository root.

```sh
npm ci
npm run dev
```

Open the local address printed by Astro. The routes are `/`, `/games/fishin/`, `/games/swish/`, `/games/christmas-drive-by/`, `/games/cat-burglar/`, `/games/wave-jumper/`, `/games/hypnotize/`, `/mega-mashup/`, `/gauntlet/`, `/games/half-empty/`, `/games/hotdog-boy/`, `/games/homerundle/`, `/games/flydle/`, `/about/` and `/privacy/`. No keys, environment variables, accounts, external APIs or scheduled jobs are required. Use **Try practice** to repeat games without consuming a daily attempt.

## Verify

```sh
npm run format:check
npm run check
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run preview
```

- `npm run format` applies Prettier. Astro checks strict TypeScript and component templates. Node’s test runner strips TypeScript types and runs the unit tests under `tests/`.
- Build before browser tests. Playwright serves `dist/` on loopback port 4323. If Chromium is already installed, skip the browser download and run `CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e` with its executable path instead.
- The browser tests use a controlled clock, real pointer/touch events, and browser contexts isolated per test. They cover the desktop and phone game loop, input gates, outcomes, timeouts, persistence, tabs, midnight, practice, progress, storage failure and sharing. OS share and clipboard behavior is simulated. Screenshots are under `test-results/` after a run. Traces are retained on failure.
- Before release, test real iOS and Android hardware, Safari, Firefox, audio and native share sheets. Flydle relies on visual tracking and pointing. Menus use native controls and visible focus. Reduced motion suppresses decorative animations while preserving the essential trajectory.

## Deploy to Cloudflare Pages

1. Connect the repository in Pages and choose the production branch. Use the repository root, Node.js 24 (`.node-version` or `NODE_VERSION=24`), the npm lockfile, build command `npm run build` and output directory `dist`. No adapter, Functions or database is needed.
2. Set `PUBLIC_SITE_URL` to the actual HTTPS origin, without a path, before the production build. This populates canonicals, social URLs/images, the share link, absolute sitemap entries and the sitemap reference in robots.txt. Without an origin, the site omits absolute URLs and emits an empty sitemap. Never put secrets in public variables.
3. Verify the generated game URL, metadata, `/sitemap.xml`, `/robots.txt`, storage and sharing on a preview. Use a stable production origin because local progress is origin-specific. Confirm the challenge epoch and privacy wording before going live.

The static build works on other HTTPS hosts that serve directory indexes. Each challenge is calculated in the browser, so no daily rebuild is needed.

### Cloudflare Workers Builds

For a Git-connected Workers project, use `npm run build` as the build command and
`npx wrangler deploy` as the deploy command. The repository's `wrangler.jsonc` uploads
the static `dist/` directory. Use `dailygoof` as the Worker name, or set the config's
`name` to match the existing Worker. The Pages settings above apply to Pages projects.

## Code layout and adding games

- `src/platform/` contains the typed game catalog, UTC calendar, seeded random sequence, persistence interfaces, stats, spoiler-free share formatting and ad policy.
- `src/layouts/Shell.astro` and `src/components/` provide navigation, metadata, the stats dialog, local reset time/countdown, icons and ad placements.
- `src/games/flydle/` owns the simulation, hit testing, input, controller, renderer, styling and poster generation. `public/games/flydle/` holds the local artwork. The home page loads only metadata and a thumbnail. The Flydle controller loads on its own page. One moving SVG and CSS transforms suffice here. For future games with many sprites, load PixiJS in the game entry point and destroy its resources on teardown.

To add a game, create a folder with a metadata module and separate gameplay modules. Pick a stable lowercase ID without colons, an explicit generator version, and a matching route. Provide real instructions, a local thumbnail, duration, round count and maximum points. Register the metadata in `src/platform/games.ts`. Only list playable, available games. The homepage, stats dialog and sitemap iterate over available entries.

Create `src/pages/games/<id>.astro` using the shared shell and components. Give it a unique title and description. Load the game there and supply a typed round extending `Round` with a validator for game-specific fields. Use `fresh`, `start`, `finish` and the shared store, derive scores from saved rounds, and pass spoiler-free lines to the share helper. Add generation fixtures, gameplay unit tests and a complete browser flow. Avoid importing rendering or game runtime code in shared modules.

## Calendar and progress

The shared reset is **00:00 UTC**. Challenge #001 is January 1, 2026. The epoch is in `src/platform/daily.ts`. Confirm it before launch and keep it fixed thereafter. The date selects the challenge independently of its display number.

The seed is `game-id:YYYY-MM-DD:vN`. FNV-1a mixes its UTF-16 code units into a 32-bit seed for Mulberry32. Flydle consumes a fixed sequence for each start position and direction. Practice adds a separate seed suffix and lives only in memory. An idle page updates at reset. Once a daily round starts, the open session retains its challenge through the last round, even past midnight. A new visit after midnight opens the new day.

For future generation changes, retain v1 and its fixtures, add a versioned generator and choose the new version from an announced UTC date. Preserve the saved challenge ID for in-progress days. Avoid changing rules mid-day. Schema versions and generation versions are independent.

Progress is stored in localStorage under `dailygoof:<game-id>:<date>`. Round IDs append a one-based index to the challenge ID. The controller writes an in-flight marker before play and saves each result synchronously. Hiding or leaving a live round forfeits it as a timeout. After a crash, a second page waits for the marker’s deadline in case the original tab is still playing, then consumes any unresolved attempt. Reloading a finished round advances to the next ready screen or the daily summary. An unfinished day does not count toward statistics.

The store validates schema v1, migrates legacy v0 attempt/settings flags on read and falls back to memory with a warning on storage failure. Completed records are the source of truth for history, personal best, daily average and streak. A date is counted once. Streaks run back from today, or yesterday when today is unfinished. There is no rolling 24-hour cutoff. This is best-effort local progress. Clearing storage, changing the device clock or modifying client code can change results.

## Daily modes

Mega Mashup (`/mega-mashup/`) plays level three of the ten available games in a seeded shuffle and sums all points, including penalties. The Gauntlet (`/gauntlet/`) shuffles those games separately for levels one, two and three. Each play must earn at least 750 points. The first failure ends the run. The score is plays cleared, then total points including the last attempt. Swish and Homerun Derby each count as one play per set, with 4, 3 and 3 attempts respectively across the tiers. Mega Mashup uses the last three. Swish spreads its usual range across ten shots for these modes. Hypnotize uses ten crossings per play at 100 points each, starting faster at each tier.

`src/platform/modes.ts` orders the active catalog by ID and applies a Fisher–Yates shuffle keyed by mode, UTC date, schedule version and tier. Bump the schedule version when changing its roster or rules. `run.ts` hosts one same-origin game at a time. The host passes its store, stage settings and date to the game through `stage.ts`. Results use separate mode, tier and game keys. Refreshing resumes at the first incomplete play. A started attempt retains the usual interruption rules. Mode totals, best scores and streaks come from those saved stages, independent of the standalone daily stats. My stats ranks Gauntlet runs by plays cleared and breaks ties with points.

## Feedback and layout

Every game and mode has a feedback dialog. The player picks a category, writes a message and can open a prefilled draft in the public Bryan-Data-Science/dailygoof GitHub issue tracker. Posting requires GitHub sign-in and a separate confirmation on GitHub. Do not ask for private information. No feedback database or client credentials are needed.

The playfield follows Hotdog Boy’s 1.49 landscape and 1:1.24 phone proportions. The portrait Flydle field rotates the logical coordinates and reverses that rotation on input. Fishin has additional phone height and a camera following the hook on wider screens. Practice uses the daily settings and a deterministic per-session sequence seeded by the UTC date.

## Flydle scoring

Flydle shows Watch while the fly is visible, Track at blackout and Catch when taps count. The field is 800 × 480 logical pixels. In `simulation.ts`, `sprite` defines the 48 × 40 model. Keep the CSS size, SVG aspect ratio and model coordinates aligned when changing it. The v4 fly is 75 logical pixels wide. Its orientation and hitbox follow horizontal travel. Speed increases by 50 logical px/s per round.

| Round | Speed (px/s) | Catch radius | Close radius |
| --- | ---: | ---: | ---: |
| 1 | 260 | 82 | 155 |
| 2 | 310 | 74 | 143 |
| 3 | 360 | 68 | 132 |

The v4 generator removes one of sixteen tiles in round one, two to four tiles in round two and five to seven tiles by area in round three. Only the final round can have a diagonal, with a 25% chance. Angled walls reflect velocity along the wall normal. Motion is calculated from the start by finding successive wall impacts, allowing for the width and height of the fly. Striped tiles reject taps. Existing v1, v2 and v3 games keep their original layouts and speeds. The simulation reads monotonic elapsed time. Rendering samples it once per animation frame. Pointer coordinates are scaled from the actual field rectangle, and the event timestamp determines the exact freeze point. With default settings, the visible interval is [0, 3) seconds, blackout is [3, 6), one catch is allowed in [6, 11), and 11 seconds is a timeout.

In `scoring.ts`, capsules approximate the body, eyes, wings, antennae and feet in the SVG’s resting pose. Wing flutter is decorative. Distance `d` is the minimum nonnegative distance to any capsule surface in logical pixels. A direct hit gives zero distance and PERFECT. Otherwise, center distance selects CAUGHT, CLOSE or MISS using the two inclusive radii. The rings explain the categories only after the reveal.

Direct contact earns 1,000. Inside the outer ring, subtract 250 times the distance to the fly divided by that distance plus the remaining gap to the ring. The boundary earns 750. Beyond that ring, the score decays exponentially with a 100 px length scale. Round down to whole points. A timeout earns zero.

## Advertising and future services

Production ads are disabled. To inspect the below-game reservation and optional wide-screen sidebar in development, run:

```sh
PUBLIC_AD_PREVIEW=true PUBLIC_SIDEBAR_AD=true npm run dev
```

The sidebar needs at least 1450 CSS pixels. The slots are labeled, inert and outside gameplay. The session flag hides them without moving the board. All decisions go through `src/platform/ads.ts` and `Ad.astro`. `adFree` overrides both placements.

Before integrating AdSense or another provider, get approval and real placement IDs, confirm consent and regional privacy requirements, update the privacy page, and add the provider’s authorized records to `public/ads.txt`. Gate script loading on configuration, consent, entitlement and a safe display state. Reserve dimensions, isolate errors and never refresh ads during a session. No provider script, tracking or publisher ID ships here.

For accounts, add an authenticated backend and a synchronization adapter around `ProgressStore`, `SettingsStore` and `StatisticsStore`. Merge serialized records by stable challenge and round IDs with explicit conflict rules, keeping completed days idempotent. Verify subscriptions on the server and feed trusted entitlements to the central ad policy before loading any provider code. Authoritative competition would also need server-issued attempts, timing and scoring. Local data alone cannot provide these guarantees.

## Asset credits

All eleven games use original vector artwork. Sound is opt-in. With sound enabled, music starts on the ready screen or at the first interaction allowed by the browser. It continues through reveals and results, pauses when the tab is hidden, and resumes when the player returns. Flydle synthesizes a different tune each round and stops buzzing at blackout. Hotdog Boy plays an original ragtime piano piece. Half Empty pairs an original marimba and nylon guitar tune with filtered noise and short rising bubble tones synthesized in Web Audio during the pour. Homerun Derby uses a stadium-organ arrangement of the opening of the public-domain 1908 chorus “Take Me Out to the Ball Game” (music by Albert Von Tilzer), with an original turnaround. High Moon pairs an original minor-key carnival waltz with synthesized cork pops and hit cues. Christmas Drive-By has a sleigh tune with flute, glockenspiel and pizzicato strings. Fishin uses a light calypso melody. Swish pairs a keyboard riff with drums and bass. Cat Burglar uses pizzicato strings, Wave Jumper features steel drums and Hypnotize has sustained chords. No commercial recordings are used.

The ten local MP3 tracks were rendered with FluidSynth and the [TimGM6mb instrument bank](https://packages.debian.org/stable/timgm6mb-soundfont) (Tim Brechbill and David Bolton, GPL-2.0, [source and notices](https://sources.debian.org/src/timgm6mb-soundfont/)). The font itself is not bundled. To regenerate the tracks on Debian with libfluidsynth3, timgm6mb-soundfont and FFmpeg installed, run `python3 scripts/music.py`. These tools are only needed for music editing.

 Run `npm run poster` to regenerate the checked-in WebP thumbnails after editing the SVGs. Sharp is only used at development time.

[Lilita One](https://fontsource.org/fonts/lilita-one) and [DM Sans](https://fontsource.org/fonts/dm-sans) are bundled locally from Fontsource under the SIL Open Font License 1.1. Copyright and license texts are included in [public/licenses](public/licenses).

## Homerun Derby

[Homerun Derby](src/pages/games/homerundle.astro) gives you ten pitches from behind home plate. Move the circle with the mouse and click or press Space to swing. Touch players tap the ball directly. The strike zone flashes gold within 40 ms of the plate. Fair hits below 350 feet earn 250 plus their distance in feet. Every home run earns 1,000. Misses earn zero. A foul repeats the pitch without spending an attempt.

The v3 generator shuffles six pitch families, varying speed, break direction and target. The renderer and scorer sample the same trajectory in a 960 × 600 field. Defaults are 120% speed, 2 seconds of feedback before the next windup, 75% box size, 100% movement, a 35 px sweet spot radius and ±250 ms timing tolerance. Saved v1 games retain their original settings. The ball continues through the plate and moves during the 120 ms swing. Scoring uses the instant of input. The original URL and game ID preserve saved scores. A fair hit travels `round(20 + 480 × (1 − timing²) × (1 − error²))` feet. Timing is the offset divided by tolerance. Error is the distance from the ball center divided by the sum of the sweet spot radius and 16 px of contact allowance. The field shows swing timing directly beneath the result, with distance for fair balls or an off-target indication for missed aim. The recap lists pitch, result, distance and points. Each windup lasts 850 ms. Simulation, input, rendering and scoring live in `src/games/homerundle/`. All games share the sound helper in `src/platform/`.


## Hotdog Boy

[Hotdog Boy](src/pages/games/hotdog-boy.astro) and Flydle share round controls, persistence, timeout recovery, results and sharing in `src/platform/rounds.ts` and `src/platform/roundResults.ts`. Each game supplies its own simulation, input, audio and rendering. The game navigation in `GameRail.astro` lists the other available games and switches to horizontal scrolling on narrow screens.

Hotdog Boy v4 uses an 800 × 630 field. The upright hot dog travels from a center height of −262 to 632 so the entire sprite clears the field. Existing v1 through v3 saves keep their original timings and catch ranges. After a 480 ms squeeze and 350 ms launch, the hot dog stays above the screen for 1.8 seconds plus or minus 0.2, 0.75 or 1.45 seconds, selected by the daily seed. It returns at 1,600, 2,050 or 2,500 logical px/s with 480 px/s² acceleration. One tap, click or Space press freezes the result at the event timestamp. A tap before re-entry or a timeout scores zero.

Distance is measured vertically from the bun center. The default catch range is 226 px, the sum of the bun and hot dog half lengths minus 4 px for the rounded tip. Up to 18 px earns PERFECT and 1,000 points. Up to 104 px earns CAUGHT. Smaller overlaps beyond the tip earn SAVED. The catch stays where it landed. When more than half protrudes above the bun, the exposed part bends. A low catch stays straight. On an early miss the hand closes the bun and the hot dog bounces away. Both partial outcomes score `round(1000 × (1 − distance / range))`, with a minimum of one. Anything else is a drop. Variation is capped to allow at least 150 ms above the screen.


## Half Empty

[Half Empty](src/pages/games/half-empty.astro) uses the same daily round lifecycle as Hotdog Boy and Flydle. The old Measurable URL redirects here. Half Empty has its own game ID and daily history because the scoring goal changed. Old Measurable records stay in local storage and do not consume Half Empty attempts.

Hold the scene with a mouse, pen or finger, or hold Space. The pitcher lifts for 340 ms and the stream takes 160 ms to reach the cup. The matching release freezes the fill at the event timestamp, even outside the scene. Losing focus, cancelling a touch or leaving during a pour forfeits that round.

The v4 generator chooses from six classic glasses, four ridged cups and twelve unusual shapes. A second seeded sequence changes the proportions of each shape. Party and pint cup taper varies by up to 25% from the base design, the single ridge starts at 25–40% of the height and the double ridges move independently. Even the straightest cups have a subtle change in taper. Each profile defines both the SVG walls and a table of cumulative volume from circular frustums. The liquid level and the dashed 50% line use that table. Pitcher animation never affects the score.

For elapsed time as a fraction `u` of the fill duration after the first drop, the cup fills to `u × (1.2 − 0.2u)` of its capacity. Overflow scores zero. Fill is rounded to the nearest 0.1 percentage point. From 49% through 51% full, the score is 1,000. Outside that range, the score falls linearly to zero at 0% or 100% full.

## High Moon (hidden)

High Moon is excluded from the build, active catalog and modes. Its archived UI lives in `src/games/high-moon/Page.astro` and browser tests in `tests/e2e/high-moon.paused.ts`. The game generates 9–12 hiding places per round in three depth bands. Wolves and decoys rise over rocks, poke through bushes and lean out from behind tree trunks. The camera shifts nearby cover more than distant objects. Reduced motion fixes the camera. The v5 schedule introduces a visitor about every 505, 402 or 344 ms, waiting for a site to clear if needed.

Click or tap the exposed silhouette. Pointer shots use the projected position, camera offset, scale and visible part of the cutout at the event timestamp. Each target counts once. Shots have a 145 ms cooldown.

Each round contains three far wolves worth 200 points each, four middle wolves worth 150 each and three close wolves worth 100 each. Each innocent costs 100 points. The round score cannot fall below zero. Empty shots cost nothing and interrupting a round earns zero. The maximum daily score is 4,500.

## Christmas Drive-By

[Christmas Drive-By](src/pages/games/christmas-drive-by.astro) uses a v2 seeded route through 20 designs, combining five rooflines with four façades. The first two levels visit each design once and the final level deals ten distinct designs again. Openings vary in height and width. The sleigh flies at 205 logical pixels per second in level one, then 278 in levels two and three. Level three adds a vertical sine wave.

Tap, click or press Space before a chimney passes Santa to release its one present. The gift inherits both components of the sleigh velocity and falls at 790 logical pixels per second squared. The camera follows Santa horizontally. The simulation solves for the moment the bottom of the box reaches the chimney rim. If the box’s center line is inside the opening at that time, it earns 100 points. All other drops and skipped houses earn zero. An interrupted flight forfeits that level. A perfect day is 30 deliveries or 3,000 points.


## Fishin

[Fishin](src/pages/games/fishin.astro) gives you three casts. Click Start, then steer by moving the pointer, dragging a finger or holding ← and →. The hook descends at 58, 67 and 77 logical px/s and can move sideways at 210 px/s. Each cast has 16 fish and nine jellyfish. Some fish zigzag, and hitting a pink jellyfish ends the cast for zero points. The v5 generator leaves the water below the starting hook clear and provides a continuous route between the schools to the bottom gold fish. Motion and collision checks use fixed 5 ms steps, including between input events. The first fish caught ends that cast.

From 10 m to 100 m, catches earn 100 to 1,000 points in steps of 100. A crown doubles the score. A miss earns zero. The maximum is 6,000 points.

## Swish

[Swish](src/pages/games/swish.astro) gives you five shots at hoops with changing height and increasing distance. Drag from anywhere on the court to set angle and power. Release inside the starting circle (18 logical pixels) to cancel. Release beyond it to launch. The attempt starts on launch, so cancelling or taking time to aim cannot spend a shot. Full power requires 210 logical pixels by default. Keyboard controls are ↑ and ↓ for angle, ← and → for power, Escape to cancel and Space to shoot.

The old Hoop Shot page redirects to Swish. Its internal game ID stays `hoop-shot` to keep saved scores, and streaks. The v2 simulation integrates at 240 Hz with gravity, collisions against the rim and backboard, and a downward crossing test for baskets. A clean swish scores 1,000 points. A bank earns 750. Any made shot that touches the rim earns 500. Rebounds stay live until a make or floor contact. Misses earn zero. The maximum is 5,000 points.


## Starting a game

The first round opens with Start, instructions, practice and sound. A 1.2 second reminder precedes the first round. The centered Next round button goes straight to play for subsequent rounds. Leaving during this reminder spends no attempt. Half Empty and Swish wait for the first pour or shot before recording an attempt.

## Cat Burglar

[Cat Burglar](src/pages/games/cat-burglar.astro) gives one drop per level. Click, tap or press Space within 12 seconds. The crane defaults to 125% speed (800 ms to the sidewalk) and walkers to 160%. The first level has only cats. The second has five cats and three people moving in both directions. The third adds six more people. A cat scores 1,000 points, a pedestrian costs 1,000 points and an empty bag scores zero. Totals may be negative. The bag opens before landing, fully covers the target and wiggles during the lift unless reduced motion is enabled.

## Wave Jumper

[Wave Jumper](src/pages/games/wave-jumper.astro) has three ten-second levels. Click, tap or press Space to jump for 720 ms. Each crest checks clearance at the instant it reaches the rock. Survive for one point per 10 ms, up to 1,000 per level. Waves get taller, faster and closer together. At default settings, the window for clearing a crest narrows from about 366 ms to 153 ms.

## Hypnotize

[Hypnotize](src/pages/games/hypnotize.astro) starts with a daily interval of 1,000–1,150 ms between bottom crossings. The watch accelerates continuously until the interval reaches about 36% of its starting value. Click, tap or press Space within 55 ms of the bottom crossing in either direction. Each crossing earns ten points. A missed crossing or mistimed tap ends the single run, which caps at 100 crossings and 1,000 points.
