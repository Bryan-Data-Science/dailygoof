import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  vessel,
  glass,
  wild,
  timeFor,
  poured,
  fillHeight,
  pitcherHeight,
} from '../src/games/measurable/simulation.ts';
import { evaluate, validResult } from '../src/games/measurable/scoring.ts';

const seed = 'measurable:2026-06-30:v1';
test('daily pitchers and flow are reproducible and always allow a fair split', () => {
  assert.deepEqual(
    levels(seed).map((l) => [l.jug.shape, l.total, l.clock.end]),
    [
      ['Cylinder', 494, 3071],
      ['Globe', 756, 2733],
      ['Diamond', 758, 2189],
    ],
  );
  const found = new Set<string>();
  for (let i = 0; i < 600; i++) {
    const day = levels('measurable:' + i + ':v1');
    assert.equal(day[0]!.jug.shape, 'Cylinder');
    assert.equal(day[1]!.jug.shape, 'Globe');
    found.add(day[2]!.jug.shape);
    for (const { jug, total, clock, duration } of day) {
      assert.ok(jug.width >= 1.51 * glass.diameter && jug.width <= 2.99 * glass.diameter);
      assert.ok(total <= 2 * glass.capacity && total <= jug.capacity && total > glass.capacity);
      assert.ok(timeFor(total / 2, total, duration) < clock.end);
      assert.ok(Math.abs(2 * Math.max(...jug.radius) - jug.width) < 1e-7);
    }
  }
  assert.deepEqual(found, new Set(wild));
});
test('liquid height follows circular cross sections, including narrow waists', () => {
  const cylinder = vessel('Cylinder', 2);
  assert.ok(Math.abs(fillHeight(cylinder, glass.capacity) - glass.height / 4) < 1e-7);
  for (const name of ['Globe', ...wild] as const) {
    const jug = vessel(name, 1.51);
    assert.ok(jug.capacity > 420);
    assert.equal(fillHeight(jug, 0), 0);
    assert.equal(fillHeight(jug, jug.capacity), pitcherHeight);
    for (let i = 1; i < jug.volume.length; i++) {
      assert.ok(jug.volume[i]! > jug.volume[i - 1]!);
      assert.equal(fillHeight(jug, jug.volume[i]!), i);
    }
  }
  const waist = vessel('Hourglass', 2);
  assert.ok(waist.volume[1]! > 3 * (waist.volume[100]! - waist.volume[99]!));
});
test('release scores symmetrically, stops at overflow and respects the practice slider', () => {
  for (const [i, l] of levels(seed).entries()) {
    const at = (fraction: number) => timeFor(fraction * l.total, l.total, l.duration);
    const score = (fraction: number) => evaluate('round', l, at(fraction), true);
    assert.ok(Math.abs(poured(l, at(0.5)) - l.total / 2) < 1e-8);
    assert.equal(score(0.5).outcome, 'PERFECT');
    assert.equal(score(0.5).points, 1000);
    assert.equal(score(0.49).outcome, 'PERFECT');
    assert.equal(score(0.51).outcome, 'PERFECT');
    assert.equal(score(0.48).outcome, 'SHORT');
    assert.equal(score(0.52).outcome, 'OVER');
    assert.equal(score(0.48).points, score(0.52).points);
    assert.equal(score(0).points, 0);
    for (let j = 1; j <= 50; j++) {
      assert.ok(score(j / 100).points >= score((j - 1) / 100).points);
      assert.ok(validResult(score(j / 100)));
    }
    const slow = levels(seed, { flow: 50 })[i]!;
    assert.equal(slow.total, l.total);
    assert.equal(poured(slow, 2 * at(0.5)), poured(l, at(0.5)));
    assert.equal(poured(l, l.clock.end), glass.capacity);
    assert.equal(evaluate('round', l, l.clock.end, true).outcome, 'SPILL');
    assert.equal(evaluate('round', l, at(0.5), null).points, 0);
  }
});
