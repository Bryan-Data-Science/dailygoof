import { get } from '../../platform/roundResults.ts';
import { total, type Progress } from '../../platform/storage.ts';
import { numberText } from '../../platform/games.ts';
import type { soundEffects } from '../../platform/sound.ts';
import { height, slots, position, type Level, type Shot, type Kind } from './simulation.ts';
import { recap, tally, type Result } from './scoring.ts';

type Audio = ReturnType<typeof soundEffects>;
const cast: (Kind | null)[] = ['wolf', null, 'bear', 'dog', null, 'wolf'];

// A spring-loaded cork pop with a quick pitch drop.
function pop(ctx: AudioContext) {
  const tone = ctx.createOscillator(),
    amp = ctx.createGain(),
    t = ctx.currentTime;
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(640, t);
  tone.frequency.exponentialRampToValueAtTime(72, t + 0.075);
  amp.gain.setValueAtTime(0.25, t);
  amp.gain.exponentialRampToValueAtTime(0.001, t + 0.105);
  tone.connect(amp).connect(ctx.destination);
  tone.start(t);
  tone.stop(t + 0.11);
}
function set(el: SVGElement, key: string, value: string) {
  if (el.getAttribute(key) !== value) el.setAttribute(key, value);
}
export function renderer(shots: Shot[]) {
  const board = get('#board'),
    fieldEl = get('#field'),
    action = get<HTMLButtonElement>('#action');
  const phase = get('#phase'),
    score = get('#total'),
    call = get('#round-call'),
    explain = get('#explain');
  const flash = fieldEl.querySelector<SVGGElement>('#flash')!;
  const lanes = slots.map((_, i) => ({
    mask: fieldEl.querySelector<SVGGElement>('#mask-' + i)!,
    carrier: fieldEl.querySelector<SVGGElement>('#carrier-' + i)!,
    figure: fieldEl.querySelector<SVGUseElement>('#figure-' + i)!,
    award: fieldEl.querySelector<SVGTextElement>('#award-' + i)!,
  }));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let bank = 0,
    processed = 0;
  function reset() {
    set(flash, 'visibility', 'hidden');
    for (const [i, { mask, carrier, figure, award }] of lanes.entries()) {
      set(mask, 'clip-path', 'url(#gap-' + i + ')');
      set(carrier, 'visibility', 'hidden');
      set(figure, 'visibility', 'hidden');
      award.textContent = '';
    }
  }
  function ready(p: Progress<Result>) {
    shots.length = 0;
    processed = 0;
    bank = total(p);
    board.hidden = false;
    board.dataset.phase = 'ready';
    get('#results').hidden = call.hidden = true;
    get('#round').textContent = 'Round ' + (p.rounds.length + 1) + ' / 3';
    phase.textContent = 'Get ready';
    score.textContent = numberText(bank);
    reset();
    lanes.forEach(({ carrier, figure }, i) => {
      if (!cast[i]) return;
      set(carrier, 'visibility', 'visible');
      set(carrier, 'transform', 'translate(0 0)');
      set(figure, 'href', '#' + cast[i]);
      set(figure, 'transform', 'translate(0 -' + (height - 24) + ')');
      set(figure, 'visibility', 'visible');
    });
    get('.scene').append(action);
    get('#action span').textContent = 'Start round';
    action.hidden = false;
    explain.textContent = 'Shoot werewolves +100 · Hit an innocent −100';
  }
  function draw(level: Level, time: number, sounds: Audio | null) {
    if (board.dataset.phase !== 'running') {
      board.dataset.phase = 'running';
      explain.textContent = 'Werewolves +100 · Innocents −100';
    }
    const remaining = Math.ceil((level.clock.end - time) / 1000) + 's';
    if (phase.textContent !== remaining) phase.textContent = remaining;
    if (processed < shots.length) {
      const shot = shots.at(-1)!;
      const target = level.targets[shot.index];
      sounds?.cue(pop);
      if (target) sounds?.play(...(target.kind === 'wolf' ? [880, 1320] : [196, 123]));
      score.textContent = numberText(bank + tally(level, shots).points);
      processed = shots.length;
    }
    lanes.forEach(({ mask, carrier, figure, award }, lane) => {
      const index = level.targets.findIndex(
        (t) => t.slot === lane && time >= t.start && time < t.end,
      );
      const target = level.targets[index];
      const hit = shots.findLast((s) => s.index >= 0 && level.targets[s.index]!.slot === lane);
      const age = hit ? time - hit.time : Infinity;
      if (hit && age < 390) {
        const good = level.targets[hit.index]!.kind === 'wolf';
        const points = good ? '+100' : '−100';
        if (award.textContent !== points) award.textContent = points;
        const dx = position(level.targets[hit.index]!, hit.time).x - slots[lane]!.x;
        set(award, 'x', String(Math.max(-240, Math.min(240, dx))));
        set(award, 'fill', good ? '#ffe54d' : '#ff8078');
        set(award, 'y', String(reduced.matches ? -76 : -50 - age * 0.1));
      } else if (award.textContent) award.textContent = '';
      if (target)
        set(
          mask,
          'clip-path',
          target.direction && !target.peek ? 'url(#old-track)' : 'url(#gap-' + lane + ')',
        );
      set(carrier, 'visibility', target ? 'visible' : 'hidden');
      if (target)
        set(
          carrier,
          'transform',
          'translate(' + (position(target, time).x - slots[lane]!.x) + ' 0)',
        );
      const struck = hit?.index === index;
      if (!target || (struck && (age >= 100 || reduced.matches))) {
        set(figure, 'visibility', 'hidden');
        return;
      }
      const scale = struck ? 1 - (age / 100) ** 2 : 1;
      const rise = position(target, struck ? hit.time : time).shown;
      set(figure, 'href', '#' + target.kind);
      set(figure, 'transform', `scale(1 ${scale}) translate(0 ${-rise})`);
      set(figure, 'visibility', 'visible');
    });
    const shot = shots.at(-1);
    if (shot && shot.index < 0 && time - shot.time < 135) {
      set(flash, 'transform', `translate(${shot.x} ${shot.y})`);
      set(flash, 'visibility', 'visible');
    } else set(flash, 'visibility', 'hidden');
  }
  function reveal(p: Progress<Result>) {
    const result = p.rounds.at(-1)!;
    reset();
    board.dataset.phase = 'reveal';
    phase.textContent = 'Time’s up';
    score.textContent = numberText(total(p));
    get('#round-points').textContent = numberText(result.points) + ' pts';
    get('#recap').textContent = recap(result);
    call.hidden = false;
    explain.textContent = result.innocents
      ? result.innocents + ' innocent' + (result.innocents === 1 ? '' : 's') + ' hit'
      : result.hits === 10
        ? 'Perfect round!'
        : result.hits
          ? 'No innocents hit!'
          : 'No wolves hit';
    get('.controls').append(action);
    get('#action span').textContent = p.rounds.length === 3 ? 'See results' : 'Next round';
    action.hidden = false;
    action.focus({ preventScroll: true });
  }
  return { board, fieldEl, ready, draw, reveal };
}
