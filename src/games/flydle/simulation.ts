import { randomSequence } from '../../platform/daily.ts';
import { flydle } from './meta.ts';

export type Point = { x: number; y: number };
export type Level = { origin: Point; velocity: Point; catchRadius: number; closeRadius: number };
export const field = { width: 800, height: 480 };
export const sprite = { width: 48, height: 40 };
export const timing = { track: 3000, catch: 6000, end: 11000 };

// Each row is speed (logical px/sec), catch radius and close radius, all in v1 coordinates.
const difficulty = [
  [106, 82, 155],
  [135, 74, 143],
  [164, 68, 132],
] as const;

export function levels(seed: string): Level[] {
  const rand = randomSequence(seed);
  return difficulty.map(([speed, catchRadius, closeRadius]) => {
    const origin = { x: 100 + Math.floor(rand() * 600), y: 80 + Math.floor(rand() * 320) };
    // Keep enough vertical and horizontal travel for both walls to matter.
    const angle = ((23 + rand() * 44) * Math.PI) / 180;
    const velocity = {
      x: (rand() < 0.5 ? -1 : 1) * Math.cos(angle) * speed,
      y: (rand() < 0.5 ? -1 : 1) * Math.sin(angle) * speed,
    };
    return { origin, velocity, catchRadius, closeRadius };
  });
}

export function reflect(value: number, low: number, high: number) {
  const range = high - low;
  const offset = (((value - low) % (2 * range)) + 2 * range) % (2 * range);
  return low + Math.min(offset, 2 * range - offset);
}

// Fold the unbounded trajectory into a rectangle. No simulation step or accumulated error.
export function position({ origin, velocity }: Level, ms: number): Point {
  return {
    x: reflect(
      origin.x + (velocity.x * ms) / 1000,
      sprite.width / 2,
      field.width - sprite.width / 2,
    ),
    y: reflect(
      origin.y + (velocity.y * ms) / 1000,
      sprite.height / 2,
      field.height - sprite.height / 2,
    ),
  };
}
export function phase(ms: number) {
  if (ms < timing.track) return 'track';
  if (ms < timing.catch) return 'dark';
  if (ms < timing.end) return 'catch';
  return 'timeout';
}

export function mapInput(
  client: Point,
  bounds: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
): Point | null {
  const x = ((client.x - bounds.left) * field.width) / bounds.width;
  const y = ((client.y - bounds.top) * field.height) / bounds.height;
  return x >= 0 && x <= field.width && y >= 0 && y <= field.height ? { x, y } : null;
}

export const maxTotal = flydle.maxPoints * flydle.rounds;
