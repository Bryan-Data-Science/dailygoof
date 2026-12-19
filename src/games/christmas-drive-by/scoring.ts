import type { Round } from '../../platform/storage.ts';
import { count, type Level, type Drop } from './simulation.ts';
export function deliveries(drops: Drop[], t: number) {
  return drops.filter((d) => d.hit && d.land <= t).length;
}
function rating(n: number) {
  return n === count ? 'PERFECT' : n === 0 ? 'MISS' : 'SENT';
}
export function evaluate(id: string, _level: Level, t: number, drops: Drop[] | null) {
  const hits = deliveries(drops ?? [], t);
  return { id, hits, outcome: rating(hits), points: hits * 100, distance: null };
}
export type Result = ReturnType<typeof evaluate>;
export function validResult(r: Round): r is Result {
  const { hits } = r as Result;
  return (
    Number.isInteger(hits) &&
    hits >= 0 &&
    hits <= count &&
    r.points === 100 * hits &&
    r.outcome === rating(hits)
  );
}
export function recap(r: Result) {
  return r.hits + '/' + count + ' delivered';
}
