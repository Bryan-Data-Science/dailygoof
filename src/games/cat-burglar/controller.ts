import { mountTapGame } from '../../platform/tapGame';
import { get } from '../../platform/roundResults';
import { catBurglar } from './meta';
import { defaults, levels, sample, walkerX, caught, type Level } from './simulation';
export function mount() {
  const bag = get('#bag'),
    rope = get('#cable'),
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
      got = t >= landing ? caught(l, landing) : -1;
    const down = Math.max(0, Math.min(1, (t - at) / l.fall, 1 - (t - landing) / 740));
    const y = 178 + 287 * down;
    bag.setAttribute('transform', `translate(400 ${y})`);
    rope.setAttribute('d', 'M400 38V' + (y - 98));
    l.walkers.forEach((w, i) => {
      const node = street.children[i]!;
      const x = walkerX(l, i, t),
        step = Math.sin(x * 0.083) * (w.person ? 16 : 8);
      node.setAttribute(
        'transform',
        `translate(${got === i ? 400 : x} ${got === i ? y + 28 : 465 - Math.abs(step) * 0.22}) scale(${w.dir} 1)`,
      );
      node.firstElementChild!.setAttribute('opacity', got === i ? '0' : '.3');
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
