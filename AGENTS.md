# Dailygoof — Agent Instructions

## Product vision
Dailygoof is a collection of charming, original daily browser games. Every game should be easy to understand, quick to play, satisfying to master, and worth returning to tomorrow. Flydle is the first game. Build a reusable platform, not a Flydle-specific website.

## Architecture
- Use Astro with static output, strict TypeScript, CSS and PixiJS for games that benefit from canvas rendering. Prefer simple browser APIs where sufficient.
- Deployable to Cloudflare Pages as static files. No backend, database, authentication, payment processing, secrets or paid runtime services in the initial release.
- Use npm, commit the lockfile, and document development, testing and deployment commands.
- Keep game-specific code and assets isolated from shared platform code. Use a typed game registry for metadata, routes, instructions, availability and thumbnails. Adding a game must not require editing unrelated games.
- Use stable routes such as /games/flydle/ and a homepage listing available games. Do not publish fake playable games or empty SEO pages.
- Separate deterministic simulation, scoring, rendering, input and persistence. Avoid premature abstractions; extract genuinely reusable platform features.
- Lazy-load game engines and assets on game pages only. Dispose of listeners, timers, audio and rendering resources on teardown.

## Daily challenge contract
- Use a single documented global daily reset at 00:00 UTC initially. Show the next reset in the player's local time and display a countdown. Freeze the challenge ID when a session starts.
- Derive each game's challenge from a stable game ID, UTC date, explicit generator version and seeded PRNG. Never use Math.random for challenge parameters. Use canonical logical coordinates independent of viewport size or pixel density.
- Keep generated challenges reproducible across devices and reloads. Version generation changes and preserve previously released challenge definitions where practical. No server is required for daily generation.
- Use monotonic elapsed time for gameplay. Rendering frame rate must not change simulation results. Define background-tab behavior explicitly and prevent pause/resume exploits in normal play.
- Store completed rounds immediately. Refreshing must not grant extra official attempts. Persist an attempt-start marker and document how interrupted attempts are handled. Practice, if offered, must be clearly separated from official daily statistics.
- Local-only progress and client-side anti-cheat are best-effort; do not claim tamper resistance.

## Future accounts and subscriptions
- Define small typed persistence interfaces for progress, settings and statistics with a localStorage implementation. Use versioned schemas, validation and migrations; handle storage failures gracefully.
- Use stable game IDs, challenge IDs and round IDs. Keep data serializable and suitable for future account synchronization.
- Keep entitlement checks and advertising policy centralized so future subscriptions can disable ads without rewriting games. Do not build fake authentication, billing or server-side security now.
- Do not collect personal data unnecessarily. Future authoritative leaderboards, cross-device synchronization and paid entitlements will require trusted backend services.

## UX and visual direction
- Dailygoof should feel playful, warm, polished and approachable, not like a generic dashboard or template. Give games individual visual identities within a consistent site shell.
- Prioritize the game above the fold. Use concise instructions, obvious start controls, clear state changes, and satisfying result screens.
- Support desktop and mobile, mouse and touch, responsive scaling, accessible menus, visible focus, readable contrast, reduced-motion preferences and optional sound with a mute control. Do not claim that a visual tracking game is fully accessible to every disability.
- Avoid layout shifts, unnecessary modals, forced registration, autoplay audio and intrusive animations outside gameplay.
- Use original or appropriately licensed assets only. Record third-party asset sources and licenses. Never silently hotlink assets or require external asset services at runtime.

## Advertising
- Reserve responsive, stable ad placements outside the playable area. Prefer one below-game placement and an optional desktop sidebar when space permits. Never place ads near gameplay targets or controls, over the game, between rounds, or in timed gameplay.
- No popups, interstitials, forced video, sticky overlays or deceptive ad styling. Clearly distinguish advertisements from content.
- Centralize ad components and configuration. Default to disabled production ads until a real publisher configuration is supplied. Development placeholders must be clearly identified and must not look like live ads.
- Load third-party ad scripts only when configured and after any required consent. Document privacy, consent, provider approval and ads.txt setup as launch tasks; do not fabricate publisher IDs or claim compliance automatically.
- Keep ad-free mode possible through future subscription entitlements. Ad failures must never interrupt gameplay.

## Shared platform features
- Homepage, game registry, consistent navigation, game instructions, daily challenge numbering, completion state, statistics, streaks, shareable spoiler-free results, and next-challenge countdown.
- Sharing must work without accounts. Use native sharing when supported, clipboard fallback and a selectable text fallback.
- Track statistics per game; count streaks by consecutive challenge dates, not rolling 24-hour intervals. Never double-count a completed challenge.
- Include useful game-specific page titles, descriptions, canonical URLs when a production origin is configured, social metadata, sitemap and robots configuration. Use substantive human-readable instructions rather than SEO filler.
- Keep privacy/about pages truthful about actual implemented behavior.

## Flydle requirements
- Three official rounds per daily challenge. Use predictable constant-velocity movement with specular wall reflections in a fixed 2D rectangular playfield. The dollhouse kitchen is decorative, not an obstacle course.
- Show the fly for 3 seconds, hide it for 3 seconds with input disabled, then allow one catch attempt during a 5-second window. The fly continues moving invisibly. Freeze the simulation at the exact valid input time; a timeout is a miss.
- Fade the room to darkness at the transition without extending visible tracking time. Restore lighting at the result. Provide clear phase cues and a countdown without revealing the fly.
- Use a logical hitbox matching the visible fly silhouette/body as closely as practical, surrounded by configurable circular catch and close zones. Report the shortest distance to the actual fly hitbox, not its center. Direct hits report zero distance.
- PERFECT: purple, direct hit, green cartoon bug splat. CAUGHT: yellow, within catch radius, chopsticks animate to the actual fly position and hold it; retain a marker at the player's click. CLOSE: black, within close radius, fly dances. MISS: red, outside close radius or timeout, fly dances. Show distance in dark text for all clicked outcomes; timeout has no measured distance and must say so.
- Reveal the true fly location and click marker; optionally show hitbox rings on the result only. Keep result feedback readable against the restored room lighting.
- Use continuous distance-based scoring, with a configurable maximum of 1,000 points per round and 3,000 per day. Perfect scores 1,000, timeout scores zero. Scoring must be monotonic with distance, bounded, deterministic and documented.
- Use a charming illustrated dollhouse kitchen, a readable animated fly, wooden chopsticks, warm lighting, and short expressive result animations. Keep decorative assets out of the way of tracking. Use original vector/procedural art if no supplied art exists.
- Difficulty should increase across the three rounds without introducing random direction changes, acceleration, teleportation or hidden obstacles. Tune speeds and radii through playtesting rather than treating initial values as final.

## Quality and workflow
- Read this file before modifying the repository. Inspect existing code and preserve unrelated work. Keep changes focused and avoid unnecessary dependencies.
- Write unit tests for deterministic daily generation, wall reflections (including corners and multiple bounces), phase boundaries, coordinate mapping, hitbox distances, scoring, persistence, streaks and duplicate completion protection.
- Write browser tests for the full three-round flow, early input rejection, timeout, reload, daily reset, mobile layout and sharing fallback. Use controllable clocks or test fixtures rather than flaky real-time sleeps where possible.
- Run formatting/linting if configured, type checks, unit tests, browser tests where available, and the production build. Inspect desktop and mobile screenshots when tooling permits.
- Do not claim tests passed unless actually executed. Report failures, assumptions, unfinished features and launch blockers.
- Maintain README with setup, architecture, adding a game, daily reset and versioning, testing, deployment, advertising configuration and future backend integration notes.
- Never commit secrets, credentials, private data or generated dependency directories. Do not deploy, purchase services or configure external accounts without explicit authorization.
