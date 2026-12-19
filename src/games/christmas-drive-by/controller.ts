import { mountRounds } from '../../platform/rounds.ts';
import { christmasDriveBy as game } from './meta.ts';
import { defaults, levels, type Level, type Drop } from './simulation.ts';
import { evaluate, validResult, recap, type Result } from './scoring.ts';
import { renderer } from './renderer.ts';
import { listen } from './input.ts';
export function mount() {
  const drops: Drop[] = [];
  const view = renderer(drops);
  mountRounds<Level, Result, typeof defaults, Drop[]>({
    game,
    defaults,
    levels,
    view,
    evaluate,
    validResult,
    draw: view.draw,
    timeoutInput: drops,
    listenForCatch: (field, level, started, _settle, signal) =>
      listen(field, level, started, drops, signal),
    distanceText: recap,
    shareLine: (r) => '🎁 ' + recap(r) + ' · ' + r.points + ' pts',
    practiceLabel: (_, i) => ['Steady flight', 'Fast flight', 'Climbs and dives'][i]!,
    music: (audio) => audio.track('/games/christmas-drive-by/theme.mp3'),
  });
}
