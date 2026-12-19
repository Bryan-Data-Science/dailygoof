import { measurable } from '../games/measurable/meta.ts';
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
  thumbnail: string;
  duration: string;
  description: string;
  instructions: readonly { title: string; text: string }[];
}
export const games: readonly Game[] = [measurable, hotdogBoy, homerundle, flydle];
export const availableGames = games.filter((game) => game.available);
export const numberText = (n: number) => n.toLocaleString('en-US');
