import { mountRounds } from '../../platform/rounds.ts';
import { highMoon as game } from './meta.ts';
import { defaults, levels, type Level, type Shot } from './simulation.ts';
import { evaluate, validResult, recap, type Result } from './scoring.ts';
import { renderer } from './renderer.ts';
import { listen } from './input.ts';

export function mount() {
  const shots: Shot[] = [];
  const view = renderer(shots);
  mountRounds<Level, Result, typeof defaults, Shot[]>({
    game,
    defaults,
    levels,
    view,
    evaluate,
    validResult,
    draw: view.draw,
    timeoutInput: shots,
    listenForCatch: (field, level, started, _settle, signal) =>
      listen(field, level, started, shots, signal),
    distanceText: recap,
    shareLine: (r) =>
      (r.outcome === 'PERFECT' ? '🌕' : r.outcome === 'CLEAN' ? '🌔' : '🌑') +
      ' ' +
      recap(r) +
      ' · ' +
      r.points +
      ' pts',
    practiceLabel: (_, i) => 'Round ' + (i + 1) + ' · Lower the pace for longer appearances.',
    music: (audio) => audio.track('/games/high-moon/theme.mp3'),
  });
}
