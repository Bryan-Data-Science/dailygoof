import test from 'node:test';
import assert from 'node:assert/strict';
import * as cat from '../src/games/cat-burglar/simulation.ts';
import * as wave from '../src/games/wave-jumper/simulation.ts';
import * as watch from '../src/games/hypnotize/simulation.ts';
test('the crane catches the walker at landing, including negative scores', () => {
  const stages = cat.levels('cats');
  assert.equal(
    stages[0]!.walkers.some((w) => w.person),
    false,
  );
  for (const [i, l] of stages.entries()) {
    assert.equal(
      l.walkers.some((w) => w.person),
      i > 0,
    );
    assert.equal(
      l.walkers.some((w) => w.dir === -1),
      i > 0,
    );
    for (const w of l.walkers) {
      const at = w.crossing + l.cycle - l.fall;
      if (at >= 12000) continue;
      assert.equal(cat.sample(l, at + l.fall, [at]).result, undefined);
      assert.equal(cat.sample(l, l.clock.end, [at]).result?.points, w.person ? -1000 : 1000);
    }
    assert.equal(cat.sample(l, l.clock.end, []).result?.points, 0);
  }
  assert.deepEqual(cat.defaults, { walk: 160, crane: 125 });
  assert.deepEqual(
    stages.map((l) => [l.walkers.length, l.walkers.filter((w) => w.person).length]),
    [
      [6, 0],
      [8, 3],
      [14, 9],
    ],
  );
  assert.equal(stages[1]!.speed, stages[2]!.speed);
  const fast = cat.levels('cats', { crane: 125, walk: 150 })[0]!;
  assert.equal(fast.fall, 800);
  assert.equal(fast.speed, 171);
});
test('a correctly timed jump clears every wave in all three 10-second levels', () => {
  for (let day = 0; day < 60; day++) {
    const levels = wave.levels(String(day));
    for (const [i, l] of levels.entries()) {
      const old = wave.levels('wave-jumper:' + day + ':v1')[i]!;
      assert.ok(l.height > old.height && l.speed > old.speed);
      assert.ok(l.arrivals.length >= old.arrivals.length);
      assert.equal(wave.crash(l, l.arrivals[0]!, [l.arrivals[0]! - 120]), l.arrivals[0]);
      const taps = l.arrivals.map((t) => t - wave.jumpTime / 2);
      assert.ok(taps.every((at, i) => !i || at - taps[i - 1]! >= wave.jumpTime));
      assert.equal(wave.sample(l, 9999, taps).result, undefined);
      assert.equal(wave.sample(l, 10000, taps).result?.points, 1000);
      assert.equal(wave.sample(l, 10000, taps.slice(1)).result?.outcome, 'SPLASH!');
    }
  }
});
test('the watch crosses at the scoring time and stops on a miss or 100', () => {
  const [l] = watch.levels('one');
  assert.ok(l);
  assert.notEqual(l.interval, watch.levels('two')[0]!.interval);
  const taps = l.crossings;
  const gaps = taps.slice(1).map((at, i) => at - taps[i]!);
  assert.ok(gaps.every((v, i) => !i || v < gaps[i - 1]!));
  assert.ok(gaps.at(-1)! < gaps[0]! * 0.4);
  assert.ok(taps.length === 100);
  for (const t of taps) assert.ok(Math.abs(watch.angle(l, t)) < 0.0001);
  assert.equal(watch.sample(l, l.clock.end, taps).result?.points, 1000);
  assert.equal(watch.sample(l, l.clock.end, taps.slice(0, 17)).result?.points, 170);
  assert.equal(watch.sample(l, l.first + 140, [l.first, l.first + 140]).result?.points, 10);
});
test('Hypnotize accepts the exact 55 ms edge and rejects a tap 1 ms beyond it', () => {
  const l = watch.levels('hypnotize:2026-07-05:v3')[0]!;
  assert.ok(l.interval >= 1000 && l.interval <= 1150);
  for (const side of [-1, 1]) {
    assert.equal(watch.sample(l, l.first + 100, [l.first + 55 * side]).phase, '1 / 100');
    assert.equal(watch.sample(l, l.first + 100, [l.first + 56 * side]).result?.points, 0);
  }
});
