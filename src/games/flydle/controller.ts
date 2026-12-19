import { mountRounds } from '../../platform/rounds.ts';
import { get } from '../../platform/roundResults.ts';
import { flyTune } from './music.ts';
import { flydle as game } from './meta.ts';
import { defaults, phase, levels, type Level, type Point } from './simulation.ts';
import { distanceText, evaluate, validResult, symbols, type Result } from './scoring.ts';
import { renderer } from './renderer.ts';
import { listenForCatch } from './input.ts';

export function mount() {
  const view = renderer();
  mountRounds<Level, Result, typeof defaults, Point>({
    game,
    defaults,
    levels,
    validResult,
    evaluate,
    distanceText,
    view,
    listenForCatch,
    shareLine: (r) => symbols[r.outcome] + ' ' + r.outcome + ' — ' + distanceText(r),
    practiceLabel: (s, i) => s.speed + 50 * i + ' px/s this round',
    music: (sounds, i) => {
      sounds.music((ctx) => flyTune(ctx, i), i);
      sounds.buzzing(view.board.dataset.phase === 'track');
    },
    draw(level, elapsed, sounds) {
      const state = phase(elapsed, level.clock);
      if (state === 'timeout') return;
      if (sounds && state !== view.board.dataset.phase) {
        sounds.buzzing(state === 'track');
        if (state === 'dark') sounds.play(320);
        if (state === 'catch') sounds.play(770, 920);
      }
      view.showPhase(state, elapsed, level);
    },
    load: () => get<HTMLImageElement>('#kitchen').decode(),
  });
}
