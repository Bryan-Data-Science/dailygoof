import { get } from '../../platform/roundResults.ts';
import { total, type Progress } from '../../platform/storage.ts';
import { numberText } from '../../platform/games.ts';
import type { soundEffects } from '../../platform/sound.ts';
import {
  arrival,
  bottom,
  count,
  dropX,
  flight,
  nextHouse,
  travel,
  type House,
  type Level,
  type Drop,
} from './simulation.ts';
import { deliveries, recap, type Result } from './scoring.ts';

type Audio = ReturnType<typeof soundEffects>;
const svg = (selector: string, parent: Element | Document = document) =>
  parent.querySelector<SVGElement>(selector)!;
function set(node: Element, attr: string, value: string | number) {
  if (node.getAttribute(attr) !== String(value)) node.setAttribute(attr, String(value));
}
function show(node: SVGElement, visible: boolean) {
  set(node, 'visibility', visible ? 'visible' : 'hidden');
}
function move(node: SVGElement, x: number, y: number, transform = '') {
  set(node, 'transform', `translate(${x} ${y}) ${transform}`);
}
function buildHouse(node: SVGElement, h: House) {
  move(node, h.x, 0);
  show(node, true);
  const roofY = 321 + (h.top - 256) * 0.58;
  const offset = [-38, 36, -6, -40, 34][h.design % 5]!;
  const facade = svg('.facade', node);
  set(facade, 'href', '#home-' + h.design);
  move(facade, offset, roofY);
  move(svg('.fir', node), -211, 526, 'scale(1.4)');
  const shaft = svg('.flue', node);
  set(shaft, 'x', -h.width / 2);
  set(shaft, 'y', h.top);
  set(shaft, 'width', h.width);
  set(shaft, 'height', roofY + 66 - h.top);
  move(svg('.rim', node), 0, h.top);
  set(svg('.mouth', node), 'rx', h.width / 2);
  for (const part of ['.lip', '.snowcap']) {
    const rim = svg(part, node);
    set(rim, 'x', -h.width / 2 - 12);
    set(rim, 'width', h.width + 24);
  }
}

function parcelView(i: number) {
  const layer = svg('#delivery-' + i);
  const parcel = svg('.falling', layer),
    burst = svg('.burst', layer),
    label = svg('.call', layer);
  const dot = get('#progress li:nth-child(' + (i + 1) + ')');
  function reset() {
    set(layer, 'display', 'none');
    dot.textContent = '';
    dot.removeAttribute('data-state');
    dot.setAttribute('aria-label', 'House ' + (i + 1));
  }
  function draw(
    level: Level,
    t: number,
    drop: Drop | undefined,
    reduced: boolean,
    sounds: Audio | null,
  ) {
    const h = level.houses[i]!;
    const age = t - (drop?.land ?? arrival(level, h));
    const hit = drop?.hit ?? false;
    if (age >= 0 && !dot.dataset.state) {
      dot.dataset.state = hit ? 'hit' : 'miss';
      dot.textContent = hit ? '✓' : '×';
      dot.setAttribute('aria-label', 'House ' + (i + 1) + (hit ? ' delivered' : ' missed'));
      if (age < 180) sounds?.play(...(hit ? [784, 988, 1319] : [330, 247]));
    }
    if ((!drop && age < 0) || age > 790) {
      set(layer, 'display', 'none');
      return;
    }
    set(layer, 'display', 'inline');
    const falling = drop && age < 0;
    show(parcel, Boolean(falling) || Boolean(drop && age < 250));
    show(label, age >= 0);
    show(burst, hit && age >= 0 && age < 440 && !reduced);
    if (falling) {
      move(parcel, dropX, bottom(level, drop.at, t));
      return;
    }
    const x = h.x - travel(level, t);
    if (drop && age < 250) {
      const u = age / 250;
      // A catch sinks into the opening. A miss skips off the snowy edge.
      if (hit) move(parcel, x + drop.offset * (1 - u), h.top, `scale(${1 - u})`);
      else
        move(
          parcel,
          x + drop.offset + Math.sign(drop.offset) * u * 38,
          h.top - 110 * u + 210 * u * u,
          `rotate(${u * 90}) scale(${1 - u * u})`,
        );
    }
    const text = hit ? '+100' : !drop ? 'Miss' : drop.offset < 0 ? 'Early' : 'Late';
    if (label.textContent !== text) label.textContent = text;
    set(label, 'fill', hit ? '#ffe43b' : '#fff8f2');
    const anchor = Math.max(72, x);
    move(label, anchor, h.top - (reduced ? 39 : 32 + age * 0.055));
    if (hit && !reduced) move(burst, x, h.top - 25, `scale(${0.7 + age / 300})`);
  }
  return { draw, reset };
}

export function renderer(drops: Drop[]) {
  const board = get('#board'),
    fieldEl = get('#field'),
    action = get<HTMLButtonElement>('#action');
  const phase = get('#phase'),
    score = get('#total'),
    call = get('#round-call'),
    explain = get('#explain'),
    progress = get('#progress');
  const sleigh = svg('#flight'),
    deer = svg('#deer'),
    team = Array.from(deer.querySelectorAll<SVGGElement>('.team'), (node) => ({
      node,
      legs: node.querySelectorAll<SVGUseElement>('.leg'),
    }));
  const reins = svg('#reins'),
    load = svg('#loaded'),
    sparkles = svg('#sparkles');
  const street = svg('#street'),
    ridge = svg('#horizon'),
    grove = svg('#grove'),
    snow = svg('#snow'),
    pointer = svg('#aim');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const views = Array.from({ length: count }, (_, i) => parcelView(i));
  let bank = 0,
    released = 0;
  function paint(level: Level, t: number, sounds: Audio | null) {
    const motion = reduced.matches ? 0 : t;
    const dx = travel(level, t);
    const { y } = flight(level, t);
    move(street, -dx, 0);
    move(ridge, reduced.matches ? 0 : -((dx * 0.14) % 800), 0);
    move(grove, reduced.matches ? 0 : -((dx * 0.4) % 840), 0);
    move(snow, -((motion * 0.08) % 236), (motion * 0.062) % 194);
    move(sleigh, dropX, y - 46);
    const stride = motion * 0.011;
    let far = 'M55 -41',
      near = far;
    team.forEach(({ node, legs }, j) => {
      const lead = j === 8;
      const x = lead ? 541 : 122 + (j % 4) * 99 + (j < 4 ? 30 : 0);
      const y = (lead ? -25 : j < 4 ? -57 : 6) + 4 * Math.cos(stride + j);
      move(node, x, y, lead ? 'scale(.66)' : 'scale(.54)');
      if (j < 4 || lead) far += ' L' + (x + 9) + ' ' + (y - 8);
      if (j >= 4) near += ' L' + (x + 9) + ' ' + (y - 8);
      legs.forEach((leg, i) => {
        const front = i % 2 === 1;
        const angle = (front ? -1 : 1) * (40 + 29 * Math.sin(stride + j + (i < 2 ? 0 : 2.5)));
        move(leg, front ? 14 : -21, -6, `rotate(${angle})`);
      });
    });
    set(reins, 'd', far + near);
    set(sparkles, 'opacity', 0.78 + 0.22 * Math.sin(stride));
    const index = nextHouse(level, t);
    const target = level.houses[index];
    const available = Boolean(target) && drops.at(-1)?.index !== index;
    show(load, available);
    show(pointer, available);
    if (target) move(pointer, target.x - dx, target.top - 26 + Math.sin(motion * 0.007) * 4);
    if (released < drops.length) {
      sounds?.play(659, 494);
      released = drops.length;
    }
    views.forEach((view, i) =>
      view.draw(
        level,
        t,
        drops.find((d) => d.index === i),
        reduced.matches,
        sounds,
      ),
    );
    const points = numberText(bank + 100 * deliveries(drops, t));
    if (score.textContent !== points) score.textContent = points;
    return index;
  }
  function ready(p: Progress<Result>, level: Level) {
    bank = total(p);
    released = drops.length = 0;
    board.hidden = false;
    board.dataset.phase = 'ready';
    get('#results').hidden = call.hidden = progress.hidden = true;
    get('#round').textContent = 'Level ' + (p.rounds.length + 1) + ' / 3';
    views.forEach((v) => v.reset());
    level.houses.forEach((h, i) => buildHouse(svg('#house-' + i), h));
    move(svg('#previous'), level.houses[0]!.x - 463, 338);
    paint(level, 0, null);
    phase.textContent = ['Steady', 'Faster', 'Up & down'][p.rounds.length]!;
    get('.scene').append(action);
    get('#action span').textContent = 'Start flight';
    action.hidden = false;
    explain.textContent = [
      'Tap to drop a gift before you reach each chimney.',
      'Santa flies faster now. Drop a little earlier.',
      'The sleigh rises and falls. A high drop takes longer.',
    ][p.rounds.length]!;
  }
  function draw(level: Level, t: number, sounds: Audio | null) {
    if (board.dataset.phase !== 'running') {
      board.dataset.phase = 'running';
      progress.hidden = false;
      explain.textContent = 'Tap or press Space to drop';
    }
    const index = paint(level, t, sounds);
    const status = 'House ' + (index < 0 ? count : index + 1) + ' / ' + count;
    if (phase.textContent !== status) phase.textContent = status;
  }
  function reveal(p: Progress<Result>, level: Level) {
    const result = p.rounds.at(-1)!;
    paint(level, level.clock.end, null);
    progress.hidden = true;
    board.dataset.phase = 'reveal';
    phase.textContent = 'Landed';
    score.textContent = numberText(total(p));
    get('#round-points').textContent = numberText(result.points) + ' pts';
    get('#recap').textContent = recap(result);
    call.hidden = false;
    explain.textContent = result.hits === count ? 'Perfect delivery!' : recap(result);
    get('.controls').append(action);
    get('#action span').textContent = p.rounds.length === 3 ? 'See results' : 'Next level';
    action.hidden = false;
    action.focus({ preventScroll: true });
  }
  return { board, fieldEl, ready, draw, reveal };
}
