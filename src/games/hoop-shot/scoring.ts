import type { Round } from '../../platform/storage.ts';
import type { Level, Shot } from './simulation.ts';
function points(outcome: string, id: string) {
  if (id.includes(':v1:') && ['IN', 'BANK', 'SWISH'].includes(outcome)) return 1000;
  return outcome === 'SWISH' ? 1000 : outcome === 'BANK' ? 750 : outcome === 'IN' ? 500 : 0;
}
export function evaluate(id: string, _l: Level, _elapsed: number, s: Shot | null) {
  return {
    id,
    points: points(s?.outcome ?? 'MISS', id),
    outcome: s?.outcome ?? 'MISS',
    distance: null,
    degrees: s ? Math.round(s.angle) : 0,
    percent: s ? Math.round(100 * s.strength) : 0,
  };
}
export type Result = ReturnType<typeof evaluate>;
export function validResult(r: Round): r is Result {
  const v = r as Result;
  return (
    ['MISS', 'SHORT', 'LONG', 'RIM', 'BANK', 'IN', 'SWISH'].includes(v.outcome) &&
    r.points === points(v.outcome, r.id) &&
    Number.isInteger(v.degrees) &&
    v.degrees >= 0 &&
    v.degrees <= 90 &&
    Number.isInteger(v.percent) &&
    v.percent >= 0 &&
    v.percent <= 100
  );
}
export function recap(r: Result) {
  return r.degrees ? r.degrees + '° · ' + r.percent + '%' : 'No shot';
}
