import { randomSequence } from '../../platform/daily.ts';
import type { State } from '../../platform/tapGame.ts';
export const defaults = { tempo: 100 };
export const tolerance = 55;
export function levels(seed: string, s = defaults) {
  const original = /:v1(?:$|:)/.test(seed);
  const random = randomSequence(seed)();
  const legacy = original || /:v2(?:$|:)/.test(seed);
  const tier = Number(seed.match(/:tier-([123])$/)?.[1] ?? 0);
  const count = tier ? 10 : 100;
  const windowMs = legacy ? 115 : tolerance;
  const base = original ? 630 + random * 370 : legacy ? 950 + random * 250 : 1000 + random * 150;
  const interval = Math.round((base * (tier ? [1, 0.72, 0.5][tier - 1]! : 1) * 100) / s.tempo);
  // Count half swings. A constant increase in frequency keeps angular motion
  // continuous, including at the bottom. Solve the same curve for each tap time.
  const rate = 1 / interval;
  const finalRate = original ? rate : rate / (tier ? 0.79 : 0.36);
  const duration = (2 * count - 1) / (rate + finalRate);
  const acceleration = (finalRate - rate) / duration;
  const crossings = Array.from({ length: count }, (_, i) => {
    const turns = i + 0.5;
    return 500 + (2 * turns) / (rate + Math.sqrt(rate * rate + 2 * acceleration * turns));
  });
  return [
    {
      interval,
      count,
      windowMs,
      value: legacy ? 1 : 1000 / count,
      rate,
      acceleration,
      crossings,
      first: crossings[0]!,
      clock: { end: Math.ceil(crossings[count - 1]! + windowMs + 1) },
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
    if (hits === l.count || Math.abs(tap - l.crossings[hits]!) > l.windowMs) break;
    hits++;
  }
  const done = hits === l.count || hits < taps.length || t > l.crossings[hits]! + l.windowMs;
  return {
    phase: hits + ' / ' + l.count,
    cue: hits ? 480 + hits * 4 : undefined,
    result: done
      ? {
          points: hits * l.value,
          outcome: hits === l.count ? 'PERFECT' : 'STOP',
          detail: hits + ' / ' + l.count,
        }
      : undefined,
  };
}
