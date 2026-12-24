import { dayNumber, utcDay } from './daily.ts';
import { numberText } from './games.ts';
import { modes, schedule, standings } from './modes.ts';
import { get } from './roundResults.ts';
import { share } from './share.ts';
import { browserStore } from './storage.ts';
import type { GameFrame } from './stage.ts';

export function mountRun() {
  const mode = modes.find((m) => m.id === get('#run').dataset.mode)!;
  const day = utcDay(),
    db = browserStore(),
    stages = schedule(mode.id, day);
  const gauntlet = mode.id === 'gauntlet';
  const arena = get('#arena');
  const rows = stages.map(({ title, tier }, i) => {
    const row = document.createElement('li');
    const img = new Image();
    img.src = title.thumbnail;
    img.alt = '';
    row.append(img, i + 1 + '. ' + title.name, document.createElement('b'));
    row.lastElementChild!.textContent = 'Level ' + tier;
    return row;
  });
  get('#lineup').replaceChildren(...rows);
  const tally = () => standings(mode.id, stages, db);
  function update() {
    const r = tally();
    rows.forEach((row, i) => {
      if (!r.done && i === r.scores.length) row.setAttribute('aria-current', 'step');
      else row.removeAttribute('aria-current');
      const score = r.scores[i];
      if (score !== undefined) row.lastElementChild!.textContent = numberText(score) + ' pts';
    });
    get('#position').textContent = gauntlet
      ? r.cleared + ' cleared'
      : r.scores.length + ' / ' + stages.length;
    get('#points').textContent = numberText(r.points) + ' pts';
    return r.done ? 'See results' : 'Next game';
  }
  let resize: ResizeObserver | undefined;
  function advance() {
    resize?.disconnect();
    const result = tally();
    update();
    if (result.done) {
      arena.replaceChildren();
      get('#current').textContent = 'Daily #' + dayNumber(day);
      get('#end').hidden = false;
      get('#headline').textContent = gauntlet
        ? result.cleared + ' / 30 cleared'
        : numberText(result.points) + ' points';
      get('#final').textContent = gauntlet
        ? numberText(result.points) +
          ' points · ' +
          (result.failed
            ? 'Stopped at ' + stages[result.cleared]!.title.name
            : 'All levels cleared!')
        : 'All ten games complete!';
      get('#mission').textContent = 'Come back tomorrow for a new lineup.';
      get('#headline').focus();
      return;
    }
    const index = result.scores.length;
    const stage = stages[index]!;
    const { game, title, tier } = stage;
    get('#current').textContent = title.name + ' · L' + tier;
    const frame: GameFrame = document.createElement('iframe');
    frame.dailyStage = {
      ...stage,
      db,
      update,
      advance: () => {
        if (frame.isConnected) advance();
      },
    };
    frame.title = title.name + ' level ' + tier;
    const target = gauntlet ? ' · 750 to advance' : '';
    get('#mission').textContent =
      (game.rounds > 1
        ? game.rounds + ' ' + game.roundLabel + ' · Combined score'
        : title.id === 'hypnotize'
          ? '10 crossings · 100 points each'
          : (title.briefing ?? title.description)) + target;
    frame.addEventListener('load', () => {
      const article = frame.contentDocument?.querySelector('article');
      if (!article || !frame.isConnected) return;
      resize = new ResizeObserver(() => {
        const height = Math.ceil(article.getBoundingClientRect().height) + 6;
        if (height > 50) frame.style.height = height + 'px';
      });
      resize.observe(article);
      frame.contentWindow?.focus();
    });
    frame.src = title.route;
    arena.replaceChildren(frame);
    if (index) get('#run').scrollIntoView({ block: 'start' });
  }
  get('#send').onclick = async () => {
    const r = tally();
    const text = [
      mode.name + ' #' + dayNumber(day),
      gauntlet ? r.cleared + ' / 30 cleared' : '10 / 10 games',
      numberText(r.points) + ' points',
      location.origin + location.pathname,
    ].join('\n');
    get('#note').textContent = await share(text, get<HTMLTextAreaElement>('#copy'));
  };
  window.addEventListener('daily-reset', () => {
    if (day !== utcDay() && !tally().started) location.reload();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) advance();
  });
  advance();
}
