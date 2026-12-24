import { arcadeView } from '../../platform/arcadeView.ts';
import type { Progress } from '../../platform/storage.ts';
import type { soundEffects } from '../../platform/sound.ts';
import { fishin } from './meta.ts';
import { advance, newLine, splash, swim, type Line, type Level } from './simulation.ts';
import type { Result } from './scoring.ts';
export function renderer(line: Line) {
  const ui = arcadeView(fishin, 'Cast', 'Cast line');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const elements = Array.from(ui.fieldEl.querySelectorAll<SVGGElement>('.swimmer'));
  const sea = ui.fieldEl.querySelector('svg')!;
  const tall = matchMedia('(max-width:650px) and (orientation:portrait)');
  const hook = document.querySelector('#hook')!,
    string = document.querySelector('#line')!,
    call = document.querySelector('#catch-label')!;
  let done = false,
    bit = false;
  function paint(l: Level, t: number) {
    const u = Math.min(1, t / splash);
    const x = 309 + (line.x - 309) * u,
      y = 20 + (line.y - 20) * u - 41 * Math.sin(u * Math.PI);
    string.setAttribute(
      'd',
      `M309 12Q${(x + 309) / 2 - 14 * (1 - u)} ${(y + 12) / 2 + 8} ${x} ${y - 12}`,
    );
    hook.setAttribute('transform', `translate(${x} ${y})`);
    // On a wide field follow the hook down to the final two bands.
    const top = tall.matches ? 0 : Math.max(0, Math.min(338, y - 287));
    sea.setAttribute('viewBox', tall.matches ? '0 0 800 875' : `0 ${top} 800 537`);
    call.setAttribute('y', String(top + 135));
    const caught = line.catch;
    l.fish.forEach((f, i) => {
      const fish = elements[i]!;
      const p = swim(f, Math.max(t, splash));
      const snagged = caught?.fish === f;
      const turn = snagged ? 0 : Math.cos(t * 0.007 + f.phase) * 4;
      fish.setAttribute(
        'transform',
        `translate(${snagged ? x : p.x} ${snagged ? y : p.y}) rotate(${turn}) scale(${Math.sign(f.vx) * f.size} ${f.size})`,
      );
    });
  }
  function ready(p: Progress<Result>, l: Level) {
    ui.ready(p);
    Object.assign(line, newLine());
    done = bit = false;
    call.setAttribute('display', 'none');
    elements.forEach((el, i) => el.setAttribute('display', i < l.fish.length ? 'inline' : 'none'));
    l.fish.forEach((f, i) => {
      elements[i]!.querySelector('use')!.setAttribute(
        'href',
        f.motion === 'jelly' ? '#jelly' : f.gold ? '#gold' : '#fish-' + f.species,
      );
    });
    paint(l, splash);
    ui.phase.textContent = l.legacy ? 'Gold ×3' : 'Gold ×2';
    ui.fieldEl
      .querySelectorAll('[data-band]')
      .forEach(
        (label, i) =>
          (label.textContent = l.legacy
            ? i < 8
              ? String(100 + 50 * i)
              : ''
            : String(100 + 100 * i)),
      );
    ui.hint.textContent = 'Steer with a finger, mouse or ← →. Avoid the pink jellyfish.';
  }
  function draw(l: Level, t: number, audio: ReturnType<typeof soundEffects> | null) {
    ui.board.dataset.phase = 'playing';
    advance(l, line, t);
    if (line.catch) {
      if (!bit) {
        if (line.catch.fish.motion === 'jelly') audio?.play(260, 130);
        else audio?.play(495, 660);
      }
      bit = true;
      const u = reduced.matches ? 1 : Math.min(1, (t - line.catch.time) / 520);
      line.y = (1 - u * u) * (102 + (l.rate * (line.catch.time - splash)) / 1000) + 135 * u * u;
      done = u >= 1 || t >= l.clock.end;
    }
    paint(l, t);
    const label = bit
      ? line.catch?.fish.motion === 'jelly'
        ? 'Ouch!'
        : 'Fish on!'
      : t < splash
        ? 'Casting…'
        : Math.max(0, Math.round((line.y - 83) / 7.1)) + ' m';
    if (ui.phase.textContent !== label) ui.phase.textContent = label;
  }
  function reveal(p: Progress<Result>, l: Level) {
    const r = p.rounds.at(-1)!;
    ui.reveal(
      p,
      r.depth
        ? (r.gold ? 'Golden catch! ' : 'Caught at ') +
            r.depth +
            ' m · ' +
            (l.legacy ? 50 + 5 * r.depth : r.depth * 10) +
            (r.gold ? (l.legacy ? ' × 3' : ' × 2') : '') +
            ' pts'
        : r.outcome === 'STUNG'
          ? 'Jellyfish sting · 0 pts'
          : 'The hook came up empty.',
    );
    call.textContent = r.depth
      ? r.gold
        ? l.legacy
          ? 'GOLD ×3'
          : 'GOLD ×2'
        : 'CAUGHT'
      : r.outcome === 'STUNG'
        ? 'STUNG!'
        : 'NO BITE';
    call.setAttribute('display', 'inline');
  }
  return {
    ...ui,
    ready,
    draw,
    reveal,
    resolved: () => (done ? (line.catch ?? undefined) : undefined),
  };
}
