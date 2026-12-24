import { challengeId, randomSequence } from './daily.ts';
import { availableGames, type Game } from './games.ts';
import { total, summarize, type StatisticsStore, type ProgressStore } from './storage.ts';

export const modes = [
  {
    id: 'mega-mashup',
    name: 'Mega Mashup',
    description: 'Take on every final level. Add all ten scores for one daily total.',
  },
  {
    id: 'gauntlet',
    name: 'The Gauntlet',
    description: 'Clear 750 points per game to stay alive. How far can you get in 30 plays?',
  },
] as const;
export type Mode = (typeof modes)[number]['id'];
export const minimum = 750;
export interface Stage {
  title: Game;
  game: Game;
  day: string;
  seed: string;
  tier: number;
  offset: number;
}

// Each stage has its own attempt ledger. Its actual game seed is shared with
// the standalone game, even when its stage number changes tomorrow.
export function schedule(mode: Mode, day: string): Stage[] {
  const id = challengeId(mode, day, 1);
  return (mode === 'gauntlet' ? [1, 2, 3] : [3]).flatMap((tier) => {
    const random = randomSequence(id + ':' + tier);
    const order = [...availableGames].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j]!, order[i]!];
    }
    return order.map((title) => {
      const set = title.id === 'hoop-shot' || title.id === 'homerundle';
      const watch = title.id === 'hypnotize';
      const offset = set ? [0, 4, 7][tier - 1]! : watch ? 0 : tier - 1;
      const rounds = set ? (tier === 1 ? 4 : 3) : 1;
      const suffix = watch ? ':tier-' + tier : title.id === 'hoop-shot' ? ':series' : '';
      return {
        title,
        tier,
        day,
        offset,
        seed: challengeId(title.id, day, title.version) + suffix,
        game: { ...title, id: mode + '-v1-' + tier + '-' + title.id, rounds },
      };
    });
  });
}

export function standings(mode: Mode, stages: Stage[], store: ProgressStore) {
  const scores: number[] = [];
  let points = 0,
    failed = false,
    started = false;
  for (const { game, day } of stages) {
    const p = store.load(game, day);
    started ||= !!p.active || p.rounds.length > 0;
    const score = total(p);
    points += score;
    if (p.rounds.length < game.rounds) break;
    scores.push(score);
    if (mode === 'gauntlet' && score < minimum) {
      failed = true;
      break;
    }
  }
  return {
    scores,
    points,
    started,
    failed,
    cleared: scores.length - Number(failed),
    done: failed || scores.length === stages.length,
  };
}

// A completed run always has at least one finished entry in its opening
// tier. Derive history from those dates so reloads cannot count a run twice.
export function modeHistory(mode: Mode, day: string, store: ProgressStore & StatisticsStore) {
  const dates = new Set<string>();
  for (const { game } of schedule(mode, day).slice(0, availableGames.length)) {
    for (const saved of store.stats(game, day).history) dates.add(saved.day);
  }
  const rows = [...dates]
    .sort()
    .reverse()
    .flatMap((date) => {
      const result = standings(mode, schedule(mode, date), store);
      return result.done ? [{ day: date, cleared: result.cleared, points: result.points }] : [];
    });
  const best = rows.toSorted(
    (a, b) => (mode === 'gauntlet' ? b.cleared - a.cleared : 0) || b.points - a.points,
  )[0];
  const { streak } = summarize(
    rows.map((row) => ({ day: row.day, score: row.points })),
    day,
  );
  return { rows, best, streak };
}
