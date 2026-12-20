import test from 'node:test';
import assert from 'node:assert/strict';
import {
  levels,
  vessel,
  classics,
  fountain,
  wild,
  cupHeight,
  firstDrop,
  poured,
  fillHeight,
} from '../src/games/half-empty/simulation.ts';
import { evaluate, validResult, fillText } from '../src/games/half-empty/scoring.ts';

const seed = 'half-empty:2026-06-30:v2';
test('daily cup shapes and flow are reproducible and drawn from the right round', () => {
  assert.deepEqual(
    levels(seed).map((l) => [l.cup.shape, l.duration]),
    [
      ['Party cup', 5315],
      ['Fountain', 4633],
      ['Beehive', 3414],
    ],
  );
  const days = Array.from({ length: 120 }, (_, i) => levels('half-empty:' + i + ':v2'));
  for (const [round, shapes] of [classics, fountain, wild].entries()) {
    assert.deepEqual(new Set(days.map((d) => d[round]!.cup.shape)), new Set<string>(shapes));
  }
});
test('the fill follows the volume of the visible profile, with a different midpoint for each shape', () => {
  const half = (shape: Parameters<typeof vessel>[0]) => {
    const cup = vessel(shape);
    return fillHeight(cup, cup.capacity / 2);
  };
  assert.ok(Math.abs(half('Cylinder') - cupHeight / 2) < 1e-7);
  const party = vessel('Party cup');
  const mid = half('Party cup');
  // Radius cubed varies linearly with volume in a conical cup.
  const expected = ((Math.cbrt((64 ** 3 + 98 ** 3) / 2) - 64) * cupHeight) / 34;
  assert.ok(Math.abs(mid - expected) < 0.01);
  assert.ok(party.volume[cupHeight / 2]! < party.capacity / 2);
  for (const name of fountain) assert.ok(half(name) > cupHeight * 0.6);
  assert.ok(half('Pear') < cupHeight * 0.4);
  assert.ok(half('Hourglass') > cupHeight * 0.65);
  for (const name of [...classics, ...fountain, ...wild]) {
    const cup = vessel(name);
    assert.equal(fillHeight(cup, 0), 0);
    assert.equal(fillHeight(cup, cup.capacity), cupHeight);
    for (let i = 1; i < cup.volume.length; i++) {
      assert.ok(cup.volume[i]! > cup.volume[i - 1]!);
      assert.equal(fillHeight(cup, cup.volume[i]!), i);
    }
  }
});
test('scoring uses cup capacity, rejects interruptions, and only counts liquid after the first drop', () => {
  for (const [i, l] of levels(seed).entries()) {
    const at = (fraction: number) =>
      firstDrop + (l.duration * (1.2 - Math.sqrt(1.44 - 0.8 * fraction))) / 0.4;
    const score = (fraction: number) => evaluate('round', l, at(fraction), true);
    assert.equal(poured(l, firstDrop), 0);
    assert.equal(evaluate('round', l, 100, true).points, 0);
    assert.ok(Math.abs(poured(l, at(0.5)) - l.cup.capacity / 2) < 1e-7);
    assert.equal(fillText(score(0.5)), '50%');
    assert.equal(score(0.5).points, 1000);
    assert.equal(score(0.49).outcome, 'PERFECT');
    assert.equal(score(0.51).outcome, 'PERFECT');
    assert.equal(score(0.48).outcome, 'SHORT');
    assert.equal(score(0.52).outcome, 'OVER');
    assert.equal(score(0.48).points, score(0.52).points);
    for (let j = 1; j <= 50; j++) {
      assert.ok(score(j / 100).points >= score((j - 1) / 100).points);
      assert.ok(validResult(score(j / 100)));
    }
    const slow = levels(seed, { flow: 50 })[i]!;
    assert.equal(slow.cup.shape, l.cup.shape);
    assert.equal(slow.duration, 2 * l.duration);
    assert.equal(poured(l, l.clock.end), l.cup.capacity);
    assert.equal(evaluate('round', l, l.clock.end, true).outcome, 'SPILL');
    assert.equal(evaluate('round', l, at(0.5), null).points, 0);
  }
});

test('v3 varies the actual halfway level for every silhouette and keeps ridges aligned', () => {
  const mids = new Map<string, Set<number>>();
  for (let i = 0; i < 180; i++) {
    const key = 'half-empty:' + i + ':v3';
    const day = levels(key);
    assert.deepEqual(day, levels(key));
    for (const { cup } of day) {
      const half = fillHeight(cup, cup.capacity / 2);
      if (!mids.has(cup.shape)) mids.set(cup.shape, new Set());
      mids.get(cup.shape)!.add(Math.round(half));
      if (cup.shape === 'Party cup') {
        const taper = (cup.radius.at(-1)! - cup.radius[0]!) / 34;
        assert.ok(taper >= 0.75 && taper <= 1.25);
      }
      if (cup.shape === 'Fountain') {
        const [start, end] = cup.ridges;
        assert.ok(start! >= 0.25 && start! <= 0.4);
        assert.ok(
          cup.radius[Math.ceil(end! * cupHeight)]! - cup.radius[Math.floor(start! * cupHeight)]! >
            28,
        );
      }
    }
  }
  assert.equal(mids.size, 11);
  for (const [name, heights] of mids) assert.ok(heights.size > 2, name);
});
