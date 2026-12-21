import { arcadeView, timestamp } from './arcadeView.ts';
import { mountRounds } from './rounds.ts';
import { numberText, type Game } from './games.ts';
import type { Round } from './storage.ts';
import type { soundEffects } from './sound.ts';

type Level = { clock: { end: number } };
export type State = {
  phase: string;
  cue?: number;
  result?: { outcome: string; points: number; detail: string };
};
type Result = Round & { detail: string };
export function mountTapGame<L extends Level, S extends Record<string, number>>(
  game: Game,
  defaults: S,
  levels: (seed: string, settings: S) => L[],
  sample: (level: L, t: number, taps: number[]) => State,
  paint: (level: L, t: number, taps: number[]) => void,
  valid: (r: Round) => boolean,
  options: { singleAction?: string; cooldown?: number; initialPhase?: string } = {},
) {
  const ui = arcadeView(game, 'Level', 'Start');
  const taps: number[] = [];
  const call = document.createElement('strong');
  call.className = 'tap-call';
  ui.fieldEl.append(call);
  const press = document.createElement('button');
  press.className = 'drop-key';
  press.textContent = options.singleAction ?? '';
  press.hidden = true;
  if (options.singleAction) ui.fieldEl.append(press);
  let state: State = { phase: '' };
  function draw(level: L, t: number, sound: ReturnType<typeof soundEffects> | null) {
    ui.board.dataset.phase = 'playing';
    const next = sample(level, t, taps);
    if (next.cue && next.cue !== state.cue) sound?.play(next.cue);
    state = next;
    if (ui.phase.textContent !== state.phase) ui.phase.textContent = state.phase;
    press.hidden = !!taps.length;
    paint(level, t, taps);
  }
  mountRounds<L, Result, S, number[]>({
    game,
    defaults,
    levels: (seed, s = defaults) => levels(seed, s),
    view: {
      ...ui,
      ready(p, l) {
        ui.ready(p);
        taps.length = 0;
        call.hidden = press.hidden = true;
        state = { phase: '' };
        ui.phase.textContent = options.initialPhase ?? 'Get ready';
        ui.hint.textContent = game.description;
        paint(l, 0, taps);
      },
      reveal(p) {
        const r = p.rounds.at(-1)!;
        ui.reveal(p, r.detail);
        press.hidden = true;
        call.hidden = false;
        call.textContent = r.outcome;
        call.dataset.type = r.outcome;
      },
    },
    evaluate(id, l, t, input) {
      const result = input ? sample(l, t, input).result : undefined;
      return {
        id,
        distance: null,
        ...(result ?? { points: 0, outcome: 'MISS', detail: 'Interrupted' }),
      };
    },
    validResult: (r): r is Result => typeof (r as Result).detail === 'string' && valid(r),
    draw,
    resolved: () => (state.result ? taps : undefined),
    listenForCatch(field, level, started, _settle, signal) {
      function tap(e: Event) {
        const start = started();
        if (start === null || document.querySelector('dialog[open]')) return;
        const t = timestamp(e) - start;
        if (t < 0 || t >= level().clock.end || state.result) return;
        e.preventDefault();
        if (options.singleAction && taps.length) return;
        if (t - (taps.at(-1) ?? -Infinity) < (options.cooldown ?? 70)) return;
        taps.push(t);
      }
      field.addEventListener(
        'pointerdown',
        (e) => {
          if (e.isPrimary && e.button === 0) tap(e);
        },
        { signal },
      );
      window.addEventListener(
        'keydown',
        (e) => {
          if (
            !e.repeat &&
            e.code === 'Space' &&
            !(e.target instanceof HTMLElement && e.target.closest('input,button,a,dialog'))
          )
            tap(e);
        },
        { signal },
      );
      press.addEventListener(
        'click',
        (e) => {
          if (!e.detail) tap(e);
        },
        { signal },
      );
    },
    distanceText: (r) => r.detail,
    shareLine: (r) => r.outcome + ' · ' + numberText(r.points) + ' pts',
    practiceLabel: (_, i) => 'Practice · Level ' + (i + 1),
    music: (audio) => audio.track('/games/' + game.id + '/theme.mp3'),
  });
}
