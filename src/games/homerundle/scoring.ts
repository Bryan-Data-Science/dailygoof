import type { Round } from '../../platform/storage.ts';
import { ballAt, inWindow, type Pitch, type Point } from './simulation.ts';
import { homerundle } from './meta.ts';

export const fence = 350;
export const labels = { home: 'Home run!', hit: 'Fair hit', foul: 'Foul · Retry', miss: 'Miss' };
export interface Result extends Round {
  outcome: keyof typeof labels;
  distance: number;
  offset: number | null;
  angle: number;
}

function award(distance: number) {
  return distance >= fence ? homerundle.maxPoints : 250 + distance;
}
export function validResult(round: Round): round is Result {
  const r = round as Result;
  return (
    Object.hasOwn(labels, r.outcome) &&
    Number.isInteger(r.distance) &&
    r.distance !== null &&
    r.distance >= 0 &&
    r.distance <= 500 &&
    Number.isFinite(r.angle) &&
    (r.offset === null || Number.isFinite(r.offset)) &&
    (r.outcome === 'miss' || r.outcome === 'foul'
      ? r.points === 0 && r.distance === 0
      : r.distance > 0 &&
        (r.points === award(r.distance) ||
          (/:v[12]:/.test(r.id) && r.points === r.distance * (r.distance >= fence ? 10 : 1))) &&
        (r.outcome === 'home') === r.distance >= fence)
  );
}

// The angle combines pulling an early swing, slicing a late one and off-center
// contact. The 90-degree fair sector runs between the two foul lines.
export function score(id: string, pitch: Pitch, elapsed: number, aim: Point | null): Result {
  const offset = aim ? Math.round(elapsed - pitch.flight) : null;
  const miss: Result = { id, offset, angle: 0, points: 0, outcome: 'miss', distance: 0 };
  const timing = (elapsed - pitch.flight) / pitch.settings.window;
  if (!aim || !inWindow(pitch, elapsed)) return miss;
  const ball = ballAt(pitch, elapsed);
  const reach = pitch.settings.radius + 16;
  const dx = (ball.x - aim.x) / reach,
    dy = (ball.y - aim.y) / reach;
  const error = Math.hypot(dx, dy);
  if (error > 1) return miss;
  const angle = timing * 49 + dx * 50;
  if (Math.abs(angle) > 45) return { ...miss, angle, outcome: 'foul' };
  const quality = (1 - timing * timing) * (1 - error * error);
  const distance = Math.round(20 + (500 - 20) * quality);
  const home = distance >= fence;
  return {
    id,
    offset,
    angle,
    outcome: home ? 'home' : 'hit',
    distance,
    points: award(distance),
  };
}
export function summary(rounds: Result[]) {
  return {
    homes: rounds.filter((r) => r.outcome === 'home').length,
    longest: Math.max(0, ...rounds.map((r) => r.distance)),
  };
}

export function swingTiming(r: Result) {
  if (r.offset === null) return 'No swing';
  const timing =
    r.offset === 0 ? 'On time' : Math.abs(r.offset) + ' ms ' + (r.offset < 0 ? 'early' : 'late');
  return timing;
}
