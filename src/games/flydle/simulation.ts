import { randomSequence } from '../../platform/daily.ts';
import { flydle } from './meta.ts';

export type Point = { x: number; y: number };
export type Cut = {
  left: boolean;
  top: boolean;
  width: number;
  height: number;
  diagonal?: boolean;
};
const classic = { size: 48, speed: 130, watch: 3, wait: 3 };
export const defaults = { ...classic, size: 75, speed: 260 };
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

// Each v3 room removes four tile equivalents. Opposite corners leave
// an open center lane even with the largest practice sprite.
function angledRooms(rand: () => number) {
  const choices: Cut[][] = [];
  for (const left of [true, false])
    for (const top of [true, false]) {
      const slope = { left, top, width: 400, height: 240, diagonal: true };
      for (const [width, height] of [
        [200, 240],
        [400, 120],
      ] as const) {
        choices.push([slope, { left: !left, top: !top, width, height }]);
      }
      if (left) choices.push([slope, { ...slope, left: false, top: !top }]);
      choices.push([
        { ...slope, width: 400, height: 360 },
        { left: !left, top: !top, width: 200, height: 120 },
      ]);
    }
  return difficulty.map(() => choices.splice(Math.floor(rand() * choices.length), 1)[0]!);
}

// V4 removes 1, 2–4, then 5–7 tile equivalents. Only one in four
// final rooms has a slope. Keep the corners opposite with a clear lane.
function progressiveRooms(rand: () => number): Cut[][] {
  function corner(w: number, h: number): Cut {
    return { left: rand() < 0.5, top: rand() < 0.5, width: 200 * w, height: 120 * h };
  }
  function opposite(c: Cut, w: number, h: number): Cut {
    return { left: !c.left, top: !c.top, width: 200 * w, height: 120 * h };
  }
  const easy = corner(1, 1);
  const medium = rand() < 0.5 ? corner(1, 2) : corner(2, 1);
  const extra = Math.floor(rand() * 3);
  const hard = corner(2, 2);
  const variant = Math.floor(rand() * 4);
  const final =
    variant === 0
      ? [{ ...hard, diagonal: true, height: 360 }, opposite(hard, 1, 2)]
      : [hard, opposite(hard, 1, variant)];
  const middle = [medium];
  if (extra)
    middle.push(
      extra === 1
        ? opposite(medium, 1, 1)
        : opposite(medium, medium.width / 200, medium.height / 120),
    );
  return [[easy], middle, final];
}

export function playable({ x, y }: Point, cuts: Cut[], size = 0) {
  return !cuts.some((c) => {
    const u = (c.left ? x : field.width - x) - size / 2;
    const v = (c.top ? y : field.height - y) - (size * 5) / 12;
    return c.diagonal ? u / c.width + v / c.height < 1 : u < c.width && v < c.height;
  });
}

export function levels(seed: string, settings?: typeof defaults): Level[] {
  const legacy = seed.endsWith(':v1');
  const v2 = seed.endsWith(':v2');
  const v3 = seed.endsWith(':v3');
  const generate = v2 ? rooms : v3 ? angledRooms : progressiveRooms;
  const maps = legacy ? null : generate(randomSequence(seed + ':rooms'));
  const {
    size,
    watch,
    wait,
    speed: baseSpeed,
  } = legacy ? classic : (settings ?? (v2 ? classic : defaults));
  const clock = {
    track: watch * 1000,
    catch: (watch + wait) * 1000,
    end: (watch + wait + 5) * 1000,
  };
  const rand = randomSequence(seed);
  return difficulty.map(([oldSpeed, catchRadius, closeRadius], i) => {
    const speed = legacy ? oldSpeed : baseSpeed + i * (v2 ? 25 : 50);
    const cuts = maps?.[i] ?? [];
    const origin = { x: 100 + Math.floor(rand() * 600), y: 80 + Math.floor(rand() * 320) };
    if (!playable(origin, cuts, v2 ? 84 : 85)) {
      origin.x = field.width - origin.x;
      if (!playable(origin, cuts, v2 ? 84 : 85)) {
        origin.x = !v3 ? (cuts[0]!.left ? 500 : 300) : 400;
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
    let tx = vx === 0 ? Infinity : ((vx > 0 ? field.width - hx : hx) - x) / vx;
    let ty = vy === 0 ? Infinity : ((vy > 0 ? field.height - hy : hy) - y) / vy;
    let slope = Infinity,
      nx = 0,
      ny = 0;
    for (const cut of level.cuts) {
      const sx = cut.left ? 1 : -1,
        sy = cut.top ? 1 : -1;
      const dx = (cut.left ? x : field.width - x) - cut.width - hx;
      const dy = (cut.top ? y : field.height - y) - cut.height - hy;
      if (cut.diagonal) {
        // Inward normal of the sloped edge. Test the nearest sprite corner.
        const a = sx * cut.height,
          b = sy * cut.width;
        const approach = a * vx + b * vy;
        if (approach < -epsilon) {
          const hit = -(dx * cut.height + dy * cut.width + cut.width * cut.height) / approach;
          if (hit >= -epsilon && hit < slope) {
            slope = hit;
            nx = a;
            ny = b;
          }
        }
        continue;
      }
      const hitX = -dx / (sx * vx),
        hitY = -dy / (sy * vy);
      if (vx * sx < 0 && hitX >= -epsilon && dy + hitX * vy * sy <= epsilon)
        tx = Math.min(tx, hitX);
      if (vy * sy < 0 && hitY >= -epsilon && dx + hitY * vx * sx <= epsilon)
        ty = Math.min(ty, hitY);
    }
    const dt = Math.max(0, Math.min(seconds, tx, ty, slope));
    x += vx * dt;
    y += vy * dt;
    seconds -= dt;
    if (slope <= dt + epsilon) {
      if (Math.min(tx, ty) <= dt + epsilon) {
        vx = -vx;
        vy = -vy;
      } else {
        const factor = (2 * (vx * nx + vy * ny)) / (nx * nx + ny * ny);
        vx -= factor * nx;
        vy -= factor * ny;
      }
      continue;
    }
    if (tx <= dt + epsilon) vx = -vx;
    if (ty <= dt + epsilon) vy = -vy;
  }
  return { x, y, left: vx < 0 };
}

// Fold the unbounded trajectory into a rectangle. No simulation step or accumulated error.
export function motion(level: Level, ms: number) {
  if (level.cuts.length) return bounce(level, ms / 1000);
  const { origin, velocity } = level;
  return {
    left: false, // Original rectangular challenges always faced right.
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
export function position(level: Level, ms: number): Point {
  const { x, y } = motion(level, ms);
  return { x, y };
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
