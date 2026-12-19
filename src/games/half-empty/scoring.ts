import type { Round } from '../../platform/storage.ts';
import { poured, type Level } from './simulation.ts';

export const symbols = { PERFECT: '🟪', SHORT: '🟦', OVER: '🟧', SPILL: '🟥', MISS: '⬛' };
export type Result = Round & { outcome: keyof typeof symbols; amount: number; capacity: number };
export function percent(r: Result) {
  return Math.round((1000 * r.amount) / r.capacity) / 10;
}
export function evaluate(id: string, l: Level, t: number, release: true | null): Result {
  const { capacity } = l.cup;
  const amount = poured(l, t);
  // Use the same precision for the displayed fill and the perfect band.
  const error = Math.abs(Math.round((1000 * amount) / capacity) - 500);
  const outcome = !release
    ? 'MISS'
    : t >= l.clock.end
      ? 'SPILL'
      : error <= 10
        ? 'PERFECT'
        : amount < capacity / 2
          ? 'SHORT'
          : 'OVER';
  const points =
    outcome === 'MISS' || outcome === 'SPILL'
      ? 0
      : Math.round(1000 * Math.min(1, (500 - error) / 490));
  return { id, outcome, amount, capacity, distance: error / 10, points };
}
export function validResult(r: Round): r is Result {
  const v = r as Result;
  return (
    Object.hasOwn(symbols, v.outcome) &&
    Number.isFinite(v.capacity) &&
    v.capacity > 0 &&
    Number.isFinite(v.amount) &&
    v.amount >= 0 &&
    v.amount <= v.capacity
  );
}
export function fillText(r: Result) {
  if (r.outcome === 'MISS') return 'Stopped';
  return percent(r) + '%';
}
