import type { Round } from '../../platform/storage.ts';
import { wolves, type Level, type Shot } from './simulation.ts';
export function tally(level: Level, shots: Shot[]) {
  let hits = 0,
    innocents = 0;
  for (const shot of shots) {
    if (shot.index < 0) continue;
    if (level.targets[shot.index]!.kind === 'wolf') hits++;
    else innocents++;
  }
  return { hits, innocents, points: Math.max(0, hits - innocents) * 100 };
}
export function evaluate(id: string, level: Level, _time: number, shots: Shot[] | null) {
  const result = tally(level, shots ?? []);
  const outcome = !shots
    ? 'MISS'
    : result.points === 1000
      ? 'PERFECT'
      : result.innocents
        ? 'PENALTY'
        : result.hits
          ? 'CLEAN'
          : 'MISS';
  return { id, ...result, outcome, distance: null };
}
export type Result = ReturnType<typeof evaluate>;
export function validResult(r: Round): r is Result {
  const v = r as Result;
  return (
    Number.isInteger(v.hits) &&
    v.hits >= 0 &&
    v.hits <= wolves &&
    Number.isInteger(v.innocents) &&
    v.innocents >= 0 &&
    v.innocents <= 8 &&
    v.points === Math.max(0, v.hits - v.innocents) * 100 &&
    ['MISS', 'PERFECT', 'PENALTY', 'CLEAN'].includes(v.outcome)
  );
}
export function recap(r: Result) {
  return r.hits + '/' + wolves + ' wolves' + (r.innocents ? ' · −' + 100 * r.innocents : '');
}
