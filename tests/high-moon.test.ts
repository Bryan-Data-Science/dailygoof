import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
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
