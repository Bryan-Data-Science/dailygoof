import { randomSequence } from '../../platform/daily.ts';
export const defaults = { sink: 100 };
export const splash = 550;
export const rows = [154, 225, 296, 367, 438];
export type Fish = {
  row: number;
  origin: number;
  vx: number;
  phase: number;
  size: number;
  gold: boolean;
  species: number;
};
export type Level = { fish: Fish[]; rate: number; clock: { end: number } };
export const water = 102;
export function levels(seed: string, settings = defaults): Level[] {
  const random = randomSequence(seed);
  return [42, 48, 55].map((pace, round) => {
    const rate = (pace * settings.sink) / 100;
    const fish: Fish[] = [];
    const goldRow = 1 + Math.floor(random() * 3);
    const prize = 260 + random() * 280;
    // Leave a continuous route through the gaps, within the hook's turning speed.
    const first = 400 + random() * 48 - 24;
    const route = [first + (prize < 400 ? -120 : 120)];
    for (let i = 1; i <= 3; i++) {
      const previous = route[i - 1]!;
      const reach = (4 - i) * 70;
      const lo = Math.max(previous - 70, prize - reach);
      const hi = Math.min(previous + 70, prize + reach);
      route.push(lo + random() * (hi - lo));
    }
    for (const [row, y] of rows.entries()) {
      const vx = (random() < 0.5 ? -1 : 1) * (32 + round * 8 + random() * 25);
      // Stagger the gaps and place the deep prize within steering range at crossing.
      const center = row === 4 ? prize : row === 0 ? first : route[row]! - 120;
      const origin = center - (vx * (y - water)) / rate;
      const bonus = Math.floor(random() * 3) - 1;
      for (let i = -2; i <= 1; i++) {
        fish.push({
          row,
          origin: origin + i * 240,
          vx,
          phase: random() * Math.PI * 2,
          size: 0.74 + row * 0.115,
          gold: row === 4 ? i === 0 : row === goldRow && i === bonus,
          species: (row + i + 5) % 3,
        });
      }
    }
    return { fish, rate, clock: { end: Math.ceil(splash + 392000 / rate) } };
  });
}
export function swim(f: Fish, t: number) {
  const s = (t - splash) / 1000;
  return {
    x: ((((f.origin + f.vx * s + 80) % 960) + 960) % 960) - 80,
    y: rows[f.row]! + Math.sin(s * 2 + f.phase) * 6,
  };
}
export type Catch = { fish: Fish; time: number };
export function newLine() {
  return { x: 400, y: water, aim: 400, t: 0, catch: null as Catch | null };
}
export type Line = ReturnType<typeof newLine>;
// The same 5 ms ticks are consumed on input and on draw, independent of refresh rate.
export function advance(l: Level, line: Line, t: number) {
  const until = Math.min(t, l.clock.end);
  while (!line.catch && line.t + 5 <= until) {
    line.t += 5;
    if (line.t < splash) continue;
    line.x += Math.max(-0.75, Math.min(0.75, line.aim - line.x));
    line.y = water + (l.rate * (line.t - splash)) / 1000;
    for (const fish of l.fish) {
      if (Math.abs(rows[fish.row]! - line.y) > 38) continue;
      const { x, y } = swim(fish, line.t);
      if (
        ((line.x - x) / (39 * fish.size + 6)) ** 2 + ((line.y - y) / (21 * fish.size + 6)) ** 2 <=
        1
      ) {
        line.catch = { fish, time: line.t };
        break;
      }
    }
  }
}
