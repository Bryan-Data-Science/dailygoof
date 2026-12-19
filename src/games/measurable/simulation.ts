import { randomSequence } from '../../platform/daily.ts';

export const defaults = { flow: 100 };
export const glass = { diameter: 106, height: 198, capacity: 400 };
export const pitcherHeight = 200;
export const wild = ['Hourglass', 'Pear', 'Diamond', 'Beehive', 'Flask', 'Ripple'] as const;
type Shape = 'Cylinder' | 'Globe' | (typeof wild)[number];

// Width relative to the widest part, sampled from the base to the lip.
function profile(shape: Shape, h: number) {
  const x = 2 * h - 1;
  switch (shape) {
    case 'Cylinder':
      return 1;
    case 'Globe':
      return Math.sqrt(1 - 0.74 * x * x);
    case 'Hourglass':
      return 0.48 + 0.52 * Math.sin((Math.PI * x) / 2) ** 2;
    case 'Pear':
      return 0.48 + 0.52 * Math.sin(Math.PI * (h ** 0.6 + 0.08));
    case 'Diamond':
      return 1 - 0.52 * Math.abs(x);
    case 'Beehive':
      return 0.57 + 0.43 * Math.sqrt(1 - h * h);
    case 'Flask':
      return 0.56 + 0.44 * Math.max(0, 1 - h / 0.82);
    case 'Ripple':
      return 0.84 + 0.16 * Math.cos(6 * Math.PI * h);
  }
}

export function vessel(shape: Shape, ratio: number) {
  const width = glass.diameter * ratio;
  const radii = Array.from({ length: pitcherHeight + 1 }, (_, i) =>
    profile(shape, i / pitcherHeight),
  );
  const scale = width / (2 * Math.max(...radii));
  const radius = radii.map((r) => r * scale);
  const mlPerUnit = glass.capacity / (Math.PI * (glass.diameter / 2) ** 2 * glass.height);
  const volume = [0];
  // Each segment of the drawn outline is a conical frustum.
  for (let i = 1; i <= pitcherHeight; i++) {
    const a = radius[i - 1]!,
      b = radius[i]!;
    volume.push(volume[i - 1]! + (Math.PI * (a * a + a * b + b * b) * mlPerUnit) / 3);
  }
  return { shape, width, radius, volume, capacity: volume[pitcherHeight]! };
}
export function levels(seed: string, settings = defaults) {
  const random = randomSequence(seed);
  const shapes: Shape[] = ['Cylinder', 'Globe', wild[Math.floor(random() * wild.length)]!];
  return shapes.map((shape, i) => {
    const jug = vessel(shape, (151 + Math.floor(random() * 149)) / 100);
    const max = Math.min(1.92 * glass.capacity, 0.91 * jug.capacity);
    const total = 2 * Math.floor((420 + (max - 420) * random()) / 2);
    const rate = ((105 + 24 * i + random() * 44) * settings.flow) / 100;
    // Flow gradually eases as the pressure in the pitcher falls.
    const duration = (1000 * total) / rate;
    const clock = { end: Math.ceil(timeFor(glass.capacity, total, duration)) };
    return { jug, total, duration, clock };
  });
}
export type Level = ReturnType<typeof levels>[number];
export function timeFor(ml: number, total: number, duration: number) {
  return (duration * (1.2 - Math.sqrt(1.44 - (0.8 * ml) / total))) / 0.4;
}
export function poured(l: Level, t: number) {
  const u = Math.min(1, Math.max(0, t / l.duration));
  return Math.min(glass.capacity, l.total * u * (1.2 - 0.2 * u));
}
export function fillHeight(jug: Level['jug'], ml: number) {
  if (ml <= 0) return 0;
  const i = jug.volume.findIndex((v) => v >= ml);
  if (i < 0) return pitcherHeight;
  const base = jug.volume[i - 1]!;
  return i - 1 + (ml - base) / (jug.volume[i]! - base);
}
