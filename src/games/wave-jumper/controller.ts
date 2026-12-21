import { mountTapGame } from '../../platform/tapGame';
import { get } from '../../platform/roundResults';
import { waveJumper } from './meta';
import { defaults, levels, sample, crash, jump, jumpTime, type Level } from './simulation';
export function mount() {
  const player = get('#surfer'),
    arms = get('#arms'),
    legs = get('#legs'),
    waves = get('#surf');
  function paint(l: Level, t: number, taps: number[]) {
    const hit = crash(l, t, taps);
    const time = hit ?? t;
    const up = jump(time - (taps.at(-1) ?? -1000));
    const u = up / 178;
    player.setAttribute('transform', `translate(0 ${-up}) rotate(${hit ? -55 : u * 8} 210 349)`);
    arms.setAttribute('d', `M-25 ${-41 - u * 41} 0-58 25 ${-43 - u * 43}`);
    legs.setAttribute('d', `M${-15 - u * 12} ${-u * 12} 0-33 14 ${-16 - u * 7} ${14 - u * 13} 0`);
    if (waves.childElementCount !== l.arrivals.length)
      waves.innerHTML = '<use href="#breaker"/>'.repeat(l.arrivals.length);
    l.arrivals.forEach((at, i) =>
      waves.children[i]!.setAttribute(
        'transform',
        `translate(${210 + ((at - time) * l.speed) / 1000} 380) scale(1 ${l.height / 100})`,
      ),
    );
  }
  mountTapGame(
    waveJumper,
    defaults,
    levels,
    sample,
    paint,
    (r) =>
      r.outcome === 'SPLASH!'
        ? r.points > 0 && r.points < 1000
        : r.outcome === 'CLEAR!'
          ? r.points === 1000
          : r.outcome === 'MISS' && !r.points,
    { cooldown: jumpTime },
  );
}
