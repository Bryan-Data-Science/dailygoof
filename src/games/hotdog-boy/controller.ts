import { mountRounds } from '../../platform/rounds.ts';
import { hotdogBoy as game } from './meta.ts';
import { defaults, levels, type Level } from './simulation.ts';
import { evaluate, validResult, timingText, symbols, type Result } from './scoring.ts';
import { listenForCatch } from './input.ts';
import { renderer } from './renderer.ts';
export function mount() {
  const view = renderer();
  mountRounds<Level, Result, typeof defaults, true>({
    game,
    defaults,
    levels,
    evaluate,
    validResult,
    listenForCatch,
    view,
    draw: view.draw,
    distanceText: timingText,
    shareLine: (r) => symbols[r.outcome] + ' ' + r.outcome + ' · ' + r.points + ' pts',
    music: (sounds) => sounds.track('/games/hotdog-boy/theme.mp3'),
  });
}
