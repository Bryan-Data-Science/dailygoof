import type { Round } from '../../platform/storage.ts';
import { glass, poured, type Level } from './simulation.ts';

export const symbols = { PERFECT: '🟪', SHORT: '🟦', OVER: '🟧', SPILL: '🟥', MISS: '⬛' };
export type Result = Round & { outcome: keyof typeof symbols; amount: number; total: number };
// Judge and display the same split, to the nearest tenth of a percent.
function tenths(amount: number, total: number) {
  return Math.round((1000 * amount) / total);
}
export function shares(r: Result) {
  const part = tenths(r.amount, r.total);
  return { pitcher: (1000 - part) / 10, cup: part / 10 };
}
export function evaluate(id: string, l: Level, t: number, release: true | null): Result {
  const { total } = l;
  const amount = poured(l, t);
  const error = Math.abs(tenths(amount, total) - 500);
  const outcome = !release
    ? 'MISS'
    : t >= l.clock.end
      ? 'SPILL'
      : error <= 10
        ? 'PERFECT'
        : amount < total / 2
          ? 'SHORT'
          : 'OVER';
  const points =
    outcome === 'MISS' || outcome === 'SPILL'
      ? 0
      : Math.round(1000 * Math.min(1, (500 - error) / 490));
  return { id, outcome, amount, total, distance: Math.abs(total / 2 - amount), points };
}
export function validResult(r: Round): r is Result {
  const v = r as Result;
  return (
    Object.hasOwn(symbols, v.outcome) &&
    Number.isInteger(v.total) &&
    v.total > 0 &&
    v.total <= 2 * glass.capacity &&
    Number.isFinite(v.amount) &&
    v.amount >= 0 &&
    v.amount <= Math.min(glass.capacity, v.total)
  );
}
export function split(r: Result) {
  if (r.outcome === 'SPILL') return 'Overflow';
  if (r.outcome === 'MISS') return 'Stopped';
  const { pitcher, cup } = shares(r);
  return pitcher + ' / ' + cup;
}
