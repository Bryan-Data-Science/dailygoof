import { flydle } from './meta.ts';
import { motion, phase, sprite, timing, field, type Point, type Level } from './simulation.ts';
import type { Round } from '../../platform/storage.ts';

// Capsules in fly.svg coordinates, including the eyes, abdomen, resting wings and feet.
// Wing flutters and celebratory poses are cosmetic.
const model = [
  [143, 104, 151, 105, 56],
  [134, 78, 138, 81, 41],
  [185, 75, 190, 85, 34],
  [76, 126, 105, 123, 33],
  [33, 79, 71, 92, 24],
  [73, 38, 93, 81, 24],
  [17, 139, 54, 143, 6],
  [49, 176, 76, 148, 6],
  [134, 182, 116, 151, 6],
  [183, 149, 153, 148, 6],
  [125, 23, 150, 55, 4],
  [196, 23, 175, 52, 4],
] as const;

export function distanceToFly(click: Point, fly: Point, size = sprite.width, left = false) {
  const scale = size / 240;
  const x = ((left ? -1 : 1) * (click.x - fly.x)) / scale + 120,
    y = (click.y - fly.y) / scale + 100;
  let distance = Infinity;
  for (const [a, b, c, d, r] of model) {
    const dx = c - a,
      dy = d - b;
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy)));
    distance = Math.min(distance, Math.hypot(x - a - t * dx, y - b - t * dy) - r);
  }
  return Math.max(0, distance * scale);
}
// Interpolate from the edge of the visible fly to the outer ring. Past the
// ring, decay continuously so near misses still beat wild guesses.
export function points(distance: number | null, edgeDistance = 155) {
  if (distance === null) return 0;
  if (distance <= 0) return flydle.maxPoints;
  if (distance > edgeDistance) return Math.floor(750 * Math.exp((edgeDistance - distance) / 100));
  return Math.floor(flydle.maxPoints - ((flydle.maxPoints - 750) * distance) / edgeDistance);
}
export const symbols = { PERFECT: '🟪', CAUGHT: '🟨', CLOSE: '⬛', MISS: '🟥' };
export interface Result extends Round {
  outcome: keyof typeof symbols;
  click: Point | null;
  elapsed: number;
}
export function evaluate(id: string, level: Level, elapsed: number, click: Point | null): Result {
  if (!click || phase(elapsed, level.clock) !== 'catch')
    return {
      id,
      outcome: 'MISS',
      elapsed: level.clock.end,
      points: 0,
      distance: null,
      click: null,
    };
  const fly = motion(level, elapsed);
  const distance = distanceToFly(click, fly, level.size, fly.left);
  const radius = Math.hypot(fly.x - click.x, fly.y - click.y);
  const outcome =
    distance === 0
      ? 'PERFECT'
      : radius <= level.catchRadius
        ? 'CAUGHT'
        : radius <= level.closeRadius
          ? 'CLOSE'
          : 'MISS';
  return {
    id,
    elapsed,
    click,
    outcome,
    points: points(distance, distance + (level.closeRadius - radius)),
    distance,
  };
}
export function validResult(value: Round): value is Result {
  const { outcome, elapsed, click, distance } = value as Result;
  return (
    Object.hasOwn(symbols, outcome) &&
    Number.isFinite(elapsed) &&
    (click === null
      ? elapsed === timing.end && distance === null && outcome === 'MISS' && value.points === 0
      : !!click &&
        Number.isFinite(click.x) &&
        Number.isFinite(click.y) &&
        click.x >= 0 &&
        click.y >= 0 &&
        click.x <= field.width &&
        click.y <= field.height &&
        phase(elapsed) === 'catch' &&
        distance !== null)
  );
}
export const distanceText = (r: Result) =>
  r.distance === null
    ? 'No attempt'
    : r.distance > 0 && r.distance < 0.05
      ? '<0.1 px'
      : r.distance.toFixed(1) + ' px';
