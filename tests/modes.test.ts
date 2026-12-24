import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule, standings, modeHistory } from '../src/platform/modes.ts';
import { fresh, finish, start, LocalStore } from '../src/platform/storage.ts';
import { levels as watch } from '../src/games/hypnotize/simulation.ts';
import { levels as shots } from '../src/games/hoop-shot/simulation.ts';

const day = '2026-06-30';
test('everyone gets the same shuffled games, tiers and nonoverlapping sets', () => {
  const path = schedule('gauntlet', day),
    mega = schedule('mega-mashup', day);
  assert.deepEqual(path, schedule('gauntlet', day));
  assert.equal(path.length, 30);
  assert.equal(mega.length, 10);
  assert.equal(new Set(path.map((s) => s.game.id)).size, 30);
  const order = (date: string) => schedule('gauntlet', date).map((s) => s.title.id);
  assert.notDeepEqual(order(day), order('2026-07-01'));
  for (const tier of [1, 2, 3]) {
    const ten = path.slice((tier - 1) * 10, tier * 10);
    assert.ok(ten.every((s) => s.tier === tier && s.title.id !== 'high-moon'));
    assert.equal(new Set(ten.map((s) => s.title.id)).size, 10);
    for (const s of ten) {
      if (['hoop-shot', 'homerundle'].includes(s.title.id)) {
        assert.equal(s.game.rounds, tier === 1 ? 4 : 3);
        assert.equal(s.offset, [0, 4, 7][tier - 1]);
        if (s.title.id === 'hoop-shot') assert.equal(shots(s.seed).length, 10);
      } else if (s.title.id === 'hypnotize') assert.equal(watch(s.seed)[0]!.count, 10);
      else assert.equal(s.offset, tier - 1);
    }
  }
  for (const s of mega) {
    const last = path.find((t) => t.tier === 3 && t.title.id === s.title.id)!;
    assert.equal(s.tier, 3);
    assert.equal(s.seed, last.seed);
    assert.equal(s.game.rounds, last.game.rounds);
    assert.equal(s.offset, last.offset);
    assert.notEqual(s.game.id, last.game.id);
  }
});
test('750 clears a whole set, 749 ends the run and the other daily modes stay independent', () => {
  const db = new LocalStore(
    () => {
      throw Error('memory');
    },
    () => {},
  );
  for (const name of ['mega-mashup', 'gauntlet'] as const) {
    const stages = schedule(name, day);
    assert.equal(standings(name, stages, db).started, false);
    for (const [i, { game, title }] of stages.entries()) {
      let p = fresh(game, day);
      for (let j = 0; j < game.rounds; j++) {
        p = start(game, p);
        db.save(game, p);
        if (i <= 6) assert.equal(standings(name, stages, db).done, false);
        p = finish(p, {
          id: p.active!,
          points: j === game.rounds - 1 ? (i === 6 ? 749 : 750) : 0,
          outcome: 'TEST',
          distance: null,
        });
        db.save(game, p);
      }
      assert.deepEqual(db.load(title, day).rounds, []);
    }
    const result = standings(name, stages, db);
    assert.equal(result.done, true);
    const history = modeHistory(name, day, db);
    assert.equal(history.rows.length, 1);
    assert.equal(history.streak, 1);
    assert.equal(history.best?.points, result.points);
    assert.equal(result.failed, name === 'gauntlet');
    assert.equal(result.cleared, name === 'gauntlet' ? 6 : 10);
    assert.equal(result.points, (name === 'gauntlet' ? 7 : 10) * 750 - 1);
  }
});
test('Gauntlet best is ordered by clears and then by points across UTC dates', () => {
  const db = new LocalStore(
    () => {
      throw Error('memory');
    },
    () => {},
  );
  for (const [date, passes, score] of [
    ['2026-07-01', 29, 1000],
    ['2026-07-02', 30, 750],
    ['2026-07-03', 30, 800],
  ] as const) {
    const route = schedule('gauntlet', date);
    for (const [i, { game }] of route.entries()) {
      let p = fresh(game, date);
      for (let j = 0; j < game.rounds; j++) {
        p = start(game, p);
        p = finish(p, {
          id: p.active!,
          points: i < passes && j === 0 ? score : 0,
          outcome: 'TEST',
          distance: null,
        });
        db.save(game, p);
      }
    }
    const result = standings('gauntlet', route, db);
    assert.equal(result.cleared, passes);
    assert.equal(result.done, true);
    assert.equal(result.failed, passes < 30);
    assert.equal(modeHistory('gauntlet', date, db).best?.day, date);
  }
  const history = modeHistory('gauntlet', '2026-07-03', db);
  assert.equal(history.streak, 3);
  assert.equal(history.best?.points, 24000);
});
