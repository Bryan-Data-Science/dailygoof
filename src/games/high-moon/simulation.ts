import { randomSequence } from '../../platform/daily.ts';

export const defaults = { pace: 100 };
export const wolves = 10;
export const height = 150;
export const reload = 145;
// A clearing is also the clip rectangle used in the artwork.
export const slots = [
  { x: 126, y: 188, key: 'Q', half: 95, cover: 'bush' },
  { x: 401, y: 232, key: 'W', half: 104, cover: 'rock' },
  { x: 670, y: 207, key: 'E', half: 96, cover: 'stump' },
  { x: 126, y: 401, key: 'A', half: 95, cover: 'rock' },
  { x: 401, y: 455, key: 'S', half: 104, cover: 'bush' },
  { x: 670, y: 420, key: 'D', half: 96, cover: 'bush' },
] as const;
export type Kind = 'wolf' | 'bear' | 'dog' | 'ranger' | 'camper';
export type Target = {
  kind: Kind;
  slot: number;
  start: number;
  end: number;
  direction?: 1 | -1;
  peek?: number;
};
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
  if (!/:v[12](?:$|:)/.test(seed)) {
    return [480, 385, 315].map((gap, round) => {
      const targets: Target[] = [];
      const friends = shuffle<Kind>([
        'dog',
        'bear',
        'camper',
        'ranger',
        'bear',
        'camper',
        'dog',
        'ranger',
      ]);
      // Paired wolves force a quick change of aim. Mix in single targets and decoys.
      const kinds = shuffle([1, 2, 1, 2, 1, 2, 1, 0]).flatMap((n) => {
        const pair: Kind[] = Array<Kind>(n).fill('wolf');
        if (random() < 0.5) pair.unshift(friends.pop()!);
        else pair.push(friends.pop()!);
        return pair;
      });
      let start = 400;
      let previous = -1;
      for (const [i, kind] of kinds.entries()) {
        const choices = slots
          .map((_, j) => j)
          .filter((j) => !targets.slice(-4).some((t) => t.slot === j));
        const far = choices.filter(
          (j) => previous < 0 || Math.abs(slots[j]!.x - slots[previous]!.x) > 200,
        );
        const pool = kind === 'wolf' && far.length ? far : choices;
        const slot = pool[Math.floor(random() * pool.length)]!;
        if (kind === 'wolf') previous = slot;
        const moving = i % 3 === 1 || (i % 3 === 2 && random() < 0.42);
        const duration = (moving ? 1510 : 1120) - round * 147 + random() * 100;
        const target: Target = {
          kind,
          slot,
          start,
          end: start + Math.round(duration * scale),
          peek: Math.round(101 + random() * 38),
        };
        if (moving) target.direction = random() < 0.5 ? -1 : 1;
        targets.push(target);
        start += Math.round(gap * scale * (0.91 + 0.18 * random()));
      }
      return { targets, clock: { end: Math.max(...targets.map((t) => t.end)) + 200 } };
    });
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
  return (target.peek ?? height) * (1 - (1 - u) ** 3);
}
export function position(t: Target, time: number) {
  const slot = slots[t.slot]!;
  if (!t.direction) return { x: slot.x, y: slot.y, shown: visibleHeight(t, time) };
  const u = (time - t.start) / (t.end - t.start);
  const span = t.peek ? 2 * (slot.half + 86) : 780;
  return {
    x: (t.peek ? slot.x : 400) + t.direction * (u - 0.5) * span,
    y: slot.y,
    shown: u > 0 && u < 1 ? (t.peek ?? height) : 0,
  };
}
export function exposed(t: Target, x: number) {
  if (t.direction && !t.peek) return slots.slice(3).some((s) => Math.abs(s.x - x) <= s.half);
  const slot = slots[t.slot]!;
  return Math.abs(slot.x - x) <= slot.half;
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
    if (!exposed(target, point.x)) return false;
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
