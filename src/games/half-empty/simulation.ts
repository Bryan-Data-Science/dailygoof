import { randomSequence } from '../../platform/daily.ts';

export const defaults = { flow: 100 };
export const classics = ['Cylinder', 'Party cup', 'Pint glass'] as const;
export const fountain = ['Fountain', 'Double ridge'] as const;
export const wild = ['Hourglass', 'Pear', 'Diamond', 'Beehive', 'Flask', 'Ripple'] as const;
type Shape = (typeof classics)[number] | (typeof fountain)[number] | (typeof wild)[number];
export const cupHeight = 254;
export const lift = 340,
  flight = 160,
  firstDrop = lift + flight;

// Inside radius in scene units, from the base (0) to the rim (1).
const standard = { slope: 1, step: 1, ridge: 0.34, low: 0.28, high: 0.68, waist: 0, flare: 0 };
function profile(shape: Shape, h: number, v: typeof standard) {
  const x = 2 * h - 1;
  const step = (at: number) => Math.min(1, Math.max(0, (h - at) / 0.03));
  switch (shape) {
    case 'Cylinder':
      return 82 + v.flare * (h - 0.5);
    case 'Party cup':
      return 64 + 34 * v.slope * h;
    case 'Pint glass':
      return 74 + v.slope * (14 * h + 5 * h ** 4);
    case 'Fountain':
      return 56 + 13 * v.slope * h + 37 * v.step * step(v.ridge);
    case 'Double ridge':
      return 53 + 10 * v.slope * h + v.step * (24 * step(v.low) + 23 * step(v.high));
    case 'Hourglass':
      return 35 + 69 * Math.sin(Math.PI * (h - 0.42 - v.waist)) ** 2;
    case 'Pear':
      return 46 + 66 * Math.sin(Math.PI * (h ** (0.58 + v.waist * 2) + 0.06));
    case 'Diamond':
      return 111 - (64 * Math.abs(h - 0.66 - v.waist)) / (0.66 + v.waist);
    case 'Beehive':
      return 50 + 56 * Math.sqrt(1 - h ** (2 + v.waist * 6));
    case 'Flask':
      return 45 + 68 * Math.max(0, 1 - h / (0.72 + v.waist));
    case 'Ripple':
      return 70 + 22 * Math.cos(6 * Math.PI * (h + v.waist)) + 17 * v.slope * x;
  }
}
export function vessel(shape: Shape, v = standard) {
  const radius = Array.from({ length: cupHeight + 1 }, (_, i) => profile(shape, i / cupHeight, v));
  const volume = [0];
  // Each segment of the drawn outline is a circular frustum.
  for (let i = 1; i <= cupHeight; i++) {
    const a = radius[i - 1]!,
      b = radius[i]!;
    volume.push(volume[i - 1]! + (Math.PI * (a * a + a * b + b * b)) / 3);
  }
  const ridges =
    shape === 'Fountain'
      ? [v.ridge, v.ridge + 0.03]
      : shape === 'Double ridge'
        ? [v.low, v.low + 0.03, v.high, v.high + 0.03]
        : shape === 'Party cup'
          ? [0.78, 0.83, 0.88].map((r) => r + v.waist * 0.72)
          : [];
  return { shape, ridges, radius, volume, capacity: volume[cupHeight]! };
}
export type Cup = ReturnType<typeof vessel>;
export function levels(seed: string, settings = defaults) {
  const random = randomSequence(seed);
  return [classics, fountain, wild].map((choices, i) => {
    const shape = choices[Math.floor(random() * choices.length)]!;
    const variation = randomSequence(seed + ':profile:' + i);
    const cup = vessel(
      shape,
      /:v[12](?:$|:)/.test(seed)
        ? standard
        : {
            slope: 0.75 + variation() * 0.5,
            step: 0.8 + variation() * 0.4,
            ridge: 0.25 + variation() * 0.15,
            low: 0.21 + variation() * 0.14,
            high: 0.56 + variation() * 0.22,
            waist: (variation() - 0.5) * 0.19,
            flare: variation() * 13 - 4,
          },
    );
    const baseDuration = Math.round(4300 - 580 * i + 1200 * random());
    const duration = Math.round((baseDuration * 100) / settings.flow);
    return { cup, duration, clock: { end: firstDrop + duration } };
  });
}
export type Level = ReturnType<typeof levels>[number];
export function poured(level: Level, t: number) {
  const u = Math.min(1, Math.max(0, (t - firstDrop) / level.duration));
  return level.cup.capacity * u * (1.2 - 0.2 * u);
}
export function fillHeight(cup: Cup, amount: number) {
  if (amount <= 0) return 0;
  const i = cup.volume.findIndex((v) => v >= amount);
  if (i < 0) return cupHeight;
  const base = cup.volume[i - 1]!;
  return i - 1 + (amount - base) / (cup.volume[i]! - base);
}
