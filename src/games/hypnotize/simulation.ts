import { randomSequence } from '../../platform/daily.ts';
import type { State } from '../../platform/tapGame.ts';
export const defaults = { tempo: 100 };
export const tolerance = 115;
export function levels(seed: string, s = defaults) {
  const interval = Math.round(((630 + randomSequence(seed)() * 370) * 100) / s.tempo);
  const first = 500 + interval / 2;
  return [{ interval, first, clock: { end: Math.ceil(first + 99 * interval + tolerance + 1) } }];
}
export type Level = ReturnType<typeof levels>[number];
export function angle(l: Level, t: number) {
  return 57 * Math.cos((Math.max(0, t - 500) * Math.PI) / l.interval);
}
export function sample(l: Level, t: number, taps: number[]): State {
  let hits = 0;
  for (const tap of taps) {
    if (hits === 100 || Math.abs(tap - (l.first + l.interval * hits)) > tolerance) break;
    hits++;
  }
  const done = hits === 100 || hits < taps.length || t > l.first + hits * l.interval + tolerance;
  return {
    phase: hits + ' / 100',
    cue: hits ? 480 + hits * 4 : undefined,
    result: done
      ? { points: hits, outcome: hits === 100 ? 'PERFECT' : 'STOP', detail: hits + ' / 100' }
      : undefined,
  };
}
