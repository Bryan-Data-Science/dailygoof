import { currentStage } from '../../platform/stage.ts';
import { launchScreen } from '../../platform/launch.ts';
import { utcDay, dayNumber } from '../../platform/daily.ts';
import { browserStore, fresh, start, finish, total } from '../../platform/storage.ts';
import { numberText } from '../../platform/games.ts';
import { share, shareText } from '../../platform/share.ts';
import { soundEffects } from '../../platform/sound.ts';
import { homerundle as derby } from './meta.ts';
import { battingInput } from './input.ts';
import { fieldView, get } from './renderer.ts';
import { score, labels, summary, validResult, type Result } from './scoring.ts';
import { center, dailySettings, defaults, pitches, windup, type Pitch } from './simulation.ts';

export function mount() {
  const lifecycle = new AbortController(),
    { signal } = lifecycle;
  const run = currentStage(derby.id);
  const game = run?.game ?? derby;
  const day = () => run?.day ?? utcDay();
  const db = run?.db ?? browserStore(),
    view = fieldView(),
    audio = soundEffects();
  const play = get<HTMLButtonElement>('#start'),
    mode = get<HTMLButtonElement>('#mode');
  const launch = launchScreen(game, play, mode, get('#sound'), signal);
  const settings = { ...defaults };
  let sound = db.settings().sound,
    practice = false,
    loaded = false,
    running = false;
  let p = fresh<Result>(game, day()),
    seed = p.challenge;
  let pitch: Pitch | undefined,
    release = 0,
    aim = center,
    raf = 0,
    timer = 0;
  const config = () => (practice ? settings : dailySettings(seed));
  const lineup = () =>
    pitches(run?.seed ?? seed, config()).slice(run?.offset ?? 0, (run?.offset ?? 0) + game.rounds);
  const resumeMusic = audio.bindMusic(
    signal,
    () => sound && loaded,
    () => audio.track('/games/homerundle/theme.mp3'),
  );
  function stop() {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    running = false;
    pitch = undefined;
    document.body.removeAttribute('data-session');
  }
  function persist() {
    if (!practice) db.save(game, p);
  }
  function sync() {
    const record = db.load(game, p.day);
    if (record.rounds.every(validResult)) p = { ...record, rounds: record.rounds };
    seed = p.challenge;
  }
  function scoreboard() {
    get('#count').textContent =
      Math.min(game.rounds, p.rounds.length + (pitch || !running ? 1 : 0)) + ' / ' + game.rounds;
    get('#hr').textContent = String(summary(p.rounds).homes);
    get('#score').textContent = numberText(total(p));
    document.querySelectorAll<HTMLElement>('#record li').forEach((el, i) => {
      const result = p.rounds[i];
      el.dataset.outcome = result?.outcome ?? '';
      el.classList.toggle('next', !result && i === p.rounds.length && !!pitch);
      el.ariaLabel = 'Pitch ' + (i + 1) + (result ? ' ' + labels[result.outcome] : '');
    });
  }
  function recap() {
    const { homes, longest } = summary(p.rounds);
    get('#summary').textContent = practice ? 'Practice complete' : 'Daily derby complete';
    get('#final-hr').textContent = homes + ' / ' + game.rounds;
    get('#final-score').textContent = numberText(total(p)) + ' pts';
    get('#best-hit').textContent = 'Longest hit · ' + longest + ' ft';
    const list = get('#recap'),
      throws = lineup();
    list.replaceChildren();
    p.rounds.forEach((r, i) => {
      const row = document.createElement('li');
      row.dataset.outcome = r.outcome;
      [
        throws[i]!.kind,
        labels[r.outcome],
        r.distance ? r.distance + ' ft' : '—',
        '+' + numberText(r.points),
      ].forEach((value, j) => {
        const cell = document.createElement(['span', 'b', 'span', 'strong'][j]!);
        cell.textContent = value;
        row.append(cell);
      });
      list.append(row);
    });
    get('#results .metrics').hidden = get('#share').hidden = practice;
    get('#again').hidden = !practice;
    get('#manual').hidden = true;
    get('#share-note').textContent = '';
    if (!practice) {
      const stats = db.stats(game, p.day);
      for (const key of ['streak', 'best', 'average', 'played'] as const)
        get('#' + key).textContent = numberText(stats[key]);
    }
  }
  function ready() {
    stop();
    if (!practice) {
      sync();
      if (p.active) {
        const wait = Math.min(4500, (p.activeUntil ?? 0) - Date.now());
        if (wait > 0) timer = window.setTimeout(ready, wait + 20);
        else {
          p = finish(p, score(p.active, lineup()[p.rounds.length]!, 0, null));
          persist();
        }
      }
    }
    const done = p.rounds.length === game.rounds;
    get('#edition').textContent = practice ? 'Practice' : '#' + dayNumber(p.day);
    get('#board').hidden = done;
    get('#results').hidden = !done;
    get('#policy').textContent = practice
      ? 'Practice scores aren’t saved.'
      : done
        ? 'Come back tomorrow for ten more pitches.'
        : 'Leaving mid-pitch counts as a miss.';
    get('#today').hidden = practice || p.day === utcDay();

    mode.hidden = false;
    mode.textContent = practice ? 'Back to daily' : 'Try practice';
    mode.disabled = !loaded;
    play.disabled = !loaded || !!p.active;
    get('#start span').textContent = p.active
      ? 'Pitch in progress'
      : p.rounds.length
        ? 'Resume'
        : 'Play ball';
    if (done) {
      if (run) {
        run.advance();
        return;
      }
      launch.close();
      recap();
    } else {
      scoreboard();
      view.reset(config(), true);
      launch.show(practice, p.rounds.length > 0);
    }
  }
  let practiceCount = 0;
  function reset(isPractice: boolean) {
    practice = isPractice;
    p = fresh<Result>(game, day());
    seed = practice ? p.challenge + ':practice:' + ++practiceCount : p.challenge;
    ready();
  }
  function deliver() {
    if (document.hidden) return ready();
    if (!practice) {
      const index = p.rounds.length;
      sync();
      if (p.active || index !== p.rounds.length) return ready();
    }
    if (p.rounds.length === game.rounds) {
      if (run) {
        stop();
        run.advance();
        return;
      }
      ready();
      get('#summary').focus();
      return;
    }
    running = true;
    mode.hidden = !practice;
    document.body.setAttribute('data-session', '');
    pitch = lineup()[p.rounds.length]!;
    p = start(game, p, Date.now() + windup + pitch.flight + pitch.settings.window);
    persist();
    view.reset(pitch.settings, false);
    scoreboard();
    release = performance.now() + windup;
    function tick() {
      if (!pitch) return;
      const t = performance.now() - release;
      if (t > pitch.flight + pitch.settings.window) return resolve(t, false);
      view.frame(pitch, t);
      raf = requestAnimationFrame(tick);
    }
    tick();
  }
  function resolve(t: number, swung: boolean, leave = false) {
    if (!pitch || !p.active) return;
    cancelAnimationFrame(raf);
    const current = pitch;
    pitch = undefined;
    const result = score(p.active, current, t, swung ? aim : null);
    // A foul ends the animation but keeps the same numbered pitch available.
    p =
      result.outcome === 'foul'
        ? { ...p, active: null, activeUntil: undefined }
        : finish(p, result);
    persist();
    run?.update();
    if (leave) return;
    scoreboard();
    if (result.outcome === 'foul')
      get('#count').textContent = p.rounds.length + 1 + ' / ' + game.rounds;
    if (sound)
      audio.play(
        ...{ home: [440, 660, 880, 1320], hit: [440, 660], foul: [260, 196], miss: [145] }[
          result.outcome
        ],
      );
    const feedback = view.feedback(current, t, result, aim);
    const now = performance.now(),
      gap = config().gap * 1000;
    function animate() {
      feedback(performance.now() - now);
      raf = requestAnimationFrame(animate);
    }
    animate();
    timer = window.setTimeout(() => {
      cancelAnimationFrame(raf);
      deliver();
    }, gap);
  }
  battingInput(
    get('#park'),
    (point) => {
      aim = point;
      view.aim(point);
    },
    (time) => {
      if (pitch && time >= release) resolve(time - release, true);
    },
    signal,
  );
  play.addEventListener(
    'click',
    () => {
      play.blur();
      get('#board').scrollIntoView({ block: 'nearest', behavior: 'instant' });
      resumeMusic();
      launch.run(deliver);
    },
    { signal },
  );
  mode.addEventListener('click', () => reset(!practice), { signal });
  get('#again').addEventListener('click', () => reset(true), { signal });
  get('#today').addEventListener('click', () => reset(false), { signal });
  const toggle = get('#sound');
  toggle.ariaPressed = String(sound);
  toggle.addEventListener(
    'click',
    () => {
      sound = !sound;
      db.setSound(sound);
      toggle.ariaPressed = String(sound);
      if (sound) {
        resumeMusic();
        audio.play(440, 660);
      } else audio.close();
    },
    { signal },
  );
  get('#share').addEventListener(
    'click',
    async () => {
      const { homes, longest } = summary(p.rounds);
      const text = shareText(
        game,
        p,
        db.stats(game, p.day).streak,
        [
          '⚾ ' + homes + '/10 home runs · ' + longest + ' ft longest hit',
          p.rounds
            .map((r) => ({ home: '🟨', hit: '🟩', miss: '⬛', foul: '🟥' })[r.outcome])
            .join(''),
        ],
        document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href,
      );
      get('#share-note').textContent = await share(text, get<HTMLTextAreaElement>('#manual'));
    },
    { signal },
  );
  function pause() {
    if (!running) return;
    if (pitch) resolve(0, false, true);
    ready();
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) pause();
    },
    { signal },
  );
  window.addEventListener(
    'pagehide',
    (event) => {
      pause();
      if (!event.persisted) {
        stop();
        lifecycle.abort();
        audio.close();
      }
    },
    { signal },
  );
  window.addEventListener(
    'daily-reset',
    () => {
      if (practice || run) return;
      if (!running && !p.rounds.length && !p.active) reset(false);
      else if (!running) get('#today').hidden = false;
    },
    { signal },
  );
  ready();
  Promise.all(
    Array.from(document.querySelectorAll<HTMLImageElement>('#park img'), (img) => img.decode()),
  )
    .then(() => {
      loaded = true;
      resumeMusic();
      ready();
    })
    .catch(() => {
      get('#notice').hidden = false;
      get('#notice').textContent = 'The ballpark couldn’t load. Refresh to try again.';
    });
}
