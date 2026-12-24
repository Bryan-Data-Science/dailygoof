import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  advance,
  newLine,
  rows,
  deepRows,
  fullRows,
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
    for (const l of levels('fishin-' + seed + ':v1')) {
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

for (const [version, depths] of [
  [2, rows],
  [3, deepRows],
  [4, deepRows],
  [5, fullRows],
] as const)
  test('v' + version + ' has moving hazards and a route through to gold', () => {
    const last = depths.length - 1;
    for (let day = 0; day < 40; day++) {
      const casts = levels('fishin:' + day + ':v' + version);
      for (const [round, l] of casts.entries()) {
        assert.equal(l.rate, [58, 67, 77][round]);
        assert.equal(
          l.fish.filter((f) => f.motion !== 'jelly').length,
          depths.length * 2 + 1 - (version === 5 ? 5 : version >= 4 ? 4 : 0),
        );
        const hazards = l.fish.filter((f) => f.motion === 'jelly');
        assert.equal(hazards.length, last);
        assert.ok(l.fish.some((f) => f.motion === 'zigzag'));
        const jelly = hazards[0]!;
        const sting = evaluate('r', l, 1000, { fish: jelly, time: 1000 });
        assert.equal(sting.outcome, 'STUNG');
        assert.equal(sting.points, 0);
        assert.ok(validResult(sting));
        if (version >= 4) {
          const idle = newLine();
          advance(l, idle, splash + 1100);
          assert.equal(idle.catch, null);
          for (const f of l.fish.filter((f) => !f.row)) {
            for (let t = splash; t < splash + 1200; t += 40)
              assert.ok(Math.abs(swim(f, t).x - 400) > 135);
          }
        }
        const collision = newLine();
        const time = splash + (1000 * (depths[jelly.row]! - water)) / l.rate;
        advance(
          { ...l, fish: [{ ...jelly, origin: 400 - (jelly.vx * (time - splash)) / 1000 }] },
          collision,
          l.clock.end,
        );
        assert.equal(collision.catch?.fish.motion, 'jelly');
        const times = depths.map((y) => splash + ((y - water) * 1000) / l.rate);
        const center = (i: number) => {
          if (version >= 4 && i === 0) return 400;
          const band = l.fish.filter((f) => f.row === i);
          const f = band[band.length === 2 ? 0 : 1]!;
          return f.origin + (f.vx * (times[i]! - splash)) / 1000;
        };
        const line = newLine();
        let t0 = splash,
          x0 = 400;
        for (const [i, t] of times.entries()) {
          const x =
            center(i) +
            (i === last || (version >= 4 && i === 0)
              ? 0
              : i === 0
                ? center(last) < 400
                  ? -120
                  : 120
                : 160);
          for (let a = t0; a < t; a += 50) {
            advance(l, line, a);
            line.aim = x0 + (x - x0) * Math.min(1, (a + 50 - t0) / (t - t0));
          }
          t0 = t;
          x0 = x;
        }
        advance(l, line, l.clock.end);
        assert.equal(
          evaluate('r', l, l.clock.end, line.catch).points,
          version === 2 ? 900 : version === 5 ? 2000 : 1350,
        );
      }
    }
  });
