import type { Round } from '../../platform/storage.ts';
import type { Level, Shot } from './simulation.ts';
export function evaluate(id: string, _l: Level, _elapsed: number, s: Shot | null) {
  return {
    id,
    points: s?.scored ? 1000 : 0,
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
    r.points === (['BANK', 'IN', 'SWISH'].includes(v.outcome) ? 1000 : 0) &&
    Number.isInteger(v.degrees) &&
    v.degrees >= 0 &&
    v.degrees <= 78 &&
    Number.isInteger(v.percent) &&
    v.percent >= 0 &&
    v.percent <= 100
  );
}
export function recap(r: Result) {
  return r.degrees ? r.degrees + '° · ' + r.percent + '%' : 'No shot';
}
