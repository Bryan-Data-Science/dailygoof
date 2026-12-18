import { randomSequence } from '../../platform/daily.ts';
import { flydle } from './meta.ts';

export type Point = { x: number; y: number };
export type Cut = { left: boolean; top: boolean; width: number; height: number };
export const defaults = { size: 48, speed: 130, watch: 3, wait: 3 };
export type Level = {
  cuts: Cut[];
  size: number;
  clock: typeof timing;
  origin: Point;
  velocity: Point;
  catchRadius: number;
  closeRadius: number;
};
export const field = { width: 800, height: 480 };
export const sprite = { width: 48, height: 40 };
export const timing = { track: 3000, catch: 6000, end: 11000 };

// Each row is speed (logical px/sec), catch radius and close radius, all in v1 coordinates.
const difficulty = [
  [106, 82, 155],
  [135, 74, 143],
  [164, 68, 132],
] as const;

// Carve one corner, or opposite corners with a two-cell-wide connecting lane.
// Each rectangle uses whole cells of the 4 by 4 grid.
function rooms(rand: () => number) {
  const choices: Cut[][] = [];
  for (const left of [true, false])
    for (const top of [true, false]) {
      for (const [w, h] of [
        [2, 2],
        [1, 2],
        [2, 1],
        [1, 1],
      ] as const) {
        const corner = { left, top, width: w * 200, height: h * 120 };
        choices.push([corner]);
        if (left && w !== h) choices.push([corner, { ...corner, left: false, top: !top }]);
      }
    }
  return difficulty.map(() => choices.splice(Math.floor(rand() * choices.length), 1)[0]!);
}

export function playable({ x, y }: Point, cuts: Cut[], size = 0) {
  return !cuts.some(
    (c) =>
      (c.left ? x : field.width - x) < c.width + size / 2 &&
      (c.top ? y : field.height - y) < c.height + (size * 5) / 12,
  );
}

export function levels(seed: string, settings = defaults): Level[] {
  const legacy = seed.endsWith(':v1');
  const maps = legacy ? null : rooms(randomSequence(seed + ':rooms'));
  const { size, watch, wait } = legacy ? defaults : settings;
  const clock = {
    track: watch * 1000,
    catch: (watch + wait) * 1000,
    end: (watch + wait + 5) * 1000,
  };
  const rand = randomSequence(seed);
  return difficulty.map(([oldSpeed, catchRadius, closeRadius], i) => {
    const speed = legacy ? oldSpeed : settings.speed + i * 25;
    const cuts = maps?.[i] ?? [];
    const origin = { x: 100 + Math.floor(rand() * 600), y: 80 + Math.floor(rand() * 320) };
    if (!playable(origin, cuts, 84)) {
      origin.x = field.width - origin.x;
      if (!playable(origin, cuts, 84)) {
        origin.x = cuts[0]!.left ? 500 : 300;
        origin.y = 240;
      }
    }
    // Keep enough vertical and horizontal travel for both walls to matter.
    const angle = ((23 + rand() * 44) * Math.PI) / 180;
    const velocity = {
      x: (rand() < 0.5 ? -1 : 1) * Math.cos(angle) * speed,
      y: (rand() < 0.5 ? -1 : 1) * Math.sin(angle) * speed,
    };
    return { origin, velocity, cuts, size, clock, catchRadius, closeRadius };
  });
}

export function reflect(value: number, low: number, high: number) {
  const range = high - low;
  const offset = (((value - low) % (2 * range)) + 2 * range) % (2 * range);
  return low + Math.min(offset, 2 * range - offset);
}

// Sweep the fly center against walls inset by half the sprite. Resolve both
// axes at simultaneous contacts. Recompute from the start at each sample.
function bounce(level: Level, seconds: number) {
  let { x, y } = level.origin;
  let { x: vx, y: vy } = level.velocity;
  const hx = level.size / 2,
    hy = (level.size * 5) / 12;
  const epsilon = 1e-9;
  while (seconds > 0) {
    let tx = ((vx > 0 ? field.width - hx : hx) - x) / vx;
    let ty = ((vy > 0 ? field.height - hy : hy) - y) / vy;
    for (const cut of level.cuts) {
      const sx = cut.left ? 1 : -1,
        sy = cut.top ? 1 : -1;
      const dx = (cut.left ? x : field.width - x) - cut.width - hx;
      const dy = (cut.top ? y : field.height - y) - cut.height - hy;
      const hitX = -dx / (sx * vx),
        hitY = -dy / (sy * vy);
      if (vx * sx < 0 && hitX >= -epsilon && dy + hitX * vy * sy <= epsilon)
        tx = Math.min(tx, hitX);
      if (vy * sy < 0 && hitY >= -epsilon && dx + hitY * vx * sx <= epsilon)
        ty = Math.min(ty, hitY);
    }
    const dt = Math.max(0, Math.min(seconds, tx, ty));
    x += vx * dt;
    y += vy * dt;
    seconds -= dt;
    if (tx <= dt + epsilon) vx = -vx;
    if (ty <= dt + epsilon) vy = -vy;
  }
  return { x, y };
}

// Fold the unbounded trajectory into a rectangle. No simulation step or accumulated error.
export function position(level: Level, ms: number): Point {
  if (level.cuts.length) return bounce(level, ms / 1000);
  const { origin, velocity } = level;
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
export function phase(ms: number, timingOverride = timing) {
  if (ms < timingOverride.track) return 'track';
  if (ms < timingOverride.catch) return 'dark';
  if (ms < timingOverride.end) return 'catch';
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
