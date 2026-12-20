import { mountRounds } from '../../platform/rounds.ts';
import { fishin as game } from './meta.ts';
import { defaults, levels, newLine, type Level, type Catch } from './simulation.ts';
import { evaluate, validResult, recap, type Result } from './scoring.ts';
import { listen } from './input.ts';
import { renderer } from './renderer.ts';
export function mount() {
  const line = newLine(),
    view = renderer(line);
  mountRounds<Level, Result, typeof defaults, Catch>({
    game,
    defaults,
    levels,
    view,
    evaluate,
    validResult,
    draw: view.draw,
    resolved: view.resolved,
    listenForCatch: (field, level, start, _settle, signal) =>
      listen(field, level, start, line, signal),
    distanceText: recap,
    shareLine: (r) => (r.gold ? '⭐' : '🐟') + ' ' + recap(r) + ' · ' + r.points + ' pts',
    practiceLabel: (_, i) => 'Cast ' + (i + 1) + ' · Slow the descent to leave more time to steer.',
    music: (audio) => audio.track('/games/fishin/theme.mp3'),
  });
}
