import { mountRounds } from '../../platform/rounds.ts';
import { halfEmpty as game } from './meta.ts';
import { defaults, levels, type Level } from './simulation.ts';
import { evaluate, validResult, fillText, symbols, type Result } from './scoring.ts';
import { listenForPour } from './input.ts';
import { renderer } from './renderer.ts';

export function mount() {
  const view = renderer();
  mountRounds<Level, Result, typeof defaults, true>({
    game,
    waitForInput: true,
    defaults,
    levels,
    evaluate,
    validResult,
    view,
    draw: view.draw,
    listenForCatch: listenForPour,
    timeoutInput: true,
    distanceText: fillText,
    shareLine: (r) => symbols[r.outcome] + ' ' + r.outcome + ' · ' + r.points + ' pts',
    practiceLabel: (_, i) => 'Round ' + (i + 1) + ' · Lower the flow to give yourself more time.',
    music: (audio) => audio.track('/games/half-empty/theme.mp3'),
  });
}
