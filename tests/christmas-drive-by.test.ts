import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  arrival,
  flight,
  predict,
  bottom,
  drop,
  type Drop,
} from '../src/games/christmas-drive-by/simulation.ts';
import { evaluate, validResult } from '../src/games/christmas-drive-by/scoring.ts';
const seed = 'christmas-drive-by:2026-12-24:v1';
const daily = levels(seed);

test('Christmas routes are reproducible with 20 designs and three distinct flight profiles', () => {
  assert.deepEqual(daily, levels(seed));
  assert.deepEqual(daily[0]!.houses[0], { x: 652, design: 2, top: 320, width: 80 });
  assert.notDeepEqual(daily, levels('christmas-drive-by:2026-12-25:v1'));
  assert.equal(new Set(daily.flatMap((l) => l.houses.map((h) => h.design))).size, 20);
  for (const l of daily) {
    assert.equal(l.houses.length, 10);
    assert.equal(new Set(l.houses.map((h) => h.design)).size, 10);
    assert.equal(new Set(l.houses.map((h) => h.width)).size, 5);
    assert.ok(new Set(l.houses.map((h) => h.top)).size >= 5);
  }
  assert.ok(daily[1]!.speed > daily[0]!.speed);
  assert.equal(daily[2]!.speed, daily[1]!.speed);
  for (const l of daily.slice(0, 2)) assert.deepEqual(flight(l, 0), flight(l, 760));
  assert.ok(flight(daily[2]!, 0).vy > 0 && flight(daily[2]!, 1700).vy < 0);
});
test('every chimney is reachable even at the extremes of practice speed', () => {
  for (const speed of [65, 100, 125]) {
    for (let day = 1; day <= 31; day++) {
      for (const l of levels('christmas-drive-by:2026-12-' + String(day).padStart(2, '0') + ':v1', {
        speed,
      })) {
        const drops: Drop[] = [];
        let start = 0;
        for (const [i, h] of l.houses.entries()) {
          const end = arrival(l, h);
          let t = start;
          while (t < end && predict(l, i, t).offset < 0) t += 8;
          const d = drop(l, drops, t)!;
          assert.equal(d.index, i);
          assert.ok(d.hit);
          assert.ok(Math.abs(bottom(l, t, d.land) - h.top) < 1e-6);
          start = end + 1;
        }
        const r = evaluate('flight', l, l.clock.end, drops);
        assert.equal(r.points, 1000);
        assert.ok(validResult(r));
      }
    }
  }
});
test('one gift per chimney, with early, late, skipped and interrupted deliveries', () => {
  const level = daily[0]!;
  const drops: Drop[] = [];
  assert.equal(drop(level, drops, -1), undefined);
  assert.ok(drop(level, drops, 1)!.offset < 0);
  assert.equal(drop(level, drops, 1300), undefined);
  assert.ok(drop(level, drops, arrival(level, level.houses[1]!) - 5)!.offset > 0);
  const center = arrival(level, level.houses[3]!);
  const gift = drop(level, drops, center - 600)!;
  assert.equal(gift.index, 3);
  assert.ok(gift.hit);
  assert.equal(drop(level, drops, level.clock.end), undefined);
  assert.equal(evaluate('flight', level, gift.land - 1, drops).points, 0);
  assert.equal(evaluate('flight', level, gift.land, drops).points, 100);
  const missed = evaluate('flight', level, level.clock.end, null);
  assert.equal(missed.points, 0);
  assert.ok(!validResult({ ...missed, points: 100 }));
});
