import { randomSequence } from '../../platform/daily.ts';

// SVG bun spans y=246…454 and the frank is 252 units long.
export const halfBun = 104,
  halfDog = 126,
  tip = 4;
export const defaults = {
  speed: 1600,
  step: 450,
  wait: 1.8,
  variance: 1,
  window: halfBun + halfDog - tip,
};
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
  if (/:v[12]$/.test(seed)) s = { ...s, speed: 550, step: 240, window: 64 };
  if (seed.endsWith(':v3')) s = { ...s, speed: 1050, step: 350 };
  const top = legacy ? -54 : /:v[23]$/.test(seed) ? skyY : skyY - 130;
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
