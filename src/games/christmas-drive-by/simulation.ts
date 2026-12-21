import { randomSequence } from '../../platform/daily.ts';

export const defaults = { speed: 100 };
export const dropX = 190;
export const count = 10;
const gravity = 790;
const frequency = (2 * Math.PI) / 3.45;
export type House = { design: number; x: number; top: number; width: number };
export type Level = {
  houses: House[];
  speed: number;
  wave: boolean;
  altitude: number;
  clock: { end: number };
};
export type Drop = { index: number; at: number; land: number; offset: number; hit: boolean };
export function levels(seed: string, settings = defaults): Level[] {
  const random = randomSequence(seed);
  function shuffle<T>(items: T[]) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j]!, items[i]!];
    }
    return items;
  }
  const designs = () => shuffle(Array.from({ length: 20 }, (_, i) => i));
  const deck = designs().concat(designs());
  return [205, 278, 278].map((pace, round) => {
    const speed = (pace * settings.speed) / 100;
    let x = dropX + Math.round(speed * 1.92) + 68;
    const widths = shuffle([0, 1, 2, 3, 4, 0, 1, 2, 3, 4]);
    const heights = shuffle([0, 1, 2, 3, 4, 0, 1, 2, 3, 4]);
    const houses = widths.map((size, i) => {
      if (i) x += 410 + Math.floor(random() * 70);
      const top = 256 + heights[i]! * 18 + Math.floor(random() * 12);
      return {
        x,
        design: deck[round * count + i]!,
        top,
        width: (round === 0 ? 80 : 65) + size * 10,
      };
    });
    const end = Math.ceil(((x - dropX) * 1000) / speed) + 1200;
    return {
      speed,
      houses,
      altitude: /:v1(?:$|:)/.test(seed) ? 162 : 22,
      wave: round === 2,
      clock: { end },
    };
  });
}
export const travel = (level: Level, t: number) => (level.speed * t) / 1000;
export const arrival = (level: Level, h: House) => ((h.x - dropX) * 1000) / level.speed;
export function nextHouse(level: Level, t: number) {
  return level.houses.findIndex((h) => arrival(level, h) > t);
}
// Position of the bottom of the hanging box, and vertical velocity in pixels per second.
export function flight(level: Level, t: number) {
  const phase = t * 0.001 * frequency;
  return {
    y: level.altitude + (level.wave ? 8 + 34 * Math.sin(phase) : 0),
    vy: level.wave ? 34 * frequency * Math.cos(phase) : 0,
  };
}
export function bottom(level: Level, at: number, t: number) {
  const { y, vy } = flight(level, at);
  const dt = (t - at) / 1000;
  return y + vy * dt + 0.5 * gravity * dt * dt;
}
// Solve the lip crossing analytically, even if a frame skips over it.
export function predict(level: Level, index: number, at: number): Drop {
  const h = level.houses[index]!;
  const { y, vy } = flight(level, at);
  const land = at + (1000 * (Math.sqrt(vy * vy + 2 * gravity * (h.top - y)) - vy)) / gravity;
  const offset = dropX + travel(level, land) - h.x;
  return { index, at, land, offset, hit: Math.abs(offset) <= h.width / 2 };
}
export function drop(level: Level, drops: Drop[], at: number) {
  if (at < 0 || at >= level.clock.end) return;
  const index = nextHouse(level, at);
  if (index < 0 || index <= (drops.at(-1)?.index ?? -1)) return;
  const gift = predict(level, index, at);
  drops.push(gift);
  return gift;
}
