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
  const original = /:v1(?:$|:)/.test(seed);
  const speeds = original ? [365, 468, 575] : [455, 590, 740];
  const heights = original ? [98, 124, 148] : [132, 156, 170];
  const gaps = original ? [1720, 1310, 960] : [1190, 905, 765];
  return [0, 1, 2].map((i) => {
    const speed = (speeds[i]! * s.pace) / 100;
    const height = heights[i]!;
    const arrivals: number[] = [];
    for (
      let t = 1500 + Math.round(220 * rng());
      t < 9820;
      t += Math.max(
        original ? 805 : 755,
        Math.round(((gaps[i]! + rng() * (original ? 130 : 300 - i * 52)) * 100) / s.pace),
      )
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
