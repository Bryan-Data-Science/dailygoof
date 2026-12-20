import type { Round } from '../../platform/storage.ts';
import { wolves, type Level, type Shot } from './simulation.ts';
export function tally(level: Level, shots: Shot[]) {
  let reward = 0,
    hits = 0,
    innocents = 0;
  for (const shot of shots) {
    if (shot.index < 0) continue;
    const target = level.targets[shot.index]!;
    if (target.kind === 'wolf') {
      hits++;
      reward += target.value ?? 100;
    } else innocents++;
  }
  return { hits, innocents, reward, points: Math.max(0, reward - innocents * 100) };
}
export function evaluate(id: string, level: Level, _time: number, shots: Shot[] | null) {
  const result = tally(level, shots ?? []);
  const outcome = !shots
    ? 'MISS'
    : result.hits === wolves && !result.innocents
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
  const reward = v.reward ?? v.hits * 100;
  return (
    Number.isInteger(v.hits) &&
    v.hits >= 0 &&
    v.hits <= wolves &&
    Number.isInteger(v.innocents) &&
    v.innocents >= 0 &&
    v.innocents <= 8 &&
    reward >= v.hits * 100 &&
    reward <= Math.min(1500, v.hits * 200) &&
    reward % 50 === 0 &&
    v.points === Math.max(0, reward - v.innocents * 100) &&
    ['MISS', 'PERFECT', 'PENALTY', 'CLEAN'].includes(v.outcome)
  );
}
export function recap(r: Result) {
  return r.hits + '/' + wolves + ' wolves' + (r.innocents ? ' · −' + 100 * r.innocents : '');
}
