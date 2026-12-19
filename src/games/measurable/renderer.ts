import { get } from '../../platform/roundResults.ts';
import { total, type Progress } from '../../platform/storage.ts';
import { numberText } from '../../platform/games.ts';
import type { soundEffects } from '../../platform/sound.ts';
import { type Level, glass, fillHeight, poured, pitcherHeight } from './simulation.ts';
import { shares, type Result } from './scoring.ts';
import { pourSound } from './sound.ts';

function attr(id: string, values: Record<string, string | number>) {
  const node = get('#' + id);
  for (const [name, value] of Object.entries(values)) node.setAttribute(name, String(value));
}
function paths(ids: string[], d: string) {
  for (const id of ids) attr(id, { d });
}
const bottom = 252,
  floor = 488;
const center = (l: Level) => 430 - l.jug.width / 2;
function outline(l: Level) {
  const { radius, width } = l.jug;
  const x = center(l);
  function side(sign: number, inset = 0) {
    return radius.map((r, i) => (x + sign * (r - inset)).toFixed(2) + ' ' + (bottom - i));
  }
  const path = 'M' + side(-1).join('L') + 'L' + side(1).reverse().join('L') + 'Z';
  paths(['jug', 'jug-edge', 'jug-mask'], path);
  paths(
    ['jug-glint'],
    'M' + side(-1, 17).slice(35, 99).join('L') + 'M' + side(-1, 17).slice(115, 182).join('L'),
  );
  paths(['jug-shade'], 'M' + side(1, 13).slice(8, 191).join('L'));
  const left = x - width / 2;
  paths(
    ['handle', 'handle-glint'],
    `M${x - radius[165]! + 6} 87 C${left - 82} 52 ${left - 82} 221 ${x - radius[36]! + 6} 216`,
  );
  const lip = radius[pitcherHeight]!;
  paths(
    ['lip'],
    `M${x - lip} 58q-13-6-3-14Q${x} 33 ${x + lip + 26} 44l-26 14Q${x} 50 ${x - lip} 58Z`,
  );
  paths(['base', 'base-shine'], `M${x - radius[0]! + 3} 252H${x + radius[0]! - 3}`);
  const tap = x + radius[15]! - 16;
  paths(['pipe', 'pipe-metal'], `M${tap} 237H530Q550 237 550 257`);
  paths(['pipe-shine'], `M${tap} 233H530Q547 233 552 246`);
}
export function renderer() {
  const board = get('#board'),
    fieldEl = get<HTMLButtonElement>('#field'),
    action = get<HTMLButtonElement>('#action'),
    phase = get('#phase'),
    hint = get('#explain');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function liquid(l: Level, amount: number, elapsed?: number) {
    const h = fillHeight(l.jug, l.total - amount);
    const top = floor - (glass.height * amount) / glass.capacity;
    attr('jug-juice', { y: bottom - h, height: h });
    attr('jug-top', { cx: center(l), cy: bottom - h, rx: l.jug.radius[Math.round(h)]! });
    attr('cup-juice', { y: top, height: floor - top });
    attr('cup-top', { cy: top, visibility: amount > 0 ? 'visible' : 'hidden' });
    const active = elapsed !== undefined;
    attr('lever', { transform: active ? 'rotate(49 486 212)' : 'rotate(0)' });
    attr('stream', { visibility: active ? 'visible' : 'hidden' });
    if (active) {
      const t = reduced.matches ? 0 : elapsed;
      paths(
        ['jet', 'flowing', 'foam'],
        `M550 265Q${550 + Math.sin(t / 55) * 5} ${(265 + top) / 2} 550 ${top - 2}`,
      );
      attr('foam', { 'stroke-dashoffset': -t * 0.3 });
      attr('splash', {
        transform: `translate(550 ${top}) scale(${0.9 + 0.18 * Math.cos(t / 40)})`,
      });
    }
  }
  function ready(p: Progress<Result>, l: Level) {
    board.hidden = false;
    get('#results').hidden = true;
    board.dataset.phase = 'ready';
    fieldEl.disabled = false;
    action.hidden = true;
    get('#round').textContent = 'Round ' + (1 + p.rounds.length) + ' / 3';
    get('#total').textContent = numberText(total(p));
    phase.textContent = l.jug.shape;
    hint.textContent = 'Hold anywhere on the scene or press Space. Release at half.';
    delete get('#sign').dataset.type;
    get('#sign').textContent = 'Hold to pour';
    outline(l);
    liquid(l, 0);
  }
  function draw(l: Level, t: number, sounds: ReturnType<typeof soundEffects> | null) {
    if (board.dataset.phase !== 'playing') {
      board.dataset.phase = 'playing';
      phase.textContent = 'Pouring…';
      hint.textContent = 'Release when the pitcher and glass hold equal amounts.';
      get('#sign').textContent = 'Pouring…';
    }
    sounds?.playEffect(pourSound);
    liquid(l, poured(l, t), t);
  }
  function reveal(p: Progress<Result>, l: Level) {
    const r = p.rounds.at(-1)!;
    board.dataset.phase = 'reveal';
    fieldEl.disabled = true;
    liquid(l, r.amount);
    get('#sign').dataset.type = r.outcome;
    get('#sign').textContent = r.outcome;
    const { pitcher, cup } = shares(r);
    phase.textContent = '+' + numberText(r.points) + ' pts';
    get('#total').textContent = numberText(total(p));
    const amount = Math.round(r.amount);
    get('#remaining').style.left = center(l) / 8 + '%';
    get('#remaining').textContent = r.total - amount + ' mL';
    get('#poured').textContent = amount + ' mL';
    hint.textContent =
      r.outcome === 'MISS'
        ? 'Pour interrupted.'
        : r.outcome === 'SPILL'
          ? 'The glass overflowed!'
          : pitcher + '% in the pitcher · ' + cup + '% in the glass';
    get('#action span').textContent = p.rounds.length === 3 ? 'See results' : 'Next round';
    action.hidden = false;
  }
  return { board, fieldEl, ready, draw, reveal };
}
