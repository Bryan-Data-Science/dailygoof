import { currentStage } from './stage.ts';
import { launchScreen } from './launch.ts';
import { utcDay, dayNumber } from './daily.ts';
import { browserStore, finish, fresh, start } from './storage.ts';
import { share, shareText } from './share.ts';
import type { Game } from './games.ts';
import type { Progress, Round } from './storage.ts';
import { get, roundResults } from './roundResults.ts';
import { soundEffects } from './sound.ts';
type Audio = ReturnType<typeof soundEffects>;
interface TimedGame<L, R extends Round, S extends Record<string, number>, Input> {
  game: Game;
  defaults: S;
  levels: (seed: string, settings?: S) => L[];
  validResult: (r: Round) => r is R;
  evaluate: (id: string, level: L, elapsed: number, input: Input | null) => R;
  distanceText: (r: R) => string;
  shareLine: (r: R) => string;
  view: {
    board: HTMLElement;
    fieldEl: HTMLElement;
    ready: (p: Progress<R>, l: L, practice: boolean) => void;
    reveal: (p: Progress<R>, l: L) => void;
  };
  draw: (l: L, elapsed: number, sounds: Audio | null) => void;
  listenForCatch: (
    el: HTMLElement,
    level: () => L,
    start: () => number | null,
    settle: (input: Input | null, t: number) => void,
    signal: AbortSignal,
    begin: (timestamp: number) => void,
  ) => void;
  // Simulations may finish on contact or at the end of an animated shot.
  resolved?: () => Input | null | undefined;
  timeoutInput?: Input;
  waitForInput?: boolean;
  music: (audio: Audio, round: number) => void;
  load?: () => Promise<void>;
}
export function mountRounds<
  L extends { clock: { end: number } },
  Result extends Round,
  S extends Record<string, number>,
  Input,
>(config: TimedGame<L, Result, S, Input>) {
  const { validResult, evaluate, view, listenForCatch } = config;
  const run = currentStage(config.game.id);
  const game = run?.game ?? config.game;
  const sessionDay = () => run?.day ?? utcDay();
  const levels = (seed: string) =>
    run ? config.levels(run.seed).slice(run.offset, run.offset + game.rounds) : config.levels(seed);
  const controller = new AbortController();
  const { signal } = controller;
  const db = run?.db ?? browserStore(),
    sounds = soundEffects();
  const mode = get<HTMLButtonElement>('#mode'),
    notice = get('#notice'),
    audio = get('#audio'),
    action = get<HTMLButtonElement>('#action');
  const launch = launchScreen(game, action, mode, audio, signal);
  const manual = config.waitForInput;
  function showLaunch() {
    if (run) launch.show(false, !!p.rounds.length);
    else if (!p.rounds.length) launch.show(practice);
    else if (manual) launch.close();
    else launch.show(practice, true);
  }
  const policy = get('#policy'),
    policyText = policy.textContent;
  let sound = db.settings().sound;
  let practice = false;
  let p = fresh<Result>(game, sessionDay());
  let challenge = levels(p.challenge);
  let started: number | null = null;
  let frame = 0;
  let loaded = false;
  const deadline = () => challenge[p.rounds.length]!.clock.end;
  let practiceCount = 0;
  let waiting: number | undefined;
  function clearWait() {
    window.clearTimeout(waiting);
    waiting = undefined;
  }
  let stage: 'ready' | 'running' | 'reveal' | 'results' = 'ready';

  const resumeMusic = sounds.bindMusic(
    signal,
    () => sound && loaded,
    () => {
      const index =
        stage === 'reveal' || stage === 'results' ? p.rounds.length - 1 : p.rounds.length;
      config.music(sounds, index + (run?.offset ?? 0));
    },
  );
  function updateSound() {
    audio.setAttribute('aria-pressed', String(sound));
    audio.title = sound ? 'Mute sound' : 'Turn sound on';
  }
  function announce(message = '') {
    notice.hidden = !message;
    notice.textContent = message;
  }
  function refreshControls() {
    get('#challenge').textContent = practice ? 'Practice' : '#' + dayNumber(p.day);
    mode.textContent = practice ? 'Back to daily' : 'Try practice';
    mode.disabled = !loaded;
    mode.hidden = stage === 'running' || (!practice && stage === 'reveal');
    policy.textContent = practice ? 'Unlimited practice · No daily scores or streaks' : policyText;
    policy.hidden = stage === 'results' && !practice;
    get('#today').hidden = practice || p.day === utcDay() || stage !== 'results';
    document.body.toggleAttribute(
      'data-session',
      stage === 'running' || stage === 'reveal' || (stage === 'ready' && p.rounds.length > 0),
    );
  }
  function ready(continueNow = false) {
    stage = 'ready';
    view.ready(p, challenge[p.rounds.length]!, practice);
    if (run)
      get('#round').textContent =
        game.rounds > 1
          ? 'Shot ' + (p.rounds.length + 1) + ' / ' + game.rounds
          : 'Level ' + run.tier;
    if (continueNow) launch.close();
    else showLaunch();
    resumeMusic();
    action.disabled = !loaded;
    refreshControls();
  }
  function summarize() {
    launch.close();
    stage = 'results';
    if (run) {
      run.advance();
      return;
    }
    resumeMusic();
    roundResults(game, config.distanceText, p, practice, db.stats(game, p.day));
    refreshControls();
  }
  function openDaily() {
    clearWait();
    practice = false;
    announce();
    const record = db.load(game, sessionDay());
    if (!record.rounds.every(validResult)) {
      announce('Some saved round details are unreadable. Practice is still available.');
      mode.hidden = false;
      mode.disabled = false;
      action.disabled = true;
      view.board.hidden = true;
      get('#results').hidden = true;
      mode.textContent = 'Try practice';
      return;
    }
    p = { ...record, rounds: record.rounds };
    challenge = levels(p.challenge);
    if (p.active) {
      // A second tab must not turn the original tab's live round into a miss.
      // The wall clock only limits recovery time. It never controls simulation.
      const remaining = (p.activeUntil ?? 0) - Date.now();
      if (remaining > 0 && remaining <= deadline() + 1000) {
        ready();
        action.disabled = true;
        if (view.fieldEl instanceof HTMLButtonElement) view.fieldEl.disabled = true;
        announce(
          'A daily round is in progress. Finish it in the original tab or wait for its timer.',
        );
        waiting = window.setTimeout(openDaily, remaining + 50);
        return;
      }
      const r = evaluate(p.active, challenge[p.rounds.length]!, deadline(), null);
      p = finish(p, r);
      db.save(game, p);
      announce('Interrupted round recorded as a miss. Your other rounds are saved.');
    }
    if (p.rounds.length === game.rounds) summarize();
    else ready();
  }
  function openPractice() {
    clearWait();
    announce();
    practice = true;
    p = fresh<Result>(game, sessionDay());
    challenge = levels(p.challenge + ':practice:' + ++practiceCount);
    ready();
  }
  function settle(click: Input | null, elapsed: number) {
    if (started === null || !p.active) return;
    started = null;
    cancelAnimationFrame(frame);
    const level = challenge[p.rounds.length]!;
    const result = evaluate(p.active, level, elapsed, click);
    p = finish(p, result);
    if (!practice) db.save(game, p);
    sounds.stopEffect();
    stage = 'reveal';
    view.reveal(p, level);
    get('.scene').append(action);
    action.hidden = false;
    pressedAction = false;
    const next = run?.update();
    action.querySelector('span')!.textContent =
      p.rounds.length === game.rounds ? (next ?? 'See results') : run ? 'Next shot' : 'Next round';
    action.focus({ preventScroll: true });
    refreshControls();
    if (sound) {
      if (
        result.outcome === 'PERFECT' ||
        result.outcome === 'CAUGHT' ||
        result.outcome === 'GOLD' ||
        result.outcome === 'SWISH' ||
        result.outcome === 'BANK'
      )
        sounds.play(550, 720, 960);
      else if (
        ['SAVED', 'SHORT', 'OVER', 'CLEAN', 'SENT', 'IN'].includes(result.outcome) &&
        result.points > 0
      )
        sounds.play(370, 495);
      else sounds.play(300, 215);
    }
  }
  function draw() {
    if (started === null) return;
    const elapsed = performance.now() - started;
    if (elapsed < deadline() || config.resolved) {
      config.draw(
        challenge[p.rounds.length]!,
        Math.min(elapsed, deadline()),
        sound ? sounds : null,
      );
      const value = config.resolved?.();
      if (value !== undefined) return settle(value, Math.min(elapsed, deadline()));
    }
    if (elapsed >= deadline()) return settle(config.timeoutInput ?? null, deadline());
    frame = requestAnimationFrame(draw);
  }
  function begin(timestamp?: number) {
    if (
      view.board.dataset.intro ||
      !loaded ||
      document.hidden ||
      action.disabled ||
      stage !== 'ready'
    )
      return;
    if (!practice) {
      if (!p.rounds.length && p.day !== sessionDay()) {
        openDaily();
        return;
      }
      const saved = db.load(game, p.day);
      if (saved.active || saved.rounds.length !== p.rounds.length) {
        openDaily();
        if (!p.active)
          announce('Daily progress changed in another tab. Check your round before continuing.');
        return;
      }
      if (p.rounds.length === game.rounds) return;
    }
    announce();
    resumeMusic();
    p = start(game, p, Date.now() + deadline());
    if (!practice) db.save(game, p);
    stage = 'running';
    action.hidden = true;
    refreshControls();
    const bounds = view.board.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      view.board.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    started = timestamp ?? performance.now();
    draw();
  }
  // A touch ending a round can synthesize a click on the new button under
  // the finger. Require a fresh press for pointer clicks, but allow keyboard activation.
  let pressedAction = false;
  action.addEventListener(
    'pointerdown',
    () => {
      pressedAction = true;
    },
    { signal },
  );
  action.addEventListener(
    'click',
    (event) => {
      if (stage === 'reveal' && event.detail > 0 && !pressedAction) return;
      if (stage === 'ready') {
        resumeMusic();
        launch.run(() => {
          if (manual) view.fieldEl.focus({ preventScroll: true });
          else begin();
        });
      } else if (stage === 'reveal') {
        if (p.rounds.length === game.rounds) {
          if (run) {
            run.advance();
            return;
          }
          summarize();
          get('#results').scrollIntoView({ block: 'center', behavior: 'instant' });
          get('#summary').focus({ preventScroll: true });
        } else {
          ready(true);
          if (manual) view.fieldEl.focus({ preventScroll: true });
          else begin();
        }
      }
    },
    { signal },
  );
  listenForCatch(
    view.fieldEl,
    () => challenge[p.rounds.length]!,
    () => started,
    settle,
    signal,
    begin,
  );
  mode.addEventListener('click', () => (practice ? openDaily() : openPractice()), { signal });
  get('#again').addEventListener('click', openPractice, { signal });
  get('#today').addEventListener('click', openDaily, { signal });
  get('#share').addEventListener(
    'click',
    async () => {
      if (practice || stage !== 'results') return;
      const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
      const lines = p.rounds.map(config.shareLine);
      const text = shareText(game, p, db.stats(game, p.day).streak, lines, url);
      get('#share-note').textContent = await share(text, get<HTMLTextAreaElement>('#manual'));
    },
    { signal },
  );
  audio.addEventListener(
    'click',
    () => {
      sound = !sound;
      db.setSound(sound);
      updateSound();
      if (sound) {
        resumeMusic();
        sounds.play(580);
        if (started !== null) {
          config.draw(challenge[p.rounds.length]!, performance.now() - started, sounds);
        }
      } else sounds.close();
    },
    { signal },
  );

  // Once a daily session has started keep its date through the last reveal.
  window.addEventListener(
    'daily-reset',
    () => {
      if (run || practice || p.day === utcDay()) return;
      if (stage === 'ready' && !p.rounds.length) openDaily();
      else refreshControls();
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden && started !== null) settle(null, deadline());
    },
    { signal },
  );
  window.addEventListener(
    'storage',
    () => {
      if (waiting !== undefined) openDaily();
    },
    { signal },
  );
  window.addEventListener(
    'pagehide',
    (e) => {
      if (started !== null) settle(null, deadline());
      sounds.close();
      clearWait();
      if (!e.persisted) controller.abort();
    },
    { signal },
  );
  window.addEventListener(
    'pageshow',
    (e) => {
      if (e.persisted && !practice) openDaily();
    },
    { signal },
  );

  updateSound();
  (config.load?.() ?? Promise.resolve())
    .then(() => {
      loaded = true;
      openDaily();
    })
    .catch(() => announce('The game could not load. Refresh the page to try again.'));
}
