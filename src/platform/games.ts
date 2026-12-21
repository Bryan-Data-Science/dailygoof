import { hypnotize } from '../games/hypnotize/meta.ts';
import { waveJumper } from '../games/wave-jumper/meta.ts';
import { catBurglar } from '../games/cat-burglar/meta.ts';
import { fishin } from '../games/fishin/meta.ts';
import { hoopShot } from '../games/hoop-shot/meta.ts';
import { christmasDriveBy } from '../games/christmas-drive-by/meta.ts';
import { highMoon } from '../games/high-moon/meta.ts';
import { halfEmpty } from '../games/half-empty/meta.ts';
import { hotdogBoy } from '../games/hotdog-boy/meta.ts';
import { flydle } from '../games/flydle/meta.ts';
import { homerundle } from '../games/homerundle/meta.ts';
export interface Game {
  id: string;
  name: string;
  version: number;
  route: `/games/${string}/`;
  available: boolean;
  rounds: number;
  roundLabel?: string;
  maxPoints: number;
  minPoints?: number;
  thumbnail: string;
  duration: string;
  description: string;
  briefing?: string;
  instructions: readonly { title: string; text: string }[];
}
export const games: readonly Game[] = [
  hypnotize,
  waveJumper,
  catBurglar,
  fishin,
  hoopShot,
  christmasDriveBy,
  highMoon,
  halfEmpty,
  hotdogBoy,
  homerundle,
  flydle,
];
export const availableGames = games.filter((game) => game.available);
export const numberText = (n: number) => n.toLocaleString('en-US');
