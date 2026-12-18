import { numberText, type Game } from './games.ts';
import { dayNumber } from './daily.ts';
import { total, type Progress } from './storage.ts';

export function shareText(game: Game, p: Progress, streak: number, lines: string[], url?: string) {
  return [
    game.name + ' #' + dayNumber(p.day),
    '',
    ...lines,
    '',
    'Score: ' + numberText(total(p)) + ' / ' + numberText(game.rounds * game.maxPoints),
    '🔥 Streak: ' + streak + (streak === 1 ? ' day' : ' days'),
    '',
    'Play at Dailygoof!' + (url ? ' ' + url : ''),
  ].join('\n');
}

export async function share(text: string, manual: HTMLTextAreaElement) {
  manual.hidden = true;
  if (navigator.share) {
    try {
      await navigator.share({ text });
      return 'Shared!';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return '';
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    return 'Copied to clipboard!';
  } catch {
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
    return 'Select and copy your results below.';
  }
}
