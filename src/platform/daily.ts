export const DAY_MS = 86400000;
const epoch = Date.UTC(2026, 0, 1);
export const utcDay = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
export const nextReset = (ms = Date.now()) => (Math.floor(ms / DAY_MS) + 1) * DAY_MS;
export const dayNumber = (day: string) =>
  String(1 + (Date.parse(day) - epoch) / DAY_MS).padStart(3, '0');
export const challengeId = (game: string, day: string, version: number) =>
  [game, day, 'v' + version].join(':');

export function timeLeft(now: number) {
  const seconds = Math.ceil((nextReset(now) - now) / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}

// FNV-1a over UTF-16 code units, then Mulberry32. All arithmetic in the mixer is 32-bit.
export function randomSequence(seed: string) {
  let state = 2166136261;
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
