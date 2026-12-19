import { randomSequence } from '../../platform/daily.ts';

export const defaults = { pace: 100 };
export const wolves = 10;
export const height = 150;
export const reload = 230;
export const slots = [
  { x: 194, y: 202, key: 'Q', cover: 'rock' },
  { x: 400, y: 238, key: 'W', cover: 'stump' },
  { x: 606, y: 210, key: 'E', cover: 'rock' },
  { x: 194, y: 414, key: 'A' },
  { x: 400, y: 414, key: 'S' },
  { x: 606, y: 414, key: 'D' },
] as const;
export type Kind = 'wolf' | 'bear' | 'dog' | 'ranger' | 'camper';
export type Target = { kind: Kind; slot: number; start: number; end: number; direction?: 1 | -1 };
export type Level = { targets: Target[]; clock: { end: number } };
export function levels(seed: string, settings = defaults): Level[] {
  const random = randomSequence(seed);
  const scale = 100 / settings.pace;
  function shuffle<T>(list: T[]) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [list[i], list[j]] = [list[j]!, list[i]!];
    }
    return list;
  }
  return [920, 750, 590].map((gap) => {
    const targets: Target[] = [];
    const friends = shuffle<Kind>([
      'dog',
      'bear',
      'ranger',
      'camper',
      'dog',
      'bear',
      'ranger',
      'camper',
    ]);
    // Mix short groups so neither type can dominate a long stretch.
    const kinds: Kind[] = [];
    for (const count of shuffle([2, 2, 2, 2, 2, 2, 3, 3])) {
      const group: Kind[] = ['wolf', friends.pop()!];
      if (count === 3) group.push('wolf');
      kinds.push(...shuffle(group));
    }
    let start = 600;
    for (const kind of kinds) {
      const choices = slots
        .map((_, i) => i)
        .filter((i) => !targets.slice(-3).some((t) => t.slot === i));
      const slot = choices[Math.floor(random() * choices.length)]!;
      const duration = Math.round((gap * 1.78 + random() * 150) * scale);
      targets.push({ kind, start, end: start + duration, slot });
      start += Math.round(gap * (0.73 + random() * 0.54) * scale);
    }
    // Keep the original six fixed positions for in-progress v1 days.
    if (!seed.includes(':v1')) {
      let nextRide = 1;
      let lastPop = -1;
      for (const [i, t] of targets.entries()) {
        if (i === nextRide) {
          t.slot = 4;
          t.direction = random() < 0.5 ? -1 : 1;
          nextRide += random() < 0.8 ? 3 : 2;
          t.end = Math.min(
            t.start + Math.round(2.8 * gap * scale),
            (targets[nextRide]?.start ?? Infinity) - 80,
          );
        } else {
          const choices = [0, 1, 2].filter((j) => j !== lastPop);
          t.slot = lastPop = choices[Math.floor(random() * choices.length)]!;
        }
      }
    }
    return { targets, clock: { end: Math.max(...targets.map((t) => t.end)) + 300 } };
  });
}
// Both the SVG and hit test sample this motion at the actual event time.
export function visibleHeight(target: Target, time: number) {
  const travel = Math.min(190, (target.end - target.start) * 0.22);
  const u = Math.max(0, Math.min(1, (time - target.start) / travel, (target.end - time) / travel));
  return height * (1 - (1 - u) ** 3);
}
// The two trunks mask both ends of the rail. Travel is in stage coordinates.
export const leftEdge = 96,
  rightEdge = 704;
export function position(t: Target, time: number) {
  const slot = slots[t.slot]!;
  if (!t.direction) return { x: slot.x, y: slot.y, shown: visibleHeight(t, time) };
  const u = (time - t.start) / (t.end - t.start);
  return { x: 400 + t.direction * (u - 0.5) * 780, y: slot.y, shown: u > 0 && u < 1 ? height : 0 };
}
export type Point = { x: number; y: number };
export type Shot = Point & { time: number; index: number };
export function shoot(
  level: Level,
  shots: Shot[],
  point: Point,
  time: number,
  inside: (kind: Kind, x: number, y: number) => boolean,
) {
  if (time < 0 || time >= level.clock.end || time - (shots.at(-1)?.time ?? -Infinity) < reload)
    return;
  const index = level.targets.findIndex((target, i) => {
    if (point.x < leftEdge || point.x > rightEdge) return false;
    const pose = position(target, time);
    const x = point.x - pose.x,
      y = point.y - pose.y;
    if (y > 0 || Math.abs(x) > 90 || y < -height) return false;
    const shown = pose.shown;
    return (
      shown > 0 &&
      y >= -shown &&
      !shots.some((s) => s.index === i) &&
      inside(target.kind, x, y + shown)
    );
  });
  const shot = { x: point.x, y: point.y, time, index };
  shots.push(shot);
  return shot;
}
