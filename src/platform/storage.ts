import { challengeId, utcDay, DAY_MS } from './daily.ts';
import type { Game } from './games.ts';

export interface Round {
  id: string;
  points: number;
  outcome: string;
  distance: number | null;
}
export interface Progress<R extends Round = Round> {
  schema: 1;
  game: string;
  day: string;
  challenge: string;
  rounds: R[];
  active: string | null;
  activeUntil?: number;
}
export interface Settings {
  schema: 1;
  sound: boolean;
}
export interface Stats {
  played: number;
  streak: number;
  best: number;
  average: number;
  history: { day: string; score: number }[];
}
export interface ProgressStore {
  load(game: Game, day: string): Progress;
  save(game: Game, progress: Progress): void;
}
export interface SettingsStore {
  settings(): Settings;
  setSound(value: boolean): void;
}
export interface StatisticsStore {
  stats(game: Game, today: string): Stats;
}

const prefix = 'dailygoof:';
const key = (game: Game, day: string) => prefix + game.id + ':' + day;
const validDay = (value: string) =>
  /^\d{4}-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value)) &&
  utcDay(Date.parse(value)) === value;
export const total = (progress: Progress) => progress.rounds.reduce((sum, r) => sum + r.points, 0);
export const roundId = (p: Progress, index = p.rounds.length) => p.challenge + ':' + (index + 1);

export function fresh<R extends Round = Round>(game: Game, day: string): Progress<R> {
  return {
    schema: 1,
    game: game.id,
    day,
    challenge: challengeId(game.id, day, game.version),
    rounds: [],
    active: null,
  };
}
export function start<R extends Round>(
  game: Game,
  p: Progress<R>,
  activeUntil?: number,
): Progress<R> {
  if (p.active || p.rounds.length >= game.rounds) throw new Error('Round unavailable');
  return { ...p, active: roundId(p), ...(activeUntil ? { activeUntil } : {}) };
}
export function finish<R extends Round>(p: Progress<R>, round: R): Progress<R> {
  if (!p.active || round.id !== p.active) throw new Error('No matching attempt');
  const { activeUntil: _, ...saved } = p;
  return { ...saved, active: null, rounds: [...p.rounds, round] };
}

function decode(raw: string, game: Game, day: string): Progress | null {
  try {
    const p = JSON.parse(raw);
    // v0 stored the in-flight flag instead of the stable attempt ID.
    if (p.schema === 0) {
      p.schema = 1;
      p.active = p.started ? roundId(p) : null;
      delete p.started;
    }
    if (
      p.schema !== 1 ||
      p.game !== game.id ||
      p.day !== day ||
      !validDay(day) ||
      typeof p.challenge !== 'string' ||
      !p.challenge.startsWith(game.id + ':' + day + ':v') ||
      p.challenge.split(':').length !== 3 ||
      (p.activeUntil !== undefined && !Number.isFinite(p.activeUntil)) ||
      !/:v[1-9]\d*$/.test(p.challenge) ||
      !Array.isArray(p.rounds) ||
      p.rounds.length > game.rounds ||
      !(p.active === null || (p.rounds.length < game.rounds && p.active === roundId(p)))
    )
      return null;
    return p.rounds.every(
      (r: Round, i: number) =>
        r.id === roundId(p, i) &&
        typeof r.outcome === 'string' &&
        Number.isInteger(r.points) &&
        r.points >= (game.minPoints ?? 0) &&
        r.points <=
          (game.id === 'homerundle' && /:v[12]$/.test(p.challenge) ? 5000 : game.maxPoints) &&
        (r.distance === null || (Number.isFinite(r.distance) && r.distance >= 0)),
    )
      ? p
      : null;
  } catch {
    return null;
  }
}

export function summarize(history: Stats['history'], today: string): Stats {
  const byDate = new Map(
    history.filter((row) => row.day <= today).map((row) => [row.day, row.score]),
  );
  let date = Date.parse(today),
    streak = 0,
    best = -Infinity,
    sum = 0;
  if (!byDate.has(today)) date -= DAY_MS;
  while (byDate.has(utcDay(date))) {
    streak++;
    date -= DAY_MS;
  }
  for (const score of byDate.values()) {
    best = Math.max(best, score);
    sum += score;
  }
  const played = byDate.size;
  return {
    played,
    best: played ? best : 0,
    average: played ? Math.round(sum / played) : 0,
    streak,
    history: [...byDate]
      .map(([day, score]) => ({ day, score }))
      .sort((a, b) => b.day.localeCompare(a.day)),
  };
}

// Keep a memory mirror of writes so a failed quota or blocked storage never stops a round.
export class LocalStore implements ProgressStore, SettingsStore, StatisticsStore {
  private memory = new Map<string, string>();
  private failed = new Set<string>();
  private disk?: Storage;
  private warn: () => void;
  constructor(storage: () => Storage, warn: () => void) {
    this.warn = warn;
    try {
      this.disk = storage();
    } catch {
      warn();
    }
  }
  private read(k: string) {
    try {
      if (this.disk && !this.failed.has(k)) return this.disk.getItem(k);
    } catch {
      this.warn();
    }
    return this.memory.get(k) ?? null;
  }
  private write(k: string, record: Progress | Settings) {
    const raw = JSON.stringify(record);
    this.memory.set(k, raw);
    try {
      this.disk?.setItem(k, raw);
      this.failed.delete(k);
    } catch {
      this.failed.add(k);
      this.warn();
    }
  }
  load(game: Game, day: string) {
    const raw = this.read(key(game, day));
    const data = raw && decode(raw, game, day);
    if (raw && !data) this.warn();
    return data || fresh(game, day);
  }
  save(game: Game, p: Progress) {
    const prev = this.load(game, p.day);
    if (prev.rounds.length === game.rounds || prev.rounds.length > p.rounds.length) return;
    this.write(key(game, p.day), p);
  }
  settings(): Settings {
    try {
      const data = JSON.parse(this.read(prefix + 'settings') || 'null');
      if (data?.schema === 0 && typeof data.muted === 'boolean')
        return { schema: 1, sound: !data.muted };
      if (data?.schema === 1 && typeof data.sound === 'boolean') return data;
    } catch {
      this.warn();
    }
    return { schema: 1, sound: false };
  }
  setSound(sound: boolean) {
    this.write(prefix + 'settings', { schema: 1, sound });
  }
  stats(game: Game, today: string) {
    const keys = new Set(this.memory.keys());
    try {
      if (this.disk) for (let i = 0; i < this.disk.length; i++) keys.add(this.disk.key(i) ?? '');
    } catch {
      this.warn();
    }
    const rows: Stats['history'] = [];
    for (const k of keys) {
      if (!k.startsWith(prefix + game.id + ':')) continue;
      const day = k.slice(-10);
      if (!validDay(day) || k !== key(game, day)) continue;
      const data = this.load(game, day);
      if (data.rounds.length === game.rounds) rows.push({ day, score: total(data) });
    }
    return summarize(rows, today);
  }
}
let instance: LocalStore | undefined;
export const browserStore = () =>
  (instance ??= new LocalStore(
    () => window.localStorage,
    () => {
      const el = document.querySelector<HTMLElement>('#storage-note');
      if (el) el.hidden = false;
    },
  ));
