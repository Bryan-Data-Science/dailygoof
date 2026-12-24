import { mountTapGame } from '../../platform/tapGame';
import { get } from '../../platform/roundResults';
import { hypnotize } from './meta';
import { defaults, levels, sample, angle, type Level } from './simulation';
export function mount() {
  const watch = get('#pendulum'),
    ring = get('#target'),
    hand = get('#tick');
  get('#spiral').innerHTML = Array.from(
    { length: 20 },
    (_, i) => `<use href="#ray" transform="rotate(${18 * i})"/>`,
  ).join('');
  function paint(l: Level, t: number, taps: number[]) {
    if (!t) get('#phase').textContent = '0 / ' + l.count;
    watch.setAttribute('transform', `rotate(${angle(l, t)} 400 60)`);
    hand.setAttribute('transform', `rotate(${t * 0.06})`);
    ring.setAttribute(
      'stroke',
      t - (taps.at(-1) ?? -1000) < 170 && !sample(l, t, taps).result ? '#8bffc4' : '#efeff7',
    );
  }
  mountTapGame(
    hypnotize,
    defaults,
    levels,
    sample,
    paint,
    (r) =>
      r.outcome === 'STOP'
        ? r.points < 1000
        : r.outcome === 'PERFECT'
          ? r.points === 1000 || r.points === 100
          : r.outcome === 'MISS' && !r.points,
    { initialPhase: '0 / 100' },
  );
}
