import { randomSequence } from '../../platform/daily.ts';
import type { State } from '../../platform/tapGame.ts';
export const defaults = { crane: 100, walk: 100 };
export function levels(seed: string, s = defaults) {
  const rng = randomSequence(seed);
  return [0, 1, 2].map((round) => {
    const fall = Math.round(100000 / s.crane),
      speed = ([114, 142, 167][round]! * s.walk) / 100;
    const phase = rng() * 550;
    const walkers = Array.from({ length: round === 2 ? 8 : 6 }, (_, i) => ({
      person: round > 0 && i % 3 === 1,
      dir: round === 2 && i % 2 ? -1 : 1,
      crossing: phase + (1000 * i * (round === 2 ? 149 : 192)) / speed,
      colour: Math.floor(rng() * 4),
    }));
    return {
      walkers,
      fall,
      speed,
      cycle: (1000 * walkers.length * (round === 2 ? 149 : 192)) / speed,
      clock: { end: 12000 + fall + 750 },
    };
  });
}
export type Level = ReturnType<typeof levels>[number];
export function walkerX(l: Level, i: number, t: number) {
  const w = l.walkers[i]!;
  const dt = ((((t - w.crossing + l.cycle / 2) % l.cycle) + l.cycle) % l.cycle) - l.cycle / 2;
  return 400 + (w.dir * l.speed * dt) / 1000;
}
export function caught(l: Level, t: number) {
  return l.walkers.findIndex((_, i) => Math.abs(walkerX(l, i, t) - 400) <= 46);
}
export function sample(l: Level, t: number, taps: number[]): State {
  const at = taps[0];
  if (at === undefined || at >= 12000)
    return t >= 12000
      ? { phase: 'Time', result: { outcome: 'MISS', points: 0, detail: 'No drop' } }
      : { phase: Math.ceil((12000 - t) / 1000) + 's' };
  const age = t - at;
  const target = l.walkers[caught(l, at + l.fall)];
  return {
    phase: age < l.fall ? 'Lowering…' : 'Hauling…',
    cue: age < l.fall ? 280 : target ? 590 : 180,
    result:
      age < l.fall + 740
        ? undefined
        : !target
          ? { outcome: 'MISS', points: 0, detail: 'Empty bag' }
          : target.person
            ? { outcome: 'OOPS!', points: -1000, detail: 'Person' }
            : { outcome: 'CAUGHT', points: 1000, detail: 'Cat' },
  };
}
