import { mountRounds } from '../../platform/rounds.ts';
import { hoopShot as game } from './meta.ts';
import { defaults, levels, newAim, type Level, type Shot } from './simulation.ts';
import { evaluate, validResult, recap, type Result } from './scoring.ts';
import { listen } from './input.ts';
import { renderer } from './renderer.ts';
export function mount() {
  const aim = newAim(),
    view = renderer(aim);
  mountRounds<Level, Result, typeof defaults, Shot>({
    game,
    waitForInput: true,
    defaults,
    levels,
    view,
    evaluate,
    validResult,
    draw: view.draw,
    resolved: view.resolved,
    listenForCatch: (field, level, start, _settle, signal, begin) =>
      listen(field, level, start, signal, begin, aim, view.preview),
    distanceText: recap,
    shareLine: (r) => (r.points ? '🏀' : '○') + ' ' + r.outcome + ' · ' + recap(r),
    practiceLabel: (_, i) => 'Shot ' + (i + 1) + ' · A longer drag gives finer control.',
    music: (audio) => audio.track('/games/hoop-shot/theme.mp3'),
  });
}
