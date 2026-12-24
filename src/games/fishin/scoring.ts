import type { Round } from '../../platform/storage.ts';
import type { Level, Catch } from './simulation.ts';
function value(depth: number, gold: boolean, legacy = false) {
  if (!depth) return 0;
  return legacy ? (50 + depth * 5) * (gold ? 3 : 1) : depth * 10 * (gold ? 2 : 1);
}
export function evaluate(id: string, l: Level, _elapsed: number, c: Catch | null) {
  const sting = c?.fish.motion === 'jelly';
  const depth = c && !sting ? (c.fish.row + 1) * 10 : 0;
  const gold = c?.fish.gold ?? false;
  return {
    id,
    depth,
    gold,
    points: value(depth, gold, l.legacy),
    outcome: sting ? 'STUNG' : gold ? 'GOLD' : depth ? 'CAUGHT' : 'MISS',
    distance: null,
  };
}
export type Result = ReturnType<typeof evaluate>;
export function validResult(r: Round): r is Result {
  const { depth, gold } = r as Result;
  return (
    [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].includes(depth) &&
    typeof gold === 'boolean' &&
    (!gold || depth > 0) &&
    (r.points === value(depth, gold) || (depth <= 80 && r.points === value(depth, gold, true))) &&
    (r.outcome === (gold ? 'GOLD' : depth ? 'CAUGHT' : 'MISS') || (!depth && r.outcome === 'STUNG'))
  );
}
export function recap(r: Result) {
  return r.depth
    ? r.depth + ' m' + (r.gold ? (r.points === value(r.depth, true) ? ' ×2' : ' ×3') : '')
    : r.outcome === 'STUNG'
      ? 'Stung'
      : 'No bite';
}
