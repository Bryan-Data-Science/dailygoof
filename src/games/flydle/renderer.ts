import { flydle } from './meta.ts';
import { numberText } from '../../platform/games.ts';
import { total, type Progress, type Stats } from '../../platform/storage.ts';
import { field, motion, maxTotal, type Level, type Point } from './simulation.ts';
import { distanceText, type Result } from './scoring.ts';

export const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const text = (selector: string, value: string) => {
  const el = get(selector);
  if (el.textContent !== value) el.textContent = value;
};
function place(el: HTMLElement, p: Point) {
  el.style.left = (p.x * 100) / field.width + '%';
  el.style.top = (p.y * 100) / field.height + '%';
}
function color(el: HTMLElement, r: Result) {
  el.dataset.type = r.outcome;
  el.textContent = r.outcome;
}
export function renderer() {
  const board = get('#board'),
    fieldEl = get('#field'),
    target = get('#target'),
    sprite = get('.fly'),
    mark = get('#mark'),
    action = get<HTMLButtonElement>('#action'),
    summary = get('#results'),
    progress = get('.progress div');
  const explain = get('#explain'),
    feedback = get('#feedback');

  function button(label: string) {
    action.hidden = false;
    action.disabled = false;
    text('#action span', label);
  }
  function ready(p: Progress, level: Level, practice: boolean) {
    board.hidden = false;
    summary.hidden = true;
    delete board.dataset.outcome;
    board.dataset.phase = 'ready';
    text('#round', 'Round ' + (p.rounds.length + 1) + ' / ' + flydle.rounds);
    text('#phase', 'Get ready');
    text('#total', numberText(total(p)));
    mark.hidden = feedback.hidden = true;
    explain.hidden = false;
    const { track, catch: open } = level.clock;
    explain.textContent =
      'Watch ' + track / 1000 + 's · Wait ' + (open - track) / 1000 + 's · Tap in the dark (5s)';
    fieldEl.style.setProperty('--size', level.size / 8 + '%');
    get('#cuts').replaceChildren(
      ...level.cuts.map((c) => {
        const wall = document.createElement('div');
        wall.className = 'cut';
        wall.style.cssText =
          (c.top ? 'top' : 'bottom') +
          ':0;' +
          (c.left ? 'left' : 'right') +
          ':0;width:' +
          c.width / 8 +
          '%;height:' +
          c.height / 4.8 +
          '%';
        if (c.diagonal) {
          wall.style.clipPath = 'polygon(0 0,100% 0,0 100%)';
          wall.style.scale = (c.left ? 1 : -1) + ' ' + (c.top ? 1 : -1);
          wall.style.backgroundImage =
            'linear-gradient(to bottom right,transparent 49%,#fff1c1 49%),' +
            'repeating-linear-gradient(135deg,#514554 0 8px,#5c505f 8px 16px)';
        }
        return wall;
      }),
    );
    target.removeAttribute('style');
    sprite.style.scale = '';
    if (practice) place(target, level.origin);
    else {
      const large = level.cuts.find((c) => !c.diagonal && c.width === 400 && c.height === 240);
      if (large) target.style.left = large.left ? '63%' : '37%';
    }
    fieldEl.classList.toggle('shaped', practice || level.cuts.length > 0);
    button('Start round');
  }
  function showPhase(state: 'track' | 'dark' | 'catch', elapsed: number, level: Level) {
    if (board.dataset.phase !== state) {
      board.dataset.phase = state;
      target.removeAttribute('style');
      action.hidden = true;
      explain.textContent = {
        track: 'Watch the fly. Remember its path!',
        dark: 'Keep tracking in your head…',
        catch: 'Tap once inside the dark kitchen!',
      }[state];
    }
    const timing = level.clock;
    const [name, end, length] = {
      track: ['Watch', timing.track, timing.track],
      dark: ['Wait', timing.catch, timing.catch - timing.track],
      catch: ['Catch now', timing.end, timing.end - timing.catch],
    }[state] as [string, number, number];
    text('#phase', name + ' · ' + Math.ceil((end - elapsed) / 1000) + 's');
    if (state === 'track') {
      const { x, y, left } = motion(level, elapsed);
      sprite.style.scale = left ? '-1 1' : '1 1';
      // Transform in sprite-relative units so resizing never requires a layout read.
      target.style.transform = `translate3d(${((x - field.width / 2) * 100) / level.size}%,${((y - field.height / 2) * 100) / ((level.size * 5) / 6)}%,0)`;
    }
    progress.style.transform = 'scaleX(' + (end - elapsed) / length + ')';
  }
  function reveal(p: Progress<Result>, level: Level) {
    const result = p.rounds.at(-1)!;
    const fly = motion(level, result.elapsed);
    sprite.style.scale = fly.left ? '-1 1' : '1 1';
    target.style.transform = '';
    place(target, fly);
    board.dataset.phase = 'reveal';
    board.dataset.outcome = result.outcome;
    get('.inner').style.width = (level.catchRadius * 200) / level.size + '%';
    get('.outer').style.width = (level.closeRadius * 200) / level.size + '%';
    // Approach from the longer side of the field so the sticks stay in view.
    get('#target .sticks').style.transform =
      'rotate(' + (fly.x > field.width / 2 ? 180 : 0) + 'deg)';
    if (result.click) {
      mark.hidden = false;
      place(mark, result.click);
      const swipe = get('#swipe');
      place(swipe, result.click);
      swipe.style.transform = 'rotate(' + (result.click.x > field.width / 2 ? 180 : 0) + 'deg)';
    }
    text('#total', numberText(total(p)));
    text('#phase', result.click ? 'Reveal' : 'Time’s up');
    feedback.hidden = false;
    explain.hidden = true;
    color(get('#feedback .outcome'), result);
    text('#distance', distanceText(result));
    text('#points', '+' + numberText(result.points) + ' pts');
    button(p.rounds.length === flydle.rounds ? 'See results' : 'Next round');
  }
  function results(p: Progress<Result>, practice: boolean, stats: Stats) {
    board.hidden = true;
    summary.hidden = false;
    text('#summary', practice ? 'Practice results' : 'Daily results');
    text('#score', numberText(total(p)));
    summary.querySelectorAll('li').forEach((el, i) => {
      const r = p.rounds[i]!;
      color(el.querySelector('.outcome')!, r);
      el.querySelector('.measurement')!.textContent = distanceText(r);
      el.querySelector('strong')!.textContent = numberText(r.points);
    });
    get('#results .metrics').hidden = get('#share').hidden = practice;
    get('#again').hidden = !practice;
    get('#manual').hidden = true;
    text('#share-note', '');
    for (const key of ['best', 'played', 'average', 'streak'] as const)
      text('#' + key, numberText(stats[key]));
    if (total(p) === maxTotal) text('#summary', practice ? 'Perfect practice!' : 'Perfect day!');
  }
  return { board, fieldEl, ready, showPhase, reveal, results };
}
