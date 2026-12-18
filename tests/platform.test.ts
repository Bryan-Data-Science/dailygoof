import { test } from 'node:test';
import assert from 'node:assert/strict';
import { flydle as game } from '../src/games/flydle/meta.ts';
import {
  fresh,
  LocalStore,
  start,
  finish,
  summarize,
  total,
  type Progress,
} from '../src/platform/storage.ts';
import { adMode } from '../src/platform/ads.ts';
import { shareText } from '../src/platform/share.ts';

function memoryDisk() {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => m.set(k, v),
    removeItem: (k: string) => m.delete(k),
    clear: () => m.clear(),
  } satisfies Storage;
}
const day = '2026-07-01';
const attempt = (p: Progress) =>
  finish(p, { id: p.active!, points: 900, outcome: 'CAUGHT', distance: 17 });
function complete() {
  let p = fresh(game, day);
  for (let i = 0; i < 3; i++) p = attempt(start(game, p));
  return p;
}
test('attempt markers and results survive a fresh store; stale completions cannot replace them', () => {
  const disk = memoryDisk(),
    store = () =>
      new LocalStore(
        () => disk,
        () => assert.fail(),
      );
  const active = start(game, fresh(game, day));
  store().save(game, active);
  assert.deepEqual(store().load(game, day), active);
  assert.throws(() => start(game, active));
  const done = attempt(active);
  assert.throws(() => attempt(done));
  store().save(game, done);
  store().save(game, complete());
  store().save(game, complete());
  store().save(game, done);
  assert.throws(() => start(game, store().load(game, day)));
  assert.equal(total(store().load(game, day)), 2700);
  assert.deepEqual(store().stats(game, day), {
    played: 1,
    best: 2700,
    average: 2700,
    streak: 1,
    history: [{ day, score: 2700 }],
  });
  assert.equal(store().stats({ ...game, id: 'new' }, day).played, 0);
});
test('history counts completed UTC dates once, supports yesterday and skips gaps', () => {
  const history = [
    { day: '2026-06-27', score: 200 },
    { day: '2026-06-29', score: 900 },
    { day: '2026-06-30', score: 1000 },
    { day: '2026-06-30', score: 1000 },
  ];
  assert.equal(summarize(history, day).streak, 2);
  assert.equal(summarize(history, day).played, 3);
  assert.equal(summarize(history, '2026-07-02').streak, 0);
  assert.equal(summarize([...history, { day, score: 300 }], day).streak, 3);
  assert.equal(summarize(history, '2026-06-27').best, 200);
});
test('malformed data is rejected and v0 migrates without resetting an active attempt', () => {
  const disk = memoryDisk();
  let warned = false;
  const db = new LocalStore(
    () => disk,
    () => (warned = true),
  );
  const key = 'dailygoof:flydle:' + day;
  for (const raw of [
    '{',
    JSON.stringify({ ...complete(), schema: 999 }),
    JSON.stringify({ ...complete(), rounds: [{ points: -1 }] }),
  ]) {
    disk.setItem(key, raw);
    assert.deepEqual(db.load(game, day), fresh(game, day));
    assert.ok(warned);
  }
  disk.setItem(key, JSON.stringify({ ...fresh(game, day), schema: 0, started: true }));
  assert.deepEqual(db.load(game, day), start(game, fresh(game, day)));
  disk.setItem('dailygoof:settings', JSON.stringify({ schema: 0, muted: false }));
  assert.equal(db.settings().sound, true);
  db.setSound(false);
  assert.equal(db.settings().sound, false);
});
test('access and quota failures warn and preserve progress in memory', () => {
  for (const storage of [
    () => {
      throw Error();
    },
    () => ({
      ...memoryDisk(),
      setItem: () => {
        throw Error();
      },
    }),
  ]) {
    let warned = false;
    const db = new LocalStore(storage, () => (warned = true));
    db.save(game, complete());
    assert.equal(db.stats(game, day).played, 1);
    assert.ok(warned);
  }
});
test('spoiler-free text uses the configured URL only when available', () => {
  const lines = ['🟨 CAUGHT — 17.0 px'];
  const text = shareText(game, complete(), 1, lines);
  assert.match(text, /Flydle #182/);
  assert.match(text, /2,700 \/ 3,000/);
  assert.doesNotMatch(text, /https|velocity|origin/);
  assert.ok(
    shareText(game, complete(), 2, lines, 'https://example.org/games/flydle/').endsWith(
      'https://example.org/games/flydle/',
    ),
  );
});
test('ads stay off by default and ad-free overrides every placement', () => {
  assert.equal(adMode(false, false, 'below', true), 'off');
  assert.equal(adMode(false, true, 'below', false), 'placeholder');
  assert.equal(adMode(false, true, 'sidebar', false), 'off');
  assert.equal(adMode(false, true, 'sidebar', true), 'placeholder');
  for (const place of ['below', 'sidebar'] as const)
    assert.equal(adMode(true, true, place, true), 'off');
});
