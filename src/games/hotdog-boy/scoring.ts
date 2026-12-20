import { height, bunY, halfBun, type Level } from './simulation.ts';
import type { Round } from '../../platform/storage.ts';
export const symbols = { PERFECT: '🟪', CAUGHT: '🟨', SAVED: '⬛', DROPPED: '🟥' };
export type Result = Round & {
  outcome: keyof typeof symbols;
  offset: number | null;
  elapsed: number;
};
export function evaluate(id: string, l: Level, t: number, tap: true | null): Result {
  const tapped = tap && t < l.clock.end;
  const offset = tapped ? Math.round(t - l.center) : null;
  const distance = tapped ? Math.abs(height(l, t) - bunY) : null;
  const error = tapped && t >= l.entry ? distance! / l.window : Infinity;
  const outcome =
    error <= Math.min(0.2, 18 / l.window)
      ? 'PERFECT'
      : error <= Math.min(0.6, halfBun / l.window)
        ? 'CAUGHT'
        : error < 1
          ? 'SAVED'
          : 'DROPPED';
  const points =
    outcome === 'PERFECT'
      ? 1000
      : outcome === 'DROPPED'
        ? 0
        : Math.max(1, Math.round(1000 * (1 - error)));
  return { id, distance, offset, elapsed: tapped ? t : l.clock.end, outcome, points };
}
export function validResult(r: Round): r is Result {
  const v = r as Result;
  return (
    Object.hasOwn(symbols, v.outcome) &&
    Number.isFinite(v.elapsed) &&
    v.elapsed >= 0 &&
    (v.offset === null || Number.isInteger(v.offset)) &&
    (v.outcome === 'DROPPED' ? v.points === 0 : v.points > 0)
  );
}
export function timingText(r: Result) {
  return r.offset === null
    ? 'No tap'
    : r.offset === 0
      ? 'On time'
      : Math.abs(r.offset) + ' ms ' + (r.offset < 0 ? 'early' : 'late');
}
