import { get } from '../../platform/roundResults.ts';
import { numberText } from '../../platform/games.ts';
import { total, type Progress } from '../../platform/storage.ts';
import type { soundEffects } from '../../platform/sound.ts';
import { height, bunY, squeeze, exit, type Level } from './simulation.ts';
import { timingText, type Result } from './scoring.ts';
import { hotdogBoy } from './meta.ts';

export function renderer() {
  const board = get('#board'),
    fieldEl = get('#field'),
    dog = get('#sausage'),
    front = get('#front'),
    back = get('#grip'),
    call = get('#call'),
    action = get<HTMLButtonElement>('#action'),
    phase = get('#phase'),
    hint = get('#explain');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  function pose(y: number, pressure: number) {
    const scale = 1 - pressure * 0.115;
    const pinch =
      'translate(400 350) scale(' + scale + ' ' + (1 + pressure * 0.045) + ') translate(-400 -350)';
    back.setAttribute('transform', pinch);
    front.setAttribute('transform', 'translate(0 ' + -pressure * 8 + ') ' + pinch);
    dog.setAttribute('transform', 'translate(0 ' + (y - bunY) + ')');
  }
  function ready(p: Progress) {
    dog.getAnimations().forEach((a) => a.cancel());
    board.hidden = false;
    get('#results').hidden = true;
    board.dataset.phase = 'ready';
    get('#round').textContent = 'Round ' + (1 + p.rounds.length) + ' / ' + hotdogBoy.rounds;
    get('#total').textContent = numberText(total(p));
    phase.textContent = 'Get ready';
    call.hidden = true;
    hint.textContent = 'Tap when the falling hot dog is inside the bun.';
    pose(bunY, 0);
    get('.scene').append(action);
    get('#action span').textContent = 'Start round';
    action.hidden = action.disabled = false;
  }
  function draw(l: Level, t: number, sounds: ReturnType<typeof soundEffects> | null) {
    const state =
      t < squeeze ? 'Squeeze!' : t < exit ? 'Liftoff!' : t < l.entry ? 'Wait…' : 'Catch!';
    if (phase.textContent !== state) {
      board.dataset.phase = 'playing';
      phase.textContent = state;
      hint.textContent = 'Click, tap or press Space once to catch.';
      if (state === 'Liftoff!') sounds?.play(430, 660, 990);
    }
    const pressure = Math.max(0, Math.min(1, t / squeeze, (squeeze + 190 - t) / 190));
    pose(height(l, t), Math.sin((pressure * Math.PI) / 2));
  }
  function reveal(p: Progress<Result>, l: Level) {
    const r = p.rounds.at(-1)!;
    board.dataset.phase = 'reveal';
    const dropped = r.outcome === 'DROPPED';
    const y = height(l, r.elapsed);
    pose(y, 0);
    if (!reduced.matches && y > -54 && y < 520) {
      dog.animate(
        [
          { transform: 'translateY(' + (y - bunY) + 'px)' },
          { transform: 'translateY(' + (dropped ? 225 : 0) + 'px)' },
        ],
        {
          duration: dropped ? 360 : 240,
          easing: dropped ? 'ease-in' : 'ease-out',
          fill: 'forwards',
        },
      );
    }
    phase.textContent = '+' + numberText(r.points) + ' pts';
    get('#total').textContent = numberText(total(p));
    call.dataset.type = r.outcome;
    call.textContent = dropped ? 'YOU DROPPED YOUR GLIZZY!' : r.outcome;
    call.hidden = false;
    hint.textContent = timingText(r);
    get('.controls').append(action);
    get('#action span').textContent =
      p.rounds.length === hotdogBoy.rounds ? 'See results' : 'Next round';
    action.hidden = false;
  }
  return {
    board,
    fieldEl,
    ready,
    draw,
    reveal,
  };
}
