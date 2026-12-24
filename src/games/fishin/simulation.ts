import { randomSequence } from '../../platform/daily.ts';
export const defaults = { sink: 100 };
export const splash = 550;
export const rows = [154, 225, 296, 367, 438];
export const deepRows = [...rows, 509, 580, 651];
export const fullRows = [...deepRows, 722, 793];
export type Fish = {
  row: number;
  origin: number;
  vx: number;
  phase: number;
  size: number;
  gold: boolean;
  species: number;
  motion?: 'zigzag' | 'jelly';
};
export type Level = {
  legacy: boolean;
  fish: Fish[];
  steer: number;
  rate: number;
  clock: { end: number };
};
export const water = 102;
export function levels(seed: string, settings = defaults): Level[] {
  const random = randomSequence(seed);
  const spacious = !/:v[123](?:$|:)/.test(seed);
  const old = /:v1(?:$|:)/.test(seed);
  const depths =
    old || /:v2(?:$|:)/.test(seed) ? rows : /:v[34](?:$|:)/.test(seed) ? deepRows : fullRows;
  const last = depths.length - 1;
  return (old ? [42, 48, 55] : [58, 67, 77]).map((pace, round) => {
    const rate = (pace * settings.sink) / 100;
    const fish: Fish[] = [];
    const goldRow = 1 + Math.floor(random() * 3);
    const prize = 260 + random() * 280;
    // Leave a continuous route through the gaps, within the hook's turning speed.
    const first = 400 + random() * 48 - 24;
    const route = [spacious ? 400 : first + (prize < 400 ? -120 : 120)];
    for (let i = 1; i < last; i++) {
      const previous = route[i - 1]!;
      const reach = (last - i) * 70;
      const lo = Math.max(previous - 70, prize - reach);
      const hi = Math.min(previous + 70, prize + reach);
      route.push(lo + random() * (hi - lo));
    }
    for (const [row, y] of depths.entries()) {
      const vx =
        (random() < 0.5 ? -1 : 1) * ((old ? 32 : row === 0 ? 42 : 64) + round * 8 + random() * 25);
      // Stagger the gaps and place the deep prize within steering range at crossing.
      const center = row === last ? prize : row === 0 ? first : route[row]! - (old ? 120 : 160);
      const origin = center - (vx * (y - water)) / rate;
      const bonus = Math.floor(random() * 3) - 1;
      const jellyIndex = row === last ? 1 : row % 2;
      for (let i = old ? -2 : -1; i <= 1; i++) {
        const jelly = !old && row > 0 && i === jellyIndex;
        const golden =
          row === last ? i === 0 : row === goldRow && i === (old ? bonus : 1 - jellyIndex);
        // Leave the landing lane clear and thin alternating schools without losing a
        // deep prize, a zigzag swimmer or a jellyfish.
        if (spacious && ((row === 0 && i === 0) || (row > 0 && row % 2 === 0 && i === -1)))
          continue;
        fish.push({
          row,
          origin: origin + i * (old ? 240 : 320),
          vx,
          phase: random() * Math.PI * 2,
          size: jelly ? 0.95 : 0.74 + Math.min(row, 5) * 0.115,
          motion: jelly
            ? 'jelly'
            : !old && !golden && row > 0 && i === 1 - jellyIndex
              ? 'zigzag'
              : undefined,
          gold: golden,
          species: (row + i + 5) % 3,
        });
      }
    }
    return {
      fish,
      legacy: depths !== fullRows,
      rate,
      steer: old ? 150 : 210,
      clock: { end: Math.ceil(splash + ((depths[last]! + 56 - water) * 1000) / rate) },
    };
  });
}
export function swim(f: Fish, t: number) {
  const s = (t - splash) / 1000;
  const phase = s * 3.4 + f.phase;
  const bob =
    f.motion === 'zigzag'
      ? ((14 * 2) / Math.PI) * Math.asin(Math.sin(phase))
      : f.motion === 'jelly'
        ? 12 * Math.cos(phase)
        : Math.sin(s * 2 + f.phase) * 6;
  const drift = f.motion === 'jelly' ? 22 * Math.sin(phase) : 0;
  return {
    x: ((((drift + f.origin + f.vx * s + 80) % 960) + 960) % 960) - 80,
    y: fullRows[f.row]! + bob,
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
    const step = l.steer / 200;
    line.x += Math.max(-step, Math.min(step, line.aim - line.x));
    line.y = water + (l.rate * (line.t - splash)) / 1000;
    for (const fish of l.fish) {
      if (Math.abs(fullRows[fish.row]! - line.y) > 55) continue;
      const { x, y } = swim(fish, line.t);
      if (
        ((line.x - x) / (fish.motion === 'jelly' ? 34 : 39 * fish.size + 6)) ** 2 +
          ((line.y - y) / (fish.motion === 'jelly' ? 36 : 21 * fish.size + 6)) ** 2 <=
        1
      ) {
        line.catch = { fish, time: line.t };
        break;
      }
    }
  }
}
