import { randomSequence } from '../../platform/daily.ts';

export const defaults = { range: 210 };
export const origin = { x: 101, y: 401 };
export const radius = 21,
  rim = 46,
  board = 65,
  gravity = 755;
export const step = 1000 / 240;
export const cancelRadius = 18;
export type Level = { x: number; y: number; range: number; clock: { end: number } };
export function levels(seed: string, s = defaults): Level[] {
  const random = randomSequence(seed);
  let lastY = 0;
  // Spread the same playable distance range across ten shots in the daily modes.
  const count = seed.endsWith(':series') ? 10 : 5;
  return Array.from({ length: count }, (_, index) => {
    const i = (index * 4) / (count - 1);
    const x = 505 + 36 * i + Math.round(32 * random());
    const baseline = 305 - i * 21;
    let y = baseline - Math.round(67 * random());
    // Make the change in elevation noticeable even on narrow screens.
    if (Math.abs(y - lastY) < 12) y += y > baseline - 34 ? -24 : 24;
    lastY = y;
    return { x, y, range: s.range, clock: { end: 10200 } };
  });
}
export const clampAngle = (angle: number) => Math.min(90, Math.max(0, angle));
export function gesture(start: Sample, end: Sample, range: number) {
  const dx = Math.abs(end.x - start.x),
    dy = Math.abs(end.y - start.y);
  const distance = Math.hypot(dx, dy);
  return {
    angle: (Math.atan2(dy, dx) * 180) / Math.PI,
    strength: Math.min(1, Math.max(0, (distance - cancelRadius) / (range - cancelRadius))),
  };
}
export function velocity(angle: number, strength: number) {
  const v = 320 + strength * 600;
  const theta = (angle * Math.PI) / 180;
  return { vx: v * Math.cos(theta), vy: -v * Math.sin(theta) };
}
export type Sample = { x: number; y: number };
export function throwBall(l: Level, angle: number, strength: number) {
  let { vx, vy } = velocity(angle, strength);
  let x: number = origin.x,
    y: number = origin.y;
  let bank = false,
    scored = false,
    rimmed = false;
  const audio: number[] = [];
  const path: Sample[] = [origin];
  const dt = step / 1000;
  const wall = l.x + board;
  let crossing: number | undefined;
  let madeAt: number | undefined;
  let bounced = false;
  // Integrate at a fixed rate so fast throws cannot tunnel through the hoop.
  for (let i = 1; ; i++) {
    const prevX = x,
      prevY = y;
    x += vx * dt;
    y += vy * dt + (gravity * dt * dt) / 2;
    vy += gravity * dt;
    if (!scored) {
      if (
        y > l.y - 118 - radius &&
        y < l.y + 24 + radius &&
        vx > 0 &&
        prevX <= wall - radius &&
        x >= wall - radius
      ) {
        x = wall - radius;
        vx *= -0.69;
        bank = true;
        audio.push(i);
      }
      for (const side of [-1, 1]) {
        const dx = x - (l.x + rim * side),
          dy = y - l.y;
        const d = Math.hypot(dx, dy);
        const approach = (vx * dx + vy * dy) / d;
        // A perfectly balanced contact can otherwise bounce in place forever.
        // After repeated tiny rebounds let the ball roll off toward the nearer side.
        if (d < radius + 3 && approach < 0) {
          rimmed = true;
          audio.push(i);
          x += ((radius + 3 - d) * dx) / d;
          y += ((radius + 3 - d) * dy) / d;
          vx -= (1.63 * approach * dx) / d;
          vy -= (1.63 * approach * dy) / d;
          if (Math.abs(vx) < 6 && Math.abs(vy) < 10) vx = dx < 0 ? -12 : 12;
        }
      }
      if (prevY < l.y && y >= l.y) {
        crossing = x - l.x;
        if (Math.abs(crossing) <= rim - radius - 2) {
          scored = true;
          madeAt = i;
          vx *= 0.26;
          vy *= 0.64;
        }
      }
    } else if (y < l.y + 70) {
      vx += (l.x - x) * 16 * dt;
      x = Math.max(l.x - 29, Math.min(l.x + 29, x));
    }
    if (y >= 463 - radius) {
      y = 463 - radius;
      if (bounced) {
        path.push({ x, y });
        break;
      }
      vy *= -0.42;
      vx *= 0.75;
      bounced = true;
      audio.push(i);
      // A ball that has already touched the ground cannot score.
      if (!scored) {
        path.push({ x, y });
        break;
      }
    }
    path.push({ x, y });
    if (madeAt !== undefined && i - madeAt > 150) break;
  }
  const outcome = scored
    ? rimmed
      ? 'IN'
      : bank
        ? 'BANK'
        : 'SWISH'
    : rimmed
      ? 'RIM'
      : bank || (crossing !== undefined && crossing > 0)
        ? 'LONG'
        : 'SHORT';
  return {
    path,
    audio,
    madeAt,
    outcome,
    scored,
    angle,
    strength,
    duration: (path.length - 1) * step,
  };
}
export type Shot = ReturnType<typeof throwBall>;
export function newAim() {
  return { angle: 54, strength: 0, shot: null as Shot | null };
}
export type Aim = ReturnType<typeof newAim>;
