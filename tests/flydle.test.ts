import { test } from 'node:test';
import assert from 'node:assert/strict';
import { challengeId, utcDay, nextReset, timeLeft, dayNumber } from '../src/platform/daily.ts';
import {
  field,
  levels,
  motion,
  phase,
  position,
  reflect,
  playable,
  mapInput,
} from '../src/games/flydle/simulation.ts';
import { points, distanceToFly, evaluate, validResult } from '../src/games/flydle/scoring.ts';

const id = challengeId('flydle', '2026-06-30', 1);
const sample = levels(id);
test('v2 rooms are distinct, reproducible and contain the whole moving fly', () => {
  for (let day = 1; day <= 60; day++) {
    const seed = 'flydle:' + day + ':v2';
    const maps = levels(seed, { size: 84, watch: 8, wait: 6, speed: 240 });
    assert.equal(new Set(maps.map((l) => JSON.stringify(l.cuts))).size, 3);
    assert.deepEqual(
      maps.map((l) => l.cuts),
      levels(seed).map((l) => l.cuts),
    );
    for (const l of maps) {
      for (let ms = 0; ms <= l.clock.end; ms += 73) {
        const pt = position(l, ms);
        assert.ok(playable(pt, l.cuts, l.size - 0.001));
        assert.ok(pt.x >= 41.999 && pt.x <= 758.001 && pt.y >= 34.999 && pt.y <= 445.001);
      }
    }
  }
});
const first = sample[0]!;
test('UTC day, numbering and countdown have a single midnight boundary', () => {
  const t = Date.parse('2026-12-31T18:59:59.900-05:00');
  assert.equal(timeLeft(t), '00:00:01');
  assert.equal(utcDay(t), '2026-12-31');
  assert.equal(nextReset(t), t + 100);
  assert.equal(utcDay(t + 100), '2027-01-01');
  assert.equal(timeLeft(t + 100), '24:00:00');
  assert.equal(dayNumber('2026-01-01'), '001');
  assert.equal(dayNumber('2027-01-01'), '366');
});
test('v1 generator is stable and separates game, day and version', () => {
  assert.deepEqual(sample, levels(id));
  assert.deepEqual(
    sample.map((l) => l.origin),
    [
      { x: 576, y: 366 },
      { x: 389, y: 290 },
      { x: 624, y: 367 },
    ],
  );
  assert.deepEqual(
    sample.map((l) => Math.round(Math.hypot(l.velocity.x, l.velocity.y))),
    [106, 135, 164],
  );
  assert.deepEqual(
    sample.map((l) => Math.round(l.velocity.x * 100)),
    [6115, 9451, -13009],
  );
  for (const seed of ['flydle:2026-06-30:v2', 'flydle:2026-07-01:v1', 'other:2026-06-30:v1'])
    assert.notDeepEqual(levels(seed), sample);
});
test('reflections preserve speed including negative travel and multiple bounces', () => {
  for (const [input, output] of [
    [0, 0],
    [1, 1],
    [-1, 1],
    [10, 10],
    [12, 8],
    [21, 1],
    [-92, 8],
    [102, 2],
  ] as const)
    assert.equal(reflect(input, 0, 10), output);
  assert.equal(reflect(3, 5, 15), 7);
  const diagonal = { ...first, origin: { x: 25, y: 21 }, velocity: { x: -752, y: -440 } };
  const corner = { ...diagonal, origin: { x: 776, y: 460 } };
  assert.deepEqual(position(corner, 1000), { x: 24, y: 20 });
  assert.deepEqual(position(corner, 1500), { x: 400, y: 240 });
  assert.deepEqual(position(corner, 10000), corner.origin);
  assert.deepEqual(position(diagonal, 1000), { x: 775, y: 459 });
  for (const l of sample)
    for (let t = 0; t <= 11000; t += 17) {
      const p = position(l, t);
      assert.ok(p.x >= 24 && p.x <= 776 && p.y >= 20 && p.y <= 460);
    }
});
test('phase boundaries are half-open', () => {
  assert.deepEqual(
    [0, 2999.999, 3000, 5999.99, 6000, 10999.99, 11000, 15000].map((ms) => phase(ms)),
    ['track', 'track', 'dark', 'dark', 'catch', 'catch', 'timeout', 'timeout'],
  );
});
test('client coordinates map to logical points with offsets and fractional scaling', () => {
  for (const scale of [0.326, 1, 2.1]) {
    const rect = { left: 20, top: 75, width: field.width * scale, height: field.height * scale };
    const p = mapInput({ x: rect.width / 2 + 20, y: rect.height / 4 + 75 }, rect)!;
    assert.ok(Math.abs(p.x - 400) < 1e-8 && Math.abs(p.y - 120) < 1e-8);
    assert.equal(mapInput({ x: 19, y: 100 }, rect), null);
    assert.equal(mapInput({ x: 100, y: rect.height + 76 }, rect), null);
  }
});
test('distance follows the body, eyes and wings, not a bounding circle', () => {
  const fly = { x: 0, y: 0 };
  for (const p of [fly, { x: 12, y: -4 }, { x: -17, y: -4 }, { x: -9, y: -13 }])
    assert.equal(distanceToFly(p, fly), 0);
  assert.ok(distanceToFly({ x: 17, y: 15 }, fly) > 0);
  // Rightmost eye ends at 190+34 in the SVG.
  assert.ok(Math.abs(distanceToFly({ x: 30, y: -3 }, fly) - 9.2) < 1e-6);
});
test('zones use center radii, points use nearest hitbox distance and timeout has no measurement', () => {
  const p = position(first, 6600);
  const attempt = (offset: number) => evaluate('r', first, 6600, { x: p.x - offset, y: p.y });
  assert.deepEqual(
    [0, 82, 82.1, 155, 155.01].map((d) => attempt(d).outcome),
    ['PERFECT', 'CAUGHT', 'CLOSE', 'CLOSE', 'MISS'],
  );
  assert.equal(attempt(0).points, 1000);
  assert.equal(attempt(155).points, 750);
  assert.ok(attempt(155.01).points < 750);
  assert.ok(attempt(110).points > 750);
  assert.ok(attempt(60).points > points(60));
  assert.ok(validResult(attempt(0)));
  const timeout = evaluate('r', first, 11000, null);
  assert.equal(timeout.points, 0);
  assert.equal(timeout.distance, null);
  assert.equal(timeout.outcome, 'MISS');
  assert.ok(!validResult({ ...timeout, outcome: 'OTHER' }));
});
test('falloff stays bounded and monotone across the whole field', () => {
  let previous = 1000;
  for (let d = 0; d <= Math.hypot(field.width, field.height); d += 0.125) {
    const value = points(d);
    assert.ok(value >= 0 && value <= previous);
    previous = value;
  }
  assert.equal(points(null), 0);
});

test('v3 angled rooms keep the fly inside at full speed and mirror its hitbox', () => {
  const daily = levels('flydle:2026-06-30:v3');
  assert.deepEqual(
    daily.map((l) => Math.round(Math.hypot(l.velocity.x, l.velocity.y))),
    [260, 310, 360],
  );
  assert.ok(daily.every((l) => l.size === 75));
  for (let day = 0; day < 100; day++) {
    const maps = levels('flydle:' + day + ':v3', { size: 84, speed: 450, watch: 8, wait: 6 });
    for (const level of maps) {
      assert.equal(
        level.cuts.reduce((sum, c) => sum + c.width * c.height * (c.diagonal ? 0.5 : 1), 0),
        (field.width * field.height) / 4,
      );
      for (let t = 0; t < 19000; t += 87) {
        const pt = motion(level, t);
        assert.ok(playable(pt, level.cuts, level.size - 0.001));
        assert.ok(pt.x >= 41.999 && pt.x <= 758.001 && pt.y >= 34.999 && pt.y <= 445.001);
        const next = motion(level, t + 0.001);
        assert.equal(pt.left, next.x < pt.x);
      }
    }
  }
  const l = {
    ...daily[0]!,
    origin: { x: 500, y: 240 },
    velocity: { x: 100, y: 0 },
    cuts: [{ left: true, top: true, width: 400, height: 240, diagonal: true }],
  };
  assert.equal(motion(l, 2600).left, false);
  assert.equal(motion(l, 2700).left, true);
  const fly = motion(l, 6600);
  const click = { x: fly.x - 28, y: fly.y - 6 };
  assert.equal(evaluate('1', l, 6600, click).distance, distanceToFly(click, fly, l.size, true));
});

test('v4 ramps up the missing area and saves slopes for occasional final rooms', () => {
  let slopes = 0;
  for (let day = 0; day < 200; day++) {
    const seed = 'flydle:' + day + ':v4';
    const maps = levels(seed, { size: 84, watch: 8, wait: 6, speed: 450 });
    assert.deepEqual(
      maps.map((l) => l.cuts),
      levels(seed).map((l) => l.cuts),
    );
    maps.forEach((l, i) => {
      const area =
        1 -
        l.cuts.reduce((n, c) => n + c.width * c.height * (c.diagonal ? 0.5 : 1), 0) /
          (field.width * field.height);
      assert.ok(
        i === 0
          ? area === 15 / 16
          : i === 1
            ? area >= 0.75 && area <= 0.9
            : area >= 0.5 && area <= 0.75,
      );
      if (l.cuts.some((c) => c.diagonal)) {
        assert.equal(i, 2);
        slopes++;
      }
      for (let t = 0; t < 19000; t += 123) {
        const pt = motion(l, t);
        assert.ok(playable(pt, l.cuts, l.size - 0.001));
        assert.ok(pt.x >= 41.999 && pt.x <= 758.001 && pt.y >= 34.999 && pt.y <= 445.001);
      }
    });
  }
  assert.ok(slopes > 20 && slopes < 80);
});
