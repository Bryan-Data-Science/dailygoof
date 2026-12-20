import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  height,
  exit,
  squeeze,
  bunY,
  skyY,
  groundY,
  defaults,
} from '../src/games/hotdog-boy/simulation.ts';
import { evaluate, validResult } from '../src/games/hotdog-boy/scoring.ts';
const seed = 'hotdog-boy:2026-06-30:v2';
test('existing daily saves keep the original flight timings', () => {
  const original = levels('hotdog-boy:2026-06-30:v1');
  assert.deepEqual(
    original.map((l) => [l.entry, Math.round(l.center), l.clock.end]),
    [
      [2792, 3377, 3595],
      [3270, 3720, 3903],
      [3397, 3759, 3914],
    ],
  );
});
test('hot dog vanishes, waits and returns faster each round', () => {
  const daily = levels(seed);
  assert.deepEqual(
    daily.map((l) => l.entry),
    [2702, 3090, 3016],
  );
  let previous = Infinity;
  for (const l of daily) {
    assert.equal(height(l, squeeze), bunY);
    assert.ok(height(l, squeeze + 100) < bunY);
    assert.equal(height(l, exit), skyY);
    assert.equal(height(l, l.entry - 1), skyY);
    assert.ok(Math.abs(height(l, l.center) - bunY) < 1e-6);
    assert.ok(l.center - l.entry < previous);
    previous = l.center - l.entry;
    assert.ok(height(l, l.clock.end) >= groundY);
  }
  const fixed = levels(seed, { ...defaults, wait: 1, variance: 0 });
  assert.ok(fixed.every((l) => l.entry === exit + 1000));
});
test('a catch requires overlap on descent and partial catches earn fewer points', () => {
  for (const l of levels(seed)) {
    let last = 1001;
    for (const [error, outcome] of [
      [0, 'PERFECT'],
      [0.45, 'CAUGHT'],
      [0.9, 'SAVED'],
      [1.01, 'DROPPED'],
    ] as const) {
      const velocity = l.speed + (480 * (l.center - l.entry)) / 1000;
      const dt = (Math.sqrt(velocity * velocity + 960 * l.window * error) - velocity) / 480;
      const r = evaluate('x', l, l.center + dt * 1000, true);
      assert.ok(validResult(r));
      assert.equal(r.outcome, outcome);
      assert.ok(r.points < last);
      last = r.points;
    }
    assert.equal(evaluate('x', l, squeeze, true).points, 0);
    assert.equal(evaluate('x', l, exit + 100, true).points, 0);
    assert.equal(evaluate('x', l, l.center, null).points, 0);
  }
});
test('v3 counts overlap at both bun edges except the rounded tip', () => {
  const day = levels('hotdog-boy:2026-06-30:v3');
  assert.deepEqual(
    day.map((l) => l.speed),
    [1050, 1400, 1750],
  );
  for (const l of day) {
    for (const sign of [-1, 1]) {
      for (const [delta, expected] of [
        [0, 'PERFECT'],
        [100, 'CAUGHT'],
        [105, 'SAVED'],
        [225, 'SAVED'],
        [227, 'DROPPED'],
      ] as const) {
        const y = bunY + sign * delta;
        const t = l.entry + (1000 * (Math.sqrt(l.speed ** 2 + 960 * (y - l.top)) - l.speed)) / 480;
        assert.equal(evaluate('r', l, t, true).outcome, expected);
      }
    }
  }
});
