import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  position,
  visibleHeight,
  shoot,
  slots,
  reload,
  type Shot,
} from '../src/games/high-moon/simulation.ts';
import { evaluate, validResult } from '../src/games/high-moon/scoring.ts';

const seed = 'high-moon:2026-06-30:v1';
const daily = levels(seed);
const first = daily[0]!;
const wolf = first.targets[0]!;
const lane = slots[wolf.slot]!;
const aim = { x: lane.x, y: lane.y - 68 };
const inside = () => true;

test('High Moon v1 has three repeatable galleries and a fixed cast at every pace', () => {
  assert.deepEqual(levels(seed), daily);
  assert.deepEqual(wolf, { kind: 'wolf', start: 600, end: 2253, slot: 1 });
  assert.notDeepEqual(levels('high-moon:2026-07-01:v1'), daily);
  assert.equal(daily.length, 3);
  assert.ok(daily[0]!.clock.end > daily[1]!.clock.end && daily[1]!.clock.end > daily[2]!.clock.end);
  for (const pace of [60, 100, 135]) {
    for (const level of levels(seed, { pace })) {
      for (const kind of ['wolf', 'dog', 'bear', 'camper', 'ranger']) {
        assert.equal(level.targets.filter((t) => t.kind === kind).length, kind === 'wolf' ? 10 : 2);
      }
      const lastBySlot = new Map<number, number>();
      for (const t of level.targets) {
        assert.ok((lastBySlot.get(t.slot) ?? 0) < t.start);
        assert.ok(t.end < level.clock.end);
        lastBySlot.set(t.slot, t.end);
      }
    }
  }
});
test('only exposed silhouettes count, with one hit per target and a reload between shots', () => {
  const shots: Shot[] = [];
  assert.equal(visibleHeight(wolf, wolf.start), 0);
  assert.equal(visibleHeight(wolf, wolf.end), 0);
  assert.equal(visibleHeight(wolf, wolf.start + 50), visibleHeight(wolf, wolf.end - 50));
  assert.equal(shoot(first, shots, aim, -1, inside), undefined);
  assert.equal(shoot(first, shots, aim, wolf.start + 10, inside)?.index, -1);
  assert.equal(shoot(first, shots, { x: lane.x, y: lane.y + 5 }, 900, inside)?.index, -1);
  assert.equal(shoot(first, shots, aim, 1200, () => false)?.index, -1);
  assert.equal(shoot(first, shots, aim, 1200 + reload - 1, inside), undefined);
  assert.equal(
    shoot(first, shots, aim, 1200 + reload, (kind, x, y) => kind === 'wolf' && x === 0 && y === 82)
      ?.index,
    0,
  );
  assert.equal(shoot(first, shots, aim, 1800, inside)?.index, -1);
  assert.equal(shoot(first, shots, aim, first.clock.end, inside), undefined);
  assert.equal(evaluate('r', first, first.clock.end, shots).points, 100);
});
test('friendly hits cost 100, misses are free and interrupted rounds score zero', () => {
  for (const level of daily) {
    const shots: Shot[] = [];
    for (const t of level.targets) {
      const slot = slots[t.slot]!;
      shoot(level, shots, { x: slot.x, y: slot.y - 70 }, t.start + 300, inside);
    }
    const wolves = shots.filter((s) => level.targets[s.index]!.kind === 'wolf');
    const friends = shots.filter((s) => !wolves.includes(s));
    const score = (log: Shot[] | null) => evaluate('r', level, level.clock.end, log);
    assert.equal(score(wolves).points, 1000);
    assert.equal(score(shots).points, 200);
    assert.equal(score(friends).points, 0);
    assert.equal(score(null).outcome, 'MISS');
    assert.ok(validResult(score(shots)));
    assert.ok(!validResult({ ...score(shots), points: 900 }));
  }
});

test('rail targets move in both directions, are masked by trees and share a single track', () => {
  const directions = new Set();
  for (const level of levels('high-moon:2026-06-03:v2')) {
    let end = 0;
    const rides = level.targets.filter((t) => t.direction);
    assert.ok(rides.length >= 5);
    for (const t of rides) {
      assert.ok(t.start > end);
      end = t.end;
      directions.add(t.direction);
      const middle = (t.start + t.end) / 2;
      const pos = position(t, middle);
      assert.equal(pos.x, 400);
      const start = position(t, t.start + 5);
      const shots: Shot[] = [];
      assert.equal(
        shoot(level, shots, { x: start.x, y: start.y - 70 }, t.start + 5, inside)?.index,
        -1,
      );
      assert.equal(
        shoot(level, shots, { x: pos.x, y: pos.y - 70 }, middle, inside)?.index,
        level.targets.indexOf(t),
      );
    }
  }
  assert.equal(directions.size, 2);
});
test('v3 clearings overlap in time, keep targets separate and block shots through trees', () => {
  for (let i = 0; i < 30; i++) {
    for (const level of levels('high-moon:' + i + ':v3')) {
      const ends = new Map<number, number>();
      assert.equal(level.targets.filter((t) => t.kind === 'wolf').length, 10);
      assert.ok(
        level.targets.some(
          (t, j) =>
            t.kind === 'wolf' &&
            level.targets[j + 1]?.kind === 'wolf' &&
            level.targets[j + 1]!.start < t.end,
        ),
      );
      for (const t of level.targets) {
        assert.ok(t.start > (ends.get(t.slot) ?? 0));
        ends.set(t.slot, t.end);
        const middle = (t.start + t.end) / 2;
        const pose = position(t, middle);
        assert.ok(pose.shown < 150 && pose.shown >= 100);
        const isolated = { ...level, targets: [t] };
        assert.equal(shoot(isolated, [], { x: pose.x, y: pose.y - 50 }, middle, inside)?.index, 0);
        if (t.direction) {
          const start = position(t, t.start + 5);
          assert.equal(
            shoot(isolated, [], { x: start.x, y: start.y - 50 }, t.start + 5, inside)?.index,
            -1,
          );
        }
      }
    }
  }
});
