import { randomSequence } from '../../platform/daily.ts';
import type { State } from '../../platform/tapGame.ts';
export const defaults = { pace: 100 };
export const jumpTime = 720;
export function jump(age: number) {
  const u = Math.max(0, Math.min(1, age / jumpTime));
  return 178 * 4 * u * (1 - u);
}
export function levels(seed: string, s = defaults) {
  const rng = randomSequence(seed);
  return [0, 1, 2].map((i) => {
    const speed = ([365, 468, 575][i]! * s.pace) / 100;
    const height = [98, 124, 148][i]!;
    const arrivals: number[] = [];
    for (
      let t = 1500 + Math.round(220 * rng());
      t < 9820;
      t += Math.max(805, Math.round((([1720, 1310, 960][i]! + rng() * 130) * 100) / s.pace))
    )
      arrivals.push(t);
    return { speed, height, arrivals, clock: { end: 10000 } };
  });
}
export type Level = ReturnType<typeof levels>[number];
export function crash(l: Level, t: number, taps: number[]) {
  return l.arrivals.find((at) => at <= t && !taps.some((start) => jump(at - start) >= l.height));
}
export function sample(l: Level, t: number, taps: number[]): State {
  const hit = crash(l, t, taps);
  const time = hit ?? Math.min(t, 10000);
  const detail = (time / 1000).toFixed(2) + ' s';
  return {
    phase: (10 - time / 1000).toFixed(1) + 's',
    cue: t - (taps.at(-1) ?? -1000) < 120 ? 440 : undefined,
    result: hit
      ? { outcome: 'SPLASH!', points: Math.floor(hit / 10), detail }
      : t >= 10000
        ? { outcome: 'CLEAR!', points: 1000, detail }
        : undefined,
  };
}
