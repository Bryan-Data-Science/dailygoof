import { randomSequence } from '../../platform/daily.ts';
import type { State } from '../../platform/tapGame.ts';
export const defaults = { tempo: 100 };
export const tolerance = 115;
export function levels(seed: string, s = defaults) {
  const original = /:v1(?:$|:)/.test(seed);
  const random = randomSequence(seed)();
  const interval = Math.round(
    ((original ? 630 + random * 370 : 950 + random * 250) * 100) / s.tempo,
  );
  // Count half swings. A constant increase in frequency keeps angular motion
  // continuous, including at the bottom. Solve the same curve for each tap time.
  const rate = 1 / interval;
  const finalRate = original ? rate : rate / 0.36;
  const duration = 199 / (rate + finalRate);
  const acceleration = (finalRate - rate) / duration;
  const crossings = Array.from({ length: 100 }, (_, i) => {
    const turns = i + 0.5;
    return 500 + (2 * turns) / (rate + Math.sqrt(rate * rate + 2 * acceleration * turns));
  });
  return [
    {
      interval,
      rate,
      acceleration,
      crossings,
      first: crossings[0]!,
      clock: { end: Math.ceil(crossings[99]! + tolerance + 1) },
    },
  ];
}
export type Level = ReturnType<typeof levels>[number];
export function angle(l: Level, t: number) {
  const dt = Math.max(0, t - 500);
  return 57 * Math.cos(Math.PI * dt * (l.rate + 0.5 * l.acceleration * dt));
}
export function sample(l: Level, t: number, taps: number[]): State {
  let hits = 0;
  for (const tap of taps) {
    if (hits === 100 || Math.abs(tap - l.crossings[hits]!) > tolerance) break;
    hits++;
  }
  const done = hits === 100 || hits < taps.length || t > l.crossings[hits]! + tolerance;
  return {
    phase: hits + ' / 100',
    cue: hits ? 480 + hits * 4 : undefined,
    result: done
      ? { points: hits, outcome: hits === 100 ? 'PERFECT' : 'STOP', detail: hits + ' / 100' }
      : undefined,
  };
}
