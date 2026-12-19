import { flyTune } from './music.ts';
import { utcDay, dayNumber } from '../../platform/daily.ts';
import { browserStore, finish, fresh, start } from '../../platform/storage.ts';
import { share, shareText } from '../../platform/share.ts';
import { flydle as game } from './meta.ts';
import { defaults, timing, phase, levels, type Point } from './simulation.ts';
import { distanceText, evaluate, validResult, symbols, type Result } from './scoring.ts';
import { renderer, get } from './renderer.ts';
import { listenForCatch } from './input.ts';
import { soundEffects } from '../../platform/sound.ts';

export function mount() {
  const controller = new AbortController();
  const { signal } = controller;
  const db = browserStore(),
    view = renderer(),
    sounds = soundEffects();
  const mode = get<HTMLButtonElement>('#mode'),
    notice = get('#notice'),
    audio = get('#audio'),
    action = get<HTMLButtonElement>('#action');
  const policy = get('#policy'),
    policyText = policy.textContent;
  let sound = db.settings().sound;
  let practice = false;
  let p = fresh<Result>(game, utcDay());
  let challenge = levels(p.challenge);
  let started: number | null = null;
  let frame = 0;
  let loaded = false;
  let lastPhase = '';
  let practiceCount = 0;
  const tuning = get<HTMLFormElement>('#tuning');
  const settings = { ...defaults };
  let practiceSeed = '';
  function tune() {
    if (!practice || stage !== 'ready') return;
    for (const key of Object.keys(settings) as (keyof typeof settings)[]) {
      const input = tuning.elements.namedItem(key) as HTMLInputElement;
      settings[key] = input.valueAsNumber;
      get('#value-' + key).textContent = input.value;
    }
    challenge = levels(practiceSeed, settings);
    get('#actual-speed').textContent = settings.speed + 50 * p.rounds.length + ' px/s this round';
    view.ready(p, challenge[p.rounds.length]!, true);
  }
  tuning.addEventListener('input', tune, { signal });
  get('#restore').addEventListener(
    'click',
    () => {
      tuning.reset();
      tune();
    },
    { signal },
  );
  let waiting: number | undefined;
  function clearWait() {
    window.clearTimeout(waiting);
    waiting = undefined;
  }
  let stage: 'ready' | 'running' | 'reveal' | 'results' = 'ready';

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
    tuning.hidden = !practice || stage !== 'ready';
    mode.hidden = stage === 'running' || stage === 'reveal';
    policy.textContent = practice ? 'Unlimited practice · No daily scores or streaks' : policyText;
    policy.hidden = stage === 'results' && !practice;
    get('#today').hidden = practice || p.day === utcDay() || stage !== 'results';
    document.body.toggleAttribute(
      'data-session',
      stage === 'running' || stage === 'reveal' || (stage === 'ready' && p.rounds.length > 0),
    );
  }
  function ready() {
    stage = 'ready';
    if (practice) tune();
    else view.ready(p, challenge[p.rounds.length]!, false);
    action.disabled = !loaded;
    refreshControls();
  }
  function summarize() {
    stage = 'results';
    view.results(p, practice, db.stats(game, p.day));
    refreshControls();
  }
  function openDaily() {
    clearWait();
    practice = false;
    announce();
    const record = db.load(game, utcDay());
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
      if (remaining > 0 && remaining <= timing.end + 1000) {
        ready();
        action.disabled = true;
        announce(
          'A daily round is in progress. Finish it in the original tab or wait for its timer.',
        );
        waiting = window.setTimeout(openDaily, remaining + 50);
        return;
      }
      const r = evaluate(p.active, challenge[p.rounds.length]!, timing.end, null);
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
    p = fresh<Result>(game, utcDay());
    practiceSeed = p.challenge + ':practice:' + Date.now() + ':' + ++practiceCount;
    ready();
  }
  function settle(click: Point | null, elapsed: number) {
    if (started === null || !p.active) return;
    started = null;
    cancelAnimationFrame(frame);
    const level = challenge[p.rounds.length]!;
    const result = evaluate(p.active, level, elapsed, click);
    p = finish(p, result);
    if (!practice) db.save(game, p);
    sounds.stopMusic();
    stage = 'reveal';
    view.reveal(p, level);
    refreshControls();
    if (sound) {
      if (result.outcome === 'PERFECT' || result.outcome === 'CAUGHT') sounds.play(550, 720, 960);
      else sounds.play(300, 215);
    }
  }
  function draw() {
    if (started === null) return;
    const elapsed = performance.now() - started;
    const state = phase(elapsed, challenge[p.rounds.length]!.clock);
    if (state === 'timeout') {
      settle(null, timing.end);
      return;
    }
    if (sound && state !== lastPhase) {
      sounds.buzzing(state === 'track');
      if (state === 'dark') sounds.play(320);
      if (state === 'catch') sounds.play(770, 920);
    }
    lastPhase = state;
    view.showPhase(state, elapsed, challenge[p.rounds.length]!);
    frame = requestAnimationFrame(draw);
  }
  function begin() {
    if (!loaded || document.hidden) return;
    if (!practice) {
      if (!p.rounds.length && p.day !== utcDay()) {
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
    if (sound) {
      sounds.unlock();
      sounds.music((ctx) => flyTune(ctx, p.rounds.length));
    }
    p = start(game, p, Date.now() + timing.end);
    if (!practice) db.save(game, p);
    stage = 'running';
    lastPhase = '';
    refreshControls();
    const bounds = view.board.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) {
      view.board.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    started = performance.now();
    draw();
  }
  action.addEventListener(
    'click',
    () => {
      if (stage === 'ready') begin();
      else if (stage === 'reveal') {
        if (p.rounds.length === game.rounds) {
          summarize();
          get('#results').scrollIntoView({ block: 'center', behavior: 'instant' });
          get('#summary').focus({ preventScroll: true });
        } else {
          ready();
          action.focus({ preventScroll: true });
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
  );
  mode.addEventListener('click', () => (practice ? openDaily() : openPractice()), { signal });
  get('#again').addEventListener('click', openPractice, { signal });
  get('#today').addEventListener('click', openDaily, { signal });
  get('#share').addEventListener(
    'click',
    async () => {
      if (practice || stage !== 'results') return;
      const url = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href;
      const lines = p.rounds.map(
        (r) => symbols[r.outcome] + ' ' + r.outcome + ' — ' + distanceText(r),
      );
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
        sounds.unlock();
        sounds.play(580);
        if (started !== null) {
          sounds.music((ctx) => flyTune(ctx, p.rounds.length));
          sounds.buzzing(lastPhase === 'track');
        }
      } else sounds.close();
    },
    { signal },
  );

  // Once a daily session has started keep its date through the last reveal.
  window.addEventListener(
    'daily-reset',
    () => {
      if (practice || p.day === utcDay()) return;
      if (stage === 'ready' && !p.rounds.length) openDaily();
      else refreshControls();
    },
    { signal },
  );
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) settle(null, timing.end);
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
      settle(null, timing.end);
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
  const kitchen = get<HTMLImageElement>('#kitchen');
  kitchen
    .decode()
    .then(() => {
      loaded = true;
      openDaily();
    })
    .catch(() => announce('The kitchen could not load. Refresh the page to try again.'));
}
