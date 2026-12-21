import { randomSequence } from '../../platform/daily.ts';

export const defaults = { pace: 100 };
export const wolves = 10;
export const height = 150;
export const reload = 145;
// Slow lateral camera motion gives foreground foliage more parallax than the distant trees.
export const pan = (time: number) => 16 * Math.sin(time * 0.00092);
// Pinhole camera. Coordinates are in world units, with positive z away from the hunter.
export function project(x: number, elevation: number, z: number) {
  const scale = 800 / z;
  return { x: 400 + x * scale, y: 100 + (382 - elevation) * scale, scale };
}
function clearing(worldX: number, z: number, cover: string, points: number) {
  const p = project(worldX, 60, z);
  return { ...p, worldX, z, cover, points, half: p.scale * 104 };
}
// Retained for saved challenges generated before v5.
export const slots = [
  clearing(-268, 1650, 'stump', 200),
  clearing(240, 1530, 'rock', 200),
  clearing(-400, 1090, 'bush', 150),
  clearing(365, 1010, 'stump', 150),
  clearing(-155, 705, 'rock', 100),
  clearing(125, 652, 'bush', 100),
];
type Cover = 'tree' | 'bush' | 'rock';
export type Site = ReturnType<typeof clearing> & { cover: string; side?: number };
function forest(random: () => number, shuffle: <T>(a: T[]) => T[]) {
  const sites: Site[] = [];
  // Spread the available ground unevenly. Wider gaps can accommodate a whole tree.
  for (const [band, base] of [239, 367, 511].entries()) {
    const count = [4, 3, 2][band]! + (random() < 0.53 ? 1 : 0);
    const gap = [121, 163, 219][band]!;
    const margin = [70, 94, 119][band]!;
    const slack = 800 - 2 * margin - gap * (count - 1);
    const offsets = Array.from({ length: count }, () => random() * slack).sort((a, b) => a - b);
    const kinds = shuffle<Cover>(['rock', 'bush', 'tree', 'tree', 'rock']).slice(0, count);
    if (!band) {
      // A tree on this edge always has a free side. Keep all three silhouettes in play.
      kinds[0] = 'tree';
      if (!kinds.includes('bush')) kinds[1] = 'bush';
      if (!kinds.includes('rock')) kinds[kinds.findIndex((v, i) => i > 0 && v === 'tree')] = 'rock';
    }
    for (let i = 0; i < count; i++) {
      const x = margin + i * gap + offsets[i]!;
      const y = base + (random() - 0.5) * 35;
      const scale = (y + 45) / 508;
      const z = 800 / scale;
      let cover = kinds[i]!;
      const side = shuffle([-1, 1]).find((d) => {
        const trunk = x + d * 79 * scale;
        return (
          trunk > 16 &&
          trunk < 784 &&
          sites.every((s) => {
            const behindCrown = s.y - 125 * s.scale < y - 184 * scale;
            const clearance =
              (behindCrown ? 111 : 40) * scale + 85 * s.scale + 16 * Math.abs(s.scale - scale);
            return Math.abs(s.x - trunk) > clearance;
          })
        );
      });
      if (cover === 'tree' && !side) cover = i % 2 ? 'bush' : 'rock';
      sites.push({
        ...clearing((x - 400) / scale, z, cover, 200 - 50 * band),
        y,
        side: cover === 'tree' ? side : undefined,
      });
    }
  }
  return sites.sort((a, b) => b.z - a.z);
}
export type Kind = 'wolf' | 'bear' | 'dog' | 'ranger' | 'camper';
export type Target = {
  kind: Kind;
  slot: number;
  start: number;
  end: number;
  direction?: 1 | -1;
  peek?: number;
  value?: number;
  site?: Site;
};
export type Level = { sites?: Site[]; targets: Target[]; clock: { end: number } };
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
  if (!/:v[1-4](?:$|:)/.test(seed)) {
    return [505, 402, 344].map((gap, round) => {
      const sites = forest(random, shuffle);
      const targets: Target[] = [];
      const decoys = shuffle<Kind>([
        'dog',
        'bear',
        'ranger',
        'camper',
        'dog',
        'bear',
        'ranger',
        'camper',
      ]);
      // Favor less visited cover while keeping the same total reward every day.
      const used = sites.map(() => 0);
      const queue = shuffle([
        200, 200, 200, 150, 150, 150, 150, 100, 100, 100, 0, 0, 0, 0, 0, 0, 0, 0,
      ]);
      let start = 440;
      for (const price of queue) {
        const options = shuffle(
          sites.map((_, j) => j).filter((j) => !price || sites[j]!.points === price),
        );
        const freeAt = (j: number) =>
          Math.max(start, ...targets.filter((t) => t.slot === j).map((t) => t.end + 141));
        // If several wolves need the same depth, wait until the first site clears.
        const j = options.sort((a, b) => freeAt(a) - freeAt(b) || used[a]! - used[b]!)[0]!;
        start = freeAt(j);
        const site = sites[j]!;
        used[j] = used[j]! + 1;
        const duration = Math.round((1290 - round * 140 + random() * 135) * scale);
        targets.push({
          kind: price ? 'wolf' : decoys.pop()!,
          slot: j,
          start,
          end: start + duration,
          site,
          value: price || -100,
          peek: Math.round(105 + random() * 19),
        });
        start += Math.round(gap * scale * (0.91 + random() * 0.18));
      }
      return { sites, targets, clock: { end: Math.max(...targets.map((t) => t.end)) + 200 } };
    });
  }
  if (!/:v[123](?:$|:)/.test(seed)) {
    return [500, 410, 345].map((gap, round) => {
      // A full round always has 3 far, 4 middle and 3 close wolves.
      const targets: Target[] = [];
      const decoys = shuffle<Kind>([
        'dog',
        'bear',
        'ranger',
        'camper',
        'dog',
        'bear',
        'ranger',
        'camper',
      ]);
      const order = shuffle([0, 1, 2, 3, 4, 5]);
      let start = 400;
      const extra = Math.floor(random() * 3);
      for (let wave = 0; wave < 3; wave++) {
        const wolves = [
          Math.floor(random() * 2),
          2 + Math.floor(random() * 2),
          4 + Math.floor(random() * 2),
        ];
        if (wave === extra) wolves.push(wolves[1] === 2 ? 3 : 2);
        // Vary the order, keeping a clearing vacant until its previous visitor is gone.
        for (let j = 0; j < 6; j++) {
          const choices = order.filter((i) => !targets.slice(-4).some((t) => t.slot === i));
          const slot = choices[Math.floor(random() * choices.length)]!;
          order.splice(order.indexOf(slot), 1);
          const kind = wolves.includes(slot) ? 'wolf' : decoys.pop()!;
          const moving = (wave + j) % 2 === 1;
          const duration = (moving ? 1550 : 1120) - round * 135 + random() * 110;
          targets.push({
            kind,
            slot,
            start,
            end: start + Math.round(duration * scale),
            value: kind === 'wolf' ? slots[slot]!.points : -100,
            peek: Math.round(108 + random() * 33),
            direction: moving ? (random() < 0.5 ? -1 : 1) : undefined,
          });
          start += Math.round(gap * scale * (0.95 + random() * 0.1));
        }
        order.push(0, 1, 2, 3, 4, 5);
      }
      return { targets, clock: { end: Math.max(...targets.map((t) => t.end)) + 200 } };
    });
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
        const far = choices.filter((j) => previous < 0 || j % 3 !== previous % 3);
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
  const slot = t.site ?? slots[t.slot]!;
  if (t.site) {
    const { x, y, scale, side } = t.site;
    const rise = visibleHeight(t, time);
    if (side) return { x: x + side * 132 * scale * (1 - rise / t.peek!), y, scale, shown: t.peek! };
    return { x, y, scale, shown: rise };
  }
  if (!t.direction)
    return { x: slot.x, y: slot.y, scale: slot.scale, shown: visibleHeight(t, time) };
  const u = (time - t.start) / (t.end - t.start);
  // Cutouts run diagonally across the clearing. Their apparent size changes with depth.
  const side = t.direction * (u - 0.5);
  if (t.value !== undefined) {
    // Move in from behind the cover. Interpolate the endpoints in world space.
    const z = slot.z * (1 + 0.36 * (1 - u));
    const p = project((slot.worldX * z) / slot.z + side * 126, 60, z);
    const shown = visibleHeight(t, time);
    return { x: p.x, y: slot.y, scale: p.scale, shown };
  }
  const z = slot.z * (1 - side * 0.22);
  const p = project(slot.worldX + side * 460, 60, z);
  return { x: p.x, y: slot.y, scale: p.scale, shown: u > 0 && u < 1 ? (t.peek ?? height) : 0 };
}
export function exposed(t: Target, x: number) {
  const slot = t.site ?? slots[t.slot]!;
  const dx = (x - slot.x) / slot.scale;
  if (t.site?.side) return dx * t.site.side <= 47 && Math.abs(dx) <= 104;
  if (t.site?.cover === 'bush') return Math.abs(dx) <= 62;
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
  camera = 0,
) {
  if (time < 0 || time >= level.clock.end || time - (shots.at(-1)?.time ?? -Infinity) < reload)
    return;
  const index = level.targets.findIndex((target, i) => {
    if (time <= target.start || time >= target.end) return false;
    if (!exposed(target, point.x - camera * (target.site ?? slots[target.slot]!).scale))
      return false;
    const pose = position(target, time);
    const x = (point.x - pose.x) / pose.scale - camera,
      y = (point.y - pose.y) / pose.scale;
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
