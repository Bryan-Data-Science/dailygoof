import { randomSequence } from '../../platform/daily.ts';
import type { State } from '../../platform/tapGame.ts';
export const defaults = { crane: 125, walk: 160 };
export function levels(seed: string, settings?: typeof defaults) {
  const original = /:v1(?:$|:)/.test(seed);
  const s = settings ?? (original ? { crane: 100, walk: 100 } : defaults);
  const rng = randomSequence(seed);
  return [0, 1, 2].map((round) => {
    const fall = Math.round(100000 / s.crane);
    const mixed = round >= (original ? 2 : 1);
    const crowded = !original && round === 2;
    const speed = ((mixed ? 167 : round === 0 ? 114 : 142) * s.walk) / 100;
    const phase = rng() * 550;
    // Keep the street length fixed. All six additional crossings are people.
    const count = crowded ? 14 : mixed ? 8 : 6;
    const cycle = (1000 * (mixed ? 8 * 149 : 6 * 192)) / speed;
    const walkers = Array.from({ length: count }, (_, i) => ({
      person: crowded ? ![0, 3, 6, 9, 12].includes(i) : round > 0 && i % 3 === 1,
      dir: mixed && i % 2 ? -1 : 1,
      crossing: phase + (cycle * i) / count,
      colour: Math.floor(rng() * 4),
    }));
    return {
      walkers,
      fall,
      speed,
      cycle,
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
  // In a crowd, grab the walker closest to the center of the bag.
  let nearest = -1,
    distance = 46;
  for (let i = 0; i < l.walkers.length; i++) {
    const dx = Math.abs(walkerX(l, i, t) - 400);
    if (dx <= distance) {
      nearest = i;
      distance = dx;
    }
  }
  return nearest;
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
