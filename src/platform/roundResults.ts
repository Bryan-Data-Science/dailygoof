import { numberText, type Game } from './games.ts';
import { total, type Round, type Progress, type Stats } from './storage.ts';
export const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const text = (selector: string, value: string) => {
  const el = get(selector);
  if (el.textContent !== value) el.textContent = value;
};
export function roundResults<Result extends Round>(
  game: Game,
  distanceText: (r: Result) => string,
  p: Progress<Result>,
  practice: boolean,
  stats: Stats,
) {
  const summary = get('#results');
  get('#board').hidden = true;
  summary.hidden = false;
  text('#summary', practice ? 'Practice results' : 'Daily results');
  text('#score', numberText(total(p)));
  summary.querySelectorAll('li').forEach((el, i) => {
    const r = p.rounds[i]!;
    const label = el.querySelector<HTMLElement>('.outcome')!;
    label.dataset.type = label.textContent = r.outcome;
    el.querySelector('.measurement')!.textContent = distanceText(r);
    el.querySelector('strong')!.textContent = numberText(r.points);
  });
  get('#results .metrics').hidden = get('#share').hidden = practice;
  get('#again').hidden = !practice;
  get('#manual').hidden = true;
  text('#share-note', '');
  for (const key of ['best', 'played', 'average', 'streak'] as const)
    text('#' + key, numberText(stats[key]));
  if (total(p) === game.rounds * game.maxPoints)
    text('#summary', practice ? 'Perfect practice!' : 'Perfect day!');
}
