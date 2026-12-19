import { get } from '../../platform/roundResults.ts';
import { numberText } from '../../platform/games.ts';
import { total, type Progress } from '../../platform/storage.ts';
import type { soundEffects } from '../../platform/sound.ts';
import { height, bunY, skyY, groundY, squeeze, exit, launch, type Level } from './simulation.ts';
import { timingText, type Result } from './scoring.ts';
import { hotdogBoy } from './meta.ts';

export function renderer() {
  const board = get('#board'),
    fieldEl = get('#field'),
    dog = get('#sausage'),
    catcher = get('#catcher'),
    bread = get('#bread'),
    fingers = get('#fingers'),
    thumb = get('#thumb'),
    call = get('#call'),
    action = get<HTMLButtonElement>('#action'),
    phase = get('#phase'),
    hint = get('#explain');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  function pose(y: number, pressure: number, lower = 0, angle = 0) {
    catcher.setAttribute('transform', `translate(0 ${lower})`);
    bread.setAttribute(
      'transform',
      `translate(400 350) scale(${1 - pressure * 0.095} 1) translate(-400 -350)`,
    );
    fingers.setAttribute('transform', `translate(${8 * pressure} 0)`);
    thumb.setAttribute('transform', `translate(${-7 * pressure} 0)`);
    dog.setAttribute('transform', `translate(0 ${y - bunY}) rotate(${angle} 400 350)`);
  }
  function position(l: Level, t: number) {
    // Older saves have shorter travel. Only extend it beyond the catch zone.
    const y = height(l, t);
    if (l.top === skyY) return y;
    if (y < 180) return y + (skyY - l.top) * ((180 - y) / (180 - l.top)) ** 2;
    if (y > 460) return y + (groundY - 542) * ((y - 460) / 82) ** 2;
    return y;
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
    pose(bunY, 0, 94);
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
    const lower = reduced.matches ? 0 : 94 * (1 - Math.min(1, t / squeeze)) ** 2;
    const turn = (t - squeeze) / launch;
    const angle =
      !reduced.matches && turn > 0.45 && turn < 1
        ? -24 * Math.sin((Math.PI * (turn - 0.45)) / 0.55)
        : 0;
    pose(position(l, t), Math.sin((pressure * Math.PI) / 2), lower, angle);
  }
  function reveal(p: Progress<Result>, l: Level) {
    const r = p.rounds.at(-1)!;
    board.dataset.phase = 'reveal';
    const dropped = r.outcome === 'DROPPED';
    const y = position(l, r.elapsed);
    pose(dropped ? groundY : bunY, 0);
    if (!reduced.matches && y > skyY && y < groundY) {
      dog.animate(
        [
          { transform: 'translateY(' + (y - bunY) + 'px)' },
          { transform: 'translateY(' + (dropped ? groundY - bunY : 0) + 'px)' },
        ],
        {
          duration: dropped ? 360 : 240,
          easing: dropped ? 'ease-in' : 'ease-out',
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
