import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  throwBall,
  gravity,
  origin,
  power,
  clampAngle,
} from '../src/games/hoop-shot/simulation.ts';
import { evaluate, validResult } from '../src/games/hoop-shot/scoring.ts';
const seed = 'hoop-shot:2026-06-30:v1';
test('each changing hoop can be reached with a descending shot', () => {
  assert.deepEqual(levels(seed)[0], { x: 513, y: 268, charge: 1300, clock: { end: 10000 } });
  for (let i = 0; i < 30; i++) {
    const day = levels(seed + i);
    assert.equal(day.length, 5);
    let previous = 0,
      height = 0;
    for (const l of day) {
      assert.ok(l.x > previous);
      assert.ok(Math.abs(l.y - height) >= 12);
      height = l.y;
      previous = l.x;
      const dx = l.x - origin.x,
        theta = (58 * Math.PI) / 180;
      const v = Math.sqrt(
        (gravity * dx ** 2) /
          (2 * Math.cos(theta) ** 2 * (dx * Math.tan(theta) - (origin.y - l.y))),
      );
      const hold = Math.round(((v - 320) / 600) * l.charge);
      const shot = throwBall(l, 58, hold);
      assert.equal(shot.outcome, 'SWISH');
      assert.ok(shot.path[shot.madeAt! - 1]!.y < l.y);
      assert.ok(shot.path[shot.madeAt!]!.y >= l.y);
    }
  }
});
test('power caps, a bank counts once, and a short throw scores zero', () => {
  const l = levels(seed)[0]!;
  assert.equal(clampAngle(100), 78);
  assert.equal(power(l, 1500), 1);
  const bank = throwBall(l, 60, 700);
  assert.equal(bank.outcome, 'BANK');
  assert.ok(bank.audio.length);
  const r = evaluate('r', l, 2000, bank);
  assert.equal(r.points, 1000);
  assert.ok(validResult(r));
  assert.ok(!validResult({ ...r, points: 0 }));
  const short = throwBall(l, 54, 100);
  assert.equal(short.outcome, 'SHORT');
  assert.equal(evaluate('r', l, 100, short).points, 0);
});
