import { get } from './roundResults.ts';
import { total, type Progress, type Round } from './storage.ts';
import { numberText, type Game } from './games.ts';
export function arcadeView(game: Game, unit: string, start?: string) {
  const board = get('#board'),
    fieldEl = get('#field'),
    phase = get('#phase'),
    hint = get('#explain'),
    action = get<HTMLButtonElement>('#action');
  function ready(p: Progress) {
    board.hidden = false;
    get('#results').hidden = true;
    board.dataset.phase = 'ready';
    get('#round').textContent = unit + ' ' + (p.rounds.length + 1) + ' / ' + game.rounds;
    get('#total').textContent = numberText(total(p));
    get('.scene').append(action);
    action.hidden = !start;
    get('#action span').textContent = start ?? '';
  }
  function reveal(p: Progress<Round>, message: string) {
    board.dataset.phase = 'reveal';
    const r = p.rounds.at(-1)!;
    phase.textContent = (r.points < 0 ? '' : '+') + numberText(r.points) + ' pts';
    get('#total').textContent = numberText(total(p));
    hint.textContent = message;
    get('.controls').append(action);
    get('#action span').textContent =
      p.rounds.length === game.rounds ? 'See results' : 'Next ' + unit.toLowerCase();
    action.hidden = false;
  }
  return { board, fieldEl, phase, hint, ready, reveal };
}
export function timestamp(e: Event) {
  return e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
}
export function localPoint(scene: SVGSVGElement, e: PointerEvent) {
  return new DOMPoint(e.clientX, e.clientY).matrixTransform(scene.getScreenCTM()!.inverse());
}
