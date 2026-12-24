import { mountTapGame } from '../../platform/tapGame';
import { get } from '../../platform/roundResults';
import { catBurglar } from './meta';
import { defaults, levels, sample, walkerX, caught, type Level } from './simulation';
export function mount() {
  const bag = get('#bag'),
    rope = get('#cable'),
    empty = get('#empty-bag'),
    full = get('#loaded-bag'),
    fabric = get('#fabric'),
    reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    street = get('#street');
  let current: Level | undefined;
  function paint(l: Level, t: number, taps: number[]) {
    if (l !== current) {
      current = l;
      street.innerHTML = l.walkers
        .map(
          (w) =>
            `<g color="${['#ff973d', '#faf2cb', '#89afff', '#f77695'][w.colour]}"><ellipse fill="#372634" opacity=".3" rx="33" ry="6"/><path stroke="#302537" stroke-width="${w.person ? 11 : 7}"/><use href="#${w.person ? 'walker' : 'kitten'}"/></g>`,
        )
        .join('');
    }
    const at = taps[0] ?? Infinity,
      landing = at + l.fall,
      target = Number.isFinite(landing) ? caught(l, landing) : -1,
      got = t >= landing ? target : -1;
    const down = Math.max(0, Math.min(1, (t - at) / l.fall, 1 - (t - landing) / 740));
    const captured = l.walkers[got];
    // Keep the knot below the crane even when lifting the longer bag.
    const y = 178 + 287 * down + (captured?.person ? 50 : 0) * (1 - down);
    // Widen the mouth before landing. Close it around the catch, then
    // alternate pressure on the canvas as the load is hauled up.
    const opening = Math.min(1, Math.max(0, (down - 0.65) / 0.35));
    const u = Math.min(1, Math.max(0, (t - landing) / 740));
    const kick = reduced.matches ? 0 : Math.sin(u * 7 * Math.PI) * Math.sin(u * Math.PI);
    const sy = captured ? (captured.person ? 1.5 : 1.06) : 1 + 0.38 * opening;
    const sx = captured ? (captured.person ? 1.15 : 1.32) : 1 + 0.5 * opening;
    const offset = target < 0 ? 0 : walkerX(l, target, landing) - 400;
    const sway = offset * opening + kick * (captured?.person ? 6 : 4);
    bag.setAttribute('transform', `translate(${400 + sway} ${y}) scale(${sx} ${sy})`);
    rope.setAttribute('d', `M400 38L${400 + sway} ${y - 98 * sy}`);
    empty.setAttribute('display', captured ? 'none' : 'inline');
    full.setAttribute('display', captured ? 'inline' : 'none');
    if (captured) {
      const left = 15 * Math.max(0, kick),
        right = 15 * Math.max(0, -kick);
      fabric.setAttribute(
        'd',
        `M-18 -82 Q-43 -67 -45 -52 Q${-52 - left} -46 -47 -35 Q${-59 - right} -12 -34 -6 Q0 7 34 -6 Q${59 + left} -12 47 -35 Q${52 + right} -46 45 -52 Q43 -67 18 -82Z`,
      );
    }
    l.walkers.forEach((w, i) => {
      const node = street.children[i]!;
      node.setAttribute('display', got === i ? 'none' : 'inline');
      if (got === i) return;
      const x = walkerX(l, i, t),
        step = Math.sin(x * 0.083) * (w.person ? 16 : 8);
      node.setAttribute(
        'transform',
        `translate(${x} ${465 - Math.abs(step) * 0.22}) scale(${w.dir} 1)`,
      );
      const h = w.person ? 33 : 12;
      node.children[1]!.setAttribute('d', `M-10 -${h}L${-10 - step} -3M10 -${h}L${10 + step} -3`);
    });
  }
  mountTapGame(
    catBurglar,
    defaults,
    levels,
    sample,
    paint,
    (r) =>
      r.points === ({ MISS: 0, CAUGHT: 1000, 'OOPS!': -1000 } as Record<string, number>)[r.outcome],
    { singleAction: 'Drop bag' },
  );
}
