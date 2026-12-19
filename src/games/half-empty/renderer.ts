import { get } from '../../platform/roundResults.ts';
import { total, type Progress } from '../../platform/storage.ts';
import { numberText } from '../../platform/games.ts';
import type { soundEffects } from '../../platform/sound.ts';
import {
  type Level,
  type Cup,
  fillHeight,
  poured,
  cupHeight,
  lift,
  firstDrop,
  flight,
} from './simulation.ts';
import { fillText, type Result } from './scoring.ts';
import { pourSound } from './sound.ts';

function attr(id: string, values: Record<string, number | string>) {
  const el = get('#' + id);
  for (const [key, value] of Object.entries(values)) el.setAttribute(key, String(value));
}
const x = 560,
  floor = 472;
function outline(cup: Cup) {
  const { radius, shape } = cup;
  function side(sign: number, inset = 0) {
    return radius.map((r, i) => (x + sign * (r - inset)).toFixed(2) + ' ' + (floor - i));
  }
  const d = 'M' + side(-1).join('L') + 'L' + side(1).reverse().join('L') + 'Z';
  for (const id of ['cup', 'cup-mask', 'cup-edge']) attr(id, { d });
  const shine = side(-1, 16);
  attr('cup-glint', {
    d: 'M' + shine.slice(57, 92).join('L') + 'M' + shine.slice(112, 234).join('L'),
  });
  attr('cup-shade', { d: 'M' + side(1, 12).slice(16, -17).join('L') });
  attr('rim', { rx: radius[cupHeight]! + 3 });
  attr('foot', { x: x - radius[0]!, width: radius[0]! * 2 });
  attr('coaster', { rx: radius[0]! + 22 });
  const rings =
    shape === 'Fountain'
      ? [0.34, 0.37]
      : shape === 'Double ridge'
        ? [0.28, 0.31, 0.68, 0.71]
        : shape === 'Party cup'
          ? [0.78, 0.83, 0.88]
          : [];
  attr('ridges', {
    d: rings
      .map((f) => {
        const i = Math.round(f * cupHeight),
          r = radius[i]!;
        return `M${x - r} ${floor - i}q${r} 11 ${2 * r} 0`;
      })
      .join(' '),
  });
  attr('target', {
    visibility: 'hidden',
    transform: `translate(0 ${floor - fillHeight(cup, cup.capacity / 2)})`,
  });
}
function fill(cup: Cup, amount: number) {
  const height = fillHeight(cup, amount);
  const y = floor - height;
  attr('cup-juice', { y, height });
  attr('cup-top', {
    cy: y,
    rx: cup.radius[Math.round(height)]!,
    visibility: height > 0 ? 'visible' : 'hidden',
  });
  return y;
}
function ease(t: number) {
  return t * t * (3 - 2 * t);
}

// Move the lip to the cup while keeping the free surface horizontal in world space.
// The pitcher is decorative. Its pose never feeds back into the cup or score.
function pose(progress: number, amount: number) {
  const gap = 38 + amount / 115000;
  const angle = progress * Math.atan(gap / 102);
  const degrees = (angle * 180) / Math.PI;
  const lipX = 334 + 146 * progress;
  const lipY = 97 - 32 * progress + 121 * Math.sin(angle) - 28 * Math.sin(progress * Math.PI);
  attr('pitcher', { transform: `translate(${lipX} ${lipY}) rotate(${degrees})` });
  const offset = gap * Math.cos(angle) - 102 * Math.sin(angle);
  attr('jug-liquid', { transform: `rotate(${-degrees}) translate(0 ${offset})` });
  attr('shadow', { opacity: 0.5 - 0.42 * progress });
  return { lipX, lipY };
}

export function renderer() {
  const board = get('#board'),
    fieldEl = get<HTMLButtonElement>('#field'),
    action = get<HTMLButtonElement>('#action'),
    phase = get('#phase'),
    hint = get('#explain'),
    sign = get('#sign');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let returning = 0;
  function ready(p: Progress<Result>, l: Level) {
    cancelAnimationFrame(returning);
    board.hidden = false;
    get('#results').hidden = true;
    board.dataset.phase = 'ready';
    fieldEl.disabled = false;
    action.hidden = true;
    get('#round').textContent = 'Round ' + (1 + p.rounds.length) + ' / 3';
    get('#total').textContent = numberText(total(p));
    phase.textContent = l.cup.shape;
    hint.textContent = 'Hold anywhere or hold Space. Release when the cup is half full.';
    delete sign.dataset.type;
    sign.textContent = 'Hold to pour';
    outline(l.cup);
    fill(l.cup, 0);
    pose(0, 0);
  }
  let tilt = 0;
  function draw(l: Level, t: number, sounds: ReturnType<typeof soundEffects> | null) {
    if (board.dataset.phase !== 'playing') {
      board.dataset.phase = 'playing';
      phase.textContent = 'Pouring…';
      hint.textContent = 'Let go when the cup is 50% full.';
      sign.textContent = 'Pouring…';
    }
    const amount = poured(l, t);
    tilt = reduced.matches ? 1 : ease(Math.min(1, Math.max(0, t / lift)));
    const { lipX, lipY } = pose(tilt, amount);
    const y = fill(l.cup, amount);
    if (t < lift) return;
    sounds?.playEffect(pourSound);
    const u = Math.min(1, (t - lift) / flight);
    const dx = x - lipX;
    const dy = y - lipY;
    const d = `M${lipX} ${lipY}q${dx * u} 0 ${dx * u * (2 - u)} ${dy * u * u}`;
    attr('stream', { visibility: 'visible' });
    attr('jet', { d });
    attr('flowing', { d });
    attr('foam', { d, 'stroke-dashoffset': reduced.matches ? 0 : -t * 0.3 });
    const scale = reduced.matches ? 1 : 0.91 + 0.18 * Math.cos(t / 40);
    attr('splash', {
      visibility: t >= firstDrop ? 'visible' : 'hidden',
      transform: `translate(${x} ${y}) scale(${scale})`,
    });
  }
  function reveal(p: Progress<Result>, l: Level) {
    const r = p.rounds.at(-1)!;
    board.dataset.phase = 'reveal';
    fieldEl.disabled = true;
    attr('stream', { visibility: 'hidden' });
    attr('splash', { visibility: 'hidden' });
    fill(l.cup, r.amount);
    attr('target', { visibility: 'visible' });
    const start = performance.now();
    function lower() {
      const u = reduced.matches ? 1 : Math.min(1, (performance.now() - start) / 320);
      pose(tilt * (1 - ease(u)), r.amount);
      if (u < 1) returning = requestAnimationFrame(lower);
    }
    lower();
    sign.dataset.type = r.outcome;
    sign.textContent = r.outcome;
    phase.textContent = '+' + numberText(r.points) + ' pts';
    get('#total').textContent = numberText(total(p));
    get('#poured').textContent = r.outcome === 'MISS' ? '' : fillText(r) + ' full';
    hint.textContent =
      r.outcome === 'MISS'
        ? 'Pour interrupted.'
        : r.outcome === 'SPILL'
          ? 'The cup overflowed!'
          : fillText(r) +
            ' full · ' +
            (r.distance === 0
              ? 'Exactly half!'
              : r.distance +
                ' percentage ' +
                (r.distance === 1 ? 'point' : 'points') +
                (r.amount < r.capacity / 2 ? ' under' : ' over'));
    get('#action span').textContent = p.rounds.length === 3 ? 'See results' : 'Next round';
    action.hidden = false;
  }
  return { board, fieldEl, ready, draw, reveal };
}
