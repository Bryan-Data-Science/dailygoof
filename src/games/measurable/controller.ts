import { mountRounds } from '../../platform/rounds.ts';
import { measurable as game } from './meta.ts';
import { defaults, levels, type Level } from './simulation.ts';
import { evaluate, validResult, split, symbols, type Result } from './scoring.ts';
import { listenForPour } from './input.ts';
import { renderer } from './renderer.ts';

export function mount() {
  const view = renderer();
  mountRounds<Level, Result, typeof defaults, true>({
    game,
    defaults,
    levels,
    evaluate,
    validResult,
    view,
    draw: view.draw,
    listenForCatch: listenForPour,
    timeoutInput: true,
    distanceText: split,
    shareLine: (r) => symbols[r.outcome] + ' ' + r.outcome + ' · ' + r.points + ' pts',
    practiceLabel: (_, i) => 'Round ' + (i + 1) + ' · Lower the flow to give yourself more time.',
    music: (audio) => audio.track('/games/measurable/theme.mp3'),
  });
}
