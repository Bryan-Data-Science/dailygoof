# Dailygoof

A static collection of original daily browser games. The first game, [Flydle](src/pages/games/flydle.astro), asks players to follow a fly, predict its path after the lights go out, and catch it with chopsticks.

## Develop

Use Node.js 24 and npm. Run these commands at the repository root.

```sh
npm ci
npm run dev
```

Open the local address printed by Astro. The routes are `/`, `/games/fishin/`, `/games/hoop-shot/`, `/games/christmas-drive-by/`, `/games/high-moon/`, `/games/half-empty/`, `/games/hotdog-boy/`, `/games/homerundle/`, `/games/flydle/`, `/about/` and `/privacy/`. No keys, environment variables, accounts, external APIs or scheduled jobs are required. Use **Try practice** to repeat games without consuming a daily attempt.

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

## Flydle tuning

The field is 800 × 480 logical pixels. In `simulation.ts`, `sprite` defines the 48 × 40 model. Keep the CSS size, SVG aspect ratio and model coordinates aligned when changing it. The v4 fly is 75 logical pixels wide. Its orientation and hitbox follow horizontal travel. In practice, adjust fly width, starting speed, watch time and wait time before each round. Speed increases by 50 logical px/s per round. Sliders keep their values until reset or page reload.

| Round | Speed (px/s) | Catch radius | Close radius |
| --- | ---: | ---: | ---: |
| 1 | 260 | 82 | 155 |
| 2 | 310 | 74 | 143 |
| 3 | 360 | 68 | 132 |

The v4 generator removes one of sixteen tiles in round one, two to four tiles in round two and five to seven tiles by area in round three. Only the final round can have a diagonal, with a 25% chance. Angled walls reflect velocity along the wall normal. Motion is calculated from the start by finding successive wall impacts, allowing for the width and height of the fly. Striped tiles reject taps. Existing v1, v2 and v3 games keep their original layouts and speeds. The simulation reads monotonic elapsed time. Rendering samples it once per animation frame. Pointer coordinates are scaled from the actual field rectangle, and the event timestamp determines the exact freeze point. With default settings, the visible interval is [0, 3) seconds, blackout is [3, 6), one catch is allowed in [6, 11), and 11 seconds is a timeout.

In `scoring.ts`, capsules approximate the body, eyes, wings, antennae and feet in the SVG’s resting pose. Wing flutter is decorative. Distance `d` is the minimum nonnegative distance to any capsule surface in logical pixels. A direct hit gives zero distance and PERFECT. Otherwise, center distance selects CAUGHT, CLOSE or MISS using the two inclusive radii. The rings explain the categories only after the reveal.

The continuous score is `maxPoints × exp(-d / falloff)`, rounded down for display and totals. The initial falloff is 162 px. A higher value makes distant taps more rewarding. The maximum in `meta.ts` is 1,000 per round, or 3,000 daily. A timeout has no measured distance and earns zero. Recheck difficulty with human playtesters on small screens before fixing a release version.

## Advertising and future services

Production ads are disabled. To inspect the below-game reservation and optional wide-screen sidebar in development, run:

```sh
PUBLIC_AD_PREVIEW=true PUBLIC_SIDEBAR_AD=true npm run dev
```

The sidebar needs at least 1450 CSS pixels. The slots are labeled, inert and outside gameplay. The session flag hides them without moving the board. All decisions go through `src/platform/ads.ts` and `Ad.astro`. `adFree` overrides both placements.

Before integrating AdSense or another provider, get approval and real placement IDs, confirm consent and regional privacy requirements, update the privacy page, and add the provider’s authorized records to `public/ads.txt`. Gate script loading on configuration, consent, entitlement and a safe display state. Reserve dimensions, isolate errors and never refresh ads during a session. No provider script, tracking or publisher ID ships here.

For accounts, add an authenticated backend and a synchronization adapter around `ProgressStore`, `SettingsStore` and `StatisticsStore`. Merge serialized records by stable challenge and round IDs with explicit conflict rules, keeping completed days idempotent. Verify subscriptions on the server and feed trusted entitlements to the central ad policy before loading any provider code. Authoritative competition would also need server-issued attempts, timing and scoring. Local data alone cannot provide these guarantees.

## Asset credits

All eight games use original vector artwork. Sound is opt-in. With sound enabled, music starts on the ready screen or at the first interaction allowed by the browser. It continues through reveals and results, pauses when the tab is hidden, and resumes when the player returns. Flydle synthesizes a different tune each round and stops buzzing at blackout. Hotdog Boy plays an original ragtime piano piece. Half Empty pairs an original marimba and nylon guitar tune with filtered noise and short rising bubble tones synthesized in Web Audio during the pour. Homerundle uses a stadium-organ arrangement of the opening of the public-domain 1908 chorus “Take Me Out to the Ball Game” (music by Albert Von Tilzer), with an original turnaround. High Moon pairs an original minor-key carnival waltz with synthesized cork pops and hit cues. Christmas Drive-By has a sleigh tune with flute, glockenspiel and pizzicato strings. Fishin uses a light calypso melody. Hoop Shot pairs a keyboard riff with drums and bass. No commercial recordings are used.

The seven local MP3 tracks were rendered with FluidSynth and the [TimGM6mb instrument bank](https://packages.debian.org/stable/timgm6mb-soundfont) (Tim Brechbill and David Bolton, GPL-2.0, [source and notices](https://sources.debian.org/src/timgm6mb-soundfont/)). The font itself is not bundled. To regenerate the tracks on Debian with libfluidsynth3, timgm6mb-soundfont and FFmpeg installed, run `python3 scripts/music.py`. These tools are only needed for music editing.

 Run `npm run poster` to regenerate the checked-in WebP thumbnails after editing the SVGs. Sharp is only used at development time.

[Lilita One](https://fontsource.org/fonts/lilita-one) and [DM Sans](https://fontsource.org/fonts/dm-sans) are bundled locally from Fontsource under the SIL Open Font License 1.1. Copyright and license texts are included in [public/licenses](public/licenses).

## Homerundle

[Homerundle](src/pages/games/homerundle.astro) gives you ten pitches from behind home plate. Move the circle with the mouse and click or press Space to swing. Touch players tap the ball directly. The gold strike zone marks the timing window. Fair hits earn one point per foot, with a 10× multiplier at 350 feet or more. The maximum is 500 feet and 5,000 points per pitch. Misses and fouls earn zero.

The v2 generator shuffles six pitch families, varying speed, break direction and target. The renderer and scorer sample the same trajectory in a 960 × 600 field. Practice settings apply to the next pitch and stay in memory. Defaults are 120% speed, 2 seconds of feedback before the next windup, 75% box size, 100% movement, a 35 px sweet spot radius and ±250 ms timing tolerance. Saved v1 games retain their original settings. The timing bar beneath the box and scoring use the same gold window. A fair hit travels `round(20 + 480 × (1 − timing²) × (1 − error²))` feet. Timing is the offset divided by tolerance. Error is the distance from the ball center divided by the sum of the sweet spot radius and 16 px of contact allowance. The field shows swing timing directly beneath the result, with distance for fair balls or an off-target indication for missed aim. The recap lists pitch, result, distance and points. Each windup lasts 850 ms. Simulation, input, rendering and scoring live in `src/games/homerundle/`. All games share the sound helper in `src/platform/`.


## Hotdog Boy

[Hotdog Boy](src/pages/games/hotdog-boy.astro) and Flydle share round controls, persistence, timeout recovery, results and sharing in `src/platform/rounds.ts` and `src/platform/roundResults.ts`. Each game supplies its own simulation, input, audio and rendering. The game navigation in `GameRail.astro` lists the other available games and switches to horizontal scrolling on narrow screens.

Hotdog Boy v3 uses an 800 × 500 field. The upright hot dog travels from a center height of −132 to 632 so the entire sprite clears the field. Existing v1 and v2 saves keep their original timings and catch ranges. After a 480 ms squeeze and 350 ms launch, the hot dog stays above the screen for 1.8 seconds plus or minus 0.2, 0.75 or 1.45 seconds, selected by the daily seed. It returns at 1,050, 1,400 or 1,750 logical px/s with 480 px/s² acceleration. One tap, click or Space press freezes the result at the event timestamp. A tap before re-entry or a timeout scores zero.

Distance is measured vertically from the bun center. The default catch range is 226 px, the sum of the bun and hot dog half lengths minus 4 px for the rounded tip. Up to 18 px earns PERFECT and 1,000 points. Up to 104 px earns CAUGHT. Smaller overlaps beyond the tip earn SAVED. The catch stays where it landed. Any overhanging majority bends around the bun, and an early miss closes the bun and bounces the hot dog away. Both partial outcomes score `round(1000 × (1 − distance / range))`, with a minimum of one. Anything else is a drop. Practice sliders adjust the starting speed, increase per round, mean wait, variation and catch range. Variation is capped to allow at least 150 ms above the screen.


## Half Empty

[Half Empty](src/pages/games/half-empty.astro) uses the same daily round lifecycle as Hotdog Boy and Flydle. The old Measurable URL redirects here. Half Empty has its own game ID and daily history because the scoring goal changed. Old Measurable records stay in local storage and do not consume Half Empty attempts.

Hold the scene with a mouse, pen or finger, or hold Space. The pitcher lifts for 340 ms and the stream takes 160 ms to reach the cup. The matching release freezes the fill at the event timestamp, even outside the scene. Losing focus, cancelling a touch or leaving during a pour forfeits that round. Practice supports 50–175% flow.

The v2 generator selects a cylinder, party cup or pint glass, then a single- or double-ridge fountain cup, then an hourglass, pear, diamond, beehive, flask or ripple cup. Each profile defines both the SVG walls and a table of cumulative volume from circular frustums. The liquid level and the dashed 50% line use that table. Pitcher animation never affects the score.

For elapsed time as a fraction `u` of the fill duration after the first drop, the cup fills to `u × (1.2 − 0.2u)` of its capacity. Overflow scores zero. Fill is rounded to the nearest 0.1 percentage point. From 49% through 51% full, the score is 1,000. Outside that range, the score falls linearly to zero at 0% or 100% full.

## High Moon

[High Moon](src/pages/games/high-moon.astro) is a three-round cardboard shooting gallery. The v3 daily seed schedules ten werewolves and eight innocents per round. Cutouts peek over rocks, bushes and a stump or run through six gaps in the trees. New targets appear every 480, 385 or 315 ms on average. Pairs of wolves appear in different gaps while other targets are still visible. Existing v1 and v2 attempts retain their previous schedules. Each wave is faster. Practice rerolls the gallery and offers a 60–135% pace slider.

Fire with a click, a tap or a lane key (Q W E above A S D). Input and rendering share the same vertical curve, horizontal position and tree boundaries. Each key fires at the center of a clearing. Pointer shots are transformed to local SVG coordinates and checked against the exposed silhouette at the event timestamp. Each cutout scores once. All shots have a 145 ms cooldown.

Each wolf earns 100 points and each innocent costs 100. Empty shots cost nothing. The round score is floored at zero after penalties and capped by the ten wolves. Interrupting a live round scores zero. The maximum daily score is 3,000.

## Christmas Drive-By

[Christmas Drive-By](src/pages/games/christmas-drive-by.astro) uses a v1 seeded route through 20 designs, combining five rooflines with four façades. The first two levels visit each design once and the final level deals ten distinct designs again. Openings vary in height and width. The sleigh flies at 205 logical pixels per second in level one, then 278 in levels two and three. Level three adds a vertical sine wave. Practice allows speeds from 65% to 125%.

Tap, click or press Space before a chimney passes Santa to release its one present. The gift inherits both components of the sleigh velocity and falls at 790 logical pixels per second squared. The camera follows Santa horizontally. The simulation solves for the moment the bottom of the box reaches the chimney rim. If the box’s center line is inside the opening at that time, it earns 100 points. All other drops and skipped houses earn zero. An interrupted flight forfeits that level. A perfect day is 30 deliveries or 3,000 points.


## Fishin

[Fishin](src/pages/games/fishin.astro) gives you three casts. Click Cast line, then steer by moving the pointer, dragging a finger or holding ← and →. The hook descends at 42, 48 and 55 logical px/s and can move sideways at 150 px/s. The v1 generator leaves a continuous route between the schools to the bottom gold fish. Motion and collision checks use fixed 5 ms steps, including between input events. The first fish caught ends that cast.

From 10 m to 50 m, catches earn 100, 150, 200, 250 or 300 points. A crown means triple points. A miss earns zero. The maximum is 2,700 points. Practice lets you change the sink speed.

## Hoop Shot

[Hoop Shot](src/pages/games/hoop-shot.astro) gives you five shots at hoops with changing height and increasing distance. Aim with the pointer or ↑ and ↓. Hold the pointer or Space to charge and release to throw. The daily reaches full power in 1.3 seconds and times out after seven seconds of holding. Practice lets you change the charge time.

The v1 simulation integrates at 240 Hz with gravity, collisions against the rim and backboard, and a downward crossing test for baskets. A basket earns 1,000 points, including bank shots. Misses earn zero. The maximum is 5,000 points.
