import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  advance,
  newLine,
  rows,
  swim,
  splash,
  water,
} from '../src/games/fishin/simulation.ts';
import { evaluate, validResult } from '../src/games/fishin/scoring.ts';

test('the first contact ends a cast regardless of draw frequency', () => {
  const seed = 'fishin:2026-06-30:v1';
  assert.deepEqual(levels(seed), levels(seed));
  for (const l of levels(seed)) {
    const slow = newLine(),
      fast = newLine();
    for (let t = 0; t < l.clock.end; t += 16) advance(l, fast, t);
    advance(l, slow, l.clock.end);
    assert.deepEqual(fast, slow);
    assert.equal(slow.catch?.fish.row, 0);
    assert.equal(evaluate('r', l, 0, slow.catch).points, 100);
    assert.equal(evaluate('r', l, 0, null).points, 0);
  }
});
test('a slow hook can weave through all four gaps and earn 3× for a deep golden fish', () => {
  for (let seed = 0; seed < 40; seed++) {
    for (const l of levels('fishin-' + seed)) {
      const line = newLine();
      const times = rows.map((y) => splash + ((y - water) * 1000) / l.rate);
      const center = (i: number) => swim(l.fish[i * 4 + 2]!, times[i]!).x;
      let t0 = splash,
        x0 = 400;
      for (const [i, t] of times.entries()) {
        const x = center(i) + (i === 4 ? 0 : i === 0 && center(4) < 400 ? -120 : 120);
        for (let a = t0; a < t; a += 50) {
          advance(l, line, a);
          line.aim = x0 + (x - x0) * Math.min(1, (a + 50 - t0) / (t - t0));
        }
        t0 = t;
        x0 = x;
      }
      advance(l, line, l.clock.end);
      const r = evaluate('r', l, l.clock.end, line.catch);
      assert.equal(r.depth, 50);
      assert.equal(r.points, 900);
      assert.ok(validResult(r));
      const altered = { ...r, gold: false };
      assert.ok(!validResult(altered));
    }
  }
});
