import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  throwBall,
  gravity,
  origin,
  gesture,
  clampAngle,
} from '../src/games/hoop-shot/simulation.ts';
import { evaluate, validResult } from '../src/games/hoop-shot/scoring.ts';
const seed = 'hoop-shot:2026-06-30:v1';
test('each changing hoop can be reached with a descending shot', () => {
  assert.deepEqual(levels(seed)[0], { x: 513, y: 268, range: 210, clock: { end: 10200 } });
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
      const strength = (v - 320) / 600;
      const shot = throwBall(l, 58, strength);
      assert.equal(shot.outcome, 'SWISH');
      assert.ok(shot.path[shot.madeAt! - 1]!.y < l.y);
      assert.ok(shot.path[shot.madeAt!]!.y >= l.y);
    }
  }
});
test('power caps, a bank counts once, and a short throw scores zero', () => {
  const l = levels(seed)[0]!;
  assert.equal(clampAngle(100), 90);
  assert.equal(gesture(origin, { x: 750, y: 50 }, l.range).strength, 1);
  const bank = throwBall(l, 41, 952 / 1300);
  assert.equal(bank.outcome, 'BANK');
  assert.ok(bank.audio.length);
  const r = evaluate('r', l, 2000, bank);
  assert.equal(r.points, 750);
  assert.ok(validResult(r));
  assert.ok(!validResult({ ...r, points: 0 }));
  const short = throwBall(l, 54, 100 / 1300);
  assert.equal(short.outcome, 'SHORT');
  assert.equal(evaluate('r', l, 100, short).points, 0);
});

test('drag vectors are relative to the touch origin and returning cancels', () => {
  const start = { x: 400, y: 230 };
  const range = 210;
  assert.equal(gesture(start, { x: 400, y: 242 }, range).strength, 0);
  const drag = gesture(start, { x: 460, y: 150 }, range);
  assert.ok(Math.abs(drag.angle - 53.13) < 0.01);
  assert.deepEqual(drag, gesture({ x: 94, y: 83 }, { x: 34, y: 163 }, range));
  assert.ok(gesture(start, { x: 459, y: 150 }, range).angle > drag.angle);
  assert.ok(gesture(start, { x: 520, y: 70 }, range).strength > drag.strength);
});
test('rim contact overrides a bank, and a long rebound plays through to the floor', () => {
  const l = levels(seed)[0]!;
  const rim = throwBall(l, 60, 700 / 1300);
  assert.equal(rim.outcome, 'IN');
  assert.equal(evaluate('r', l, 2000, rim).points, 500);
  assert.equal(evaluate('r', l, 2000, throwBall(l, 49, 756 / 1300)).points, 1000);
  const miss = throwBall(l, 38, 976 / 1300);
  assert.equal(miss.outcome, 'RIM');
  assert.ok(miss.duration > 3000);
  assert.equal(miss.path.at(-1)!.y, 442);
});
