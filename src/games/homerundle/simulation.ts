import { randomSequence } from '../../platform/daily.ts';
import { homerundle } from './meta.ts';

export type Point = { x: number; y: number };
export const field = { width: 960, height: 600 };
export const center = { x: 480, y: 375 };
export const release = { x: 448, y: 185 };
export const windup = 850;
export const sliders = [
  { key: 'speed', title: 'Pitch speed', unit: '%', min: 50, max: 180, step: 5, value: 120 },
  { key: 'gap', title: 'Time between pitches', unit: ' s', min: 1, max: 6, step: 0.25, value: 2 },
  { key: 'box', title: 'Box size', unit: '%', min: 65, max: 125, step: 5, value: 75 },
  { key: 'movement', title: 'Pitch movement', unit: '%', min: 0, max: 175, step: 5, value: 100 },
  { key: 'radius', title: 'Sweet spot radius', unit: ' px', min: 20, max: 85, step: 5, value: 35 },
  {
    key: 'window',
    title: 'Timing tolerance',
    unit: ' ms',
    min: 70,
    max: 250,
    step: 10,
    value: 250,
  },
] as const;
export type Settings = Record<(typeof sliders)[number]['key'], number>;
export const defaults = Object.fromEntries(sliders.map((s) => [s.key, s.value])) as Settings;

export function box(size: number) {
  return { width: 2.6 * size, height: 2 * size };
}

// Flight times are deliberately stretched for an arcade view from behind the plate.
// The sign of the break and the speed within each pitch family vary on every throw.
const profiles = {
  Fastball: { ms: 720, side: 18, lift: 20, pace: 0 },
  Slider: { ms: 940, side: 138, lift: 30, pace: 0.08 },
  Curveball: { ms: 1160, side: 94, lift: 108, pace: -0.05 },
  Changeup: { ms: 1360, side: 50, lift: 62, pace: 0.18 },
  Screwball: { ms: 1050, side: 164, lift: 75, pace: -0.12 },
  Knuckleball: { ms: 1250, side: 65, lift: 42, pace: 0.09 },
};
export type Kind = keyof typeof profiles;
export type Pitch = {
  origin: Point;
  kind: Kind;
  target: Point;
  side: number;
  lift: number;
  pace: number;
  flight: number;
  settings: Settings;
};

export function dailySettings(seed: string) {
  return seed.endsWith(':v1')
    ? { ...defaults, speed: 100, box: 100, radius: 50, window: 150 }
    : defaults;
}
export function inWindow(p: Pitch, t: number) {
  return Math.abs(t - p.flight) <= p.settings.window;
}
export function pitches(seed: string, settings = dailySettings(seed)): Pitch[] {
  const random = randomSequence(seed);
  const bag: Kind[] = [
    'Fastball',
    'Slider',
    'Curveball',
    'Changeup',
    'Knuckleball',
    'Screwball',
    'Fastball',
    'Slider',
    'Curveball',
    'Changeup',
  ];
  const zone = box(settings.box);
  return Array.from({ length: homerundle.rounds }, () => {
    const kind = bag.splice(Math.floor(random() * bag.length), 1)[0]!;
    const profile = profiles[kind];
    const breakScale = (settings.movement / 100) * (0.82 + 0.36 * random());
    return {
      origin: seed.endsWith(':v1') ? { x: 432, y: 170 } : release,
      kind,
      settings: { ...settings },
      side: profile.side * breakScale * (random() < 0.5 ? -1 : 1),
      lift: profile.lift * breakScale,
      pace: profile.pace,
      flight: Math.round((profile.ms * (0.93 + 0.14 * random()) * 100) / settings.speed),
      target: {
        x: center.x + (random() - 0.5) * zone.width * 0.86,
        y: center.y + (random() - 0.5) * zone.height * 0.86,
      },
    };
  });
}

export function ballAt(p: Pitch, elapsed: number) {
  const t = Math.max(0, elapsed / p.flight);
  // Continue along the incoming tangent through the plate. Ease the sideways
  // break after contact while the ball keeps dropping and growing in perspective.
  if (t > 1) {
    const dt = t - 1;
    const slope = 1.55 - Math.PI * p.pace;
    const bendSlope =
      p.kind === 'Slider'
        ? -1.65 * Math.PI
        : p.kind === 'Knuckleball' || p.kind === 'Screwball'
          ? 0
          : -Math.PI;
    const vx = (p.target.x - p.origin.x) * slope + p.side * bendSlope;
    const vy = (p.target.y - p.origin.y) * slope + Math.PI * p.lift;
    return {
      x: p.target.x + (vx * dt) / (1 + 3 * dt),
      y: p.target.y + vy * dt + 150 * dt * dt,
      radius: 26 + 19 * slope * dt + 100 * dt * dt,
    };
  }
  const u = t;
  const depth = u / (1.55 - 0.55 * u) + p.pace * Math.sin(Math.PI * u);
  const arc = Math.sin(Math.PI * u);
  const bend =
    p.kind === 'Knuckleball'
      ? Math.sin(4 * Math.PI * u) * arc
      : p.kind === 'Slider'
        ? arc * u * 1.65
        : p.kind === 'Screwball'
          ? Math.sin(2 * Math.PI * u) * arc
          : arc;
  return {
    x: p.origin.x + (p.target.x - p.origin.x) * depth + p.side * bend,
    y: p.origin.y + (p.target.y - p.origin.y) * depth - p.lift * arc,
    radius: 7 + 19 * depth,
  };
}

export function mapAim(client: Point, bounds: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>) {
  return {
    x: ((client.x - bounds.left) * field.width) / bounds.width,
    y: ((client.y - bounds.top) * field.height) / bounds.height,
  };
}
