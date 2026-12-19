import test from 'node:test';
import assert from 'node:assert/strict';
import { ballAt, pitches, defaults, box, center } from '../src/games/homerundle/simulation.ts';
import { score, contactDetails, validResult } from '../src/games/homerundle/scoring.ts';
const seed = 'homerundle:2026-06-30:v1';
const lineup = pitches(seed);
test('daily pitch lineup has six styles and reproducible timing', () => {
  assert.deepEqual(
    lineup.map((p) => p.flight),
    [985, 1313, 1221, 1003, 1139, 1322, 1422, 688, 672, 940],
  );
  assert.equal(new Set(lineup.map((p) => p.kind)).size, 6);
  assert.deepEqual(lineup, pitches(seed));
  assert.notDeepEqual(lineup, pitches('homerundle:2026-07-01:v1'));
  for (const pitch of pitches(seed, { ...defaults, box: 65, movement: 175, speed: 180 })) {
    const point = ballAt(pitch, pitch.flight);
    assert.ok(
      Math.abs(point.x - center.x) <= box(65).width / 2 &&
        Math.abs(point.y - center.y) <= box(65).height / 2,
    );
    assert.ok(Math.hypot(point.x - pitch.target.x, point.y - pitch.target.y) < 0.001);
  }
});
test('distance, fence bonus, fouls, misses and timing', () => {
  for (const p of lineup) {
    const home = score('1', p, p.flight, p.target);
    assert.equal(home.points, 5000);
    assert.ok(validResult(home));
    assert.ok(!validResult({ ...home, points: 500 }));
    const hit = score('1', p, p.flight, { ...p.target, y: p.target.y + 48 });
    assert.equal(hit.outcome, 'hit');
    assert.equal(hit.points, hit.distance);
    const foul = score('1', p, p.flight, { ...p.target, x: p.target.x + 64 });
    assert.equal(foul.outcome, 'foul');
    assert.equal(foul.points, 0);
    for (const miss of [
      score('1', p, p.flight, null),
      score('1', p, p.flight + 151, p.target),
      score('1', p, p.flight - 151, p.target),
      score('1', p, p.flight, { x: 0, y: 0 }),
    ]) {
      assert.equal(miss.outcome, 'miss');
      assert.equal(miss.points, 0);
    }
  }
});

test('v2 defaults and the gold timing window agree at both edges', () => {
  const current = pitches('homerundle:2026-06-30:v2');
  assert.deepEqual(
    current.map((p) => p.flight),
    [601, 793, 954, 1128, 822, 1205, 1059, 625, 815, 974],
  );
  assert.deepEqual(defaults, {
    speed: 120,
    box: 75,
    movement: 100,
    gap: 2,
    radius: 35,
    window: 250,
  });
  for (const pitch of current) {
    for (const offset of [-251, -250, -125, 0, 125, 250, 251]) {
      const t = pitch.flight + offset;
      const result = score('1', pitch, t, ballAt(pitch, t));
      assert.equal(result.outcome !== 'miss', Math.abs(offset) <= 250);
    }
  }
});

test('the instructions and batting feedback match actual distances', () => {
  const p = pitches('homerundle:2026-06-30:v2')[0]!;
  const t = p.flight - 100;
  const ball = ballAt(p, t);
  const homer = score('h', p, t, ball);
  const hit = score('h', p, t, { x: ball.x, y: ball.y + 25 });
  assert.equal(homer.distance, 423);
  assert.equal(hit.distance, 326);
  assert.equal(contactDetails(hit), '24 ft short · 25 px off center · Swing 100 ms later');
  assert.equal(contactDetails(homer), '73 ft past the fence · Centered · 100 ms from perfect');
});
