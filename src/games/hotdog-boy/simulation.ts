import { randomSequence } from '../../platform/daily.ts';

export const defaults = { speed: 550, step: 240, wait: 1.8, variance: 1, window: 64 };
export const squeeze = 480,
  launch = 350,
  exit = squeeze + launch;
export const bunY = 350,
  skyY = -132,
  groundY = 632;
const gravity = 480;
export function levels(seed: string, s = defaults) {
  const random = randomSequence(seed);
  // Preserve the original travel distance for daily sessions already in progress.
  const legacy = seed.endsWith(':v1');
  const top = legacy ? -54 : skyY;
  return [0.2, 0.75, 1.45].map((range, i) => {
    const speed = s.speed + i * s.step;
    const delay =
      1000 * (s.wait + (2 * random() - 1) * Math.min(s.wait - 0.15, range * s.variance));
    const entry = exit + Math.round(delay);
    const reach = (y: number) =>
      entry + (1000 * (Math.sqrt(speed * speed + 2 * gravity * (y - top)) - speed)) / gravity;
    return {
      top,
      speed,
      entry,
      center: reach(bunY),
      window: s.window,
      clock: { end: Math.ceil(reach(legacy ? 542 : groundY)) },
    };
  });
}
export type Level = ReturnType<typeof levels>[number];
export function height(l: Level, t: number) {
  if (t < squeeze) return bunY;
  if (t < exit) {
    const u = (t - squeeze) / launch;
    return bunY + (l.top - bunY) * (1.18 * u - 0.18 * u * u);
  }
  if (t < l.entry) return l.top;
  const seconds = (t - l.entry) / 1000;
  return l.top + l.speed * seconds + (gravity * seconds * seconds) / 2;
}
