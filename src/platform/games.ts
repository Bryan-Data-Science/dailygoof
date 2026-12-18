import { flydle } from '../games/flydle/meta.ts';
export interface Game {
  id: string;
  name: string;
  version: number;
  route: `/games/${string}/`;
  available: boolean;
  rounds: number;
  maxPoints: number;
  thumbnail: string;
  duration: string;
  description: string;
  instructions: readonly { title: string; text: string }[];
}
export const games: readonly Game[] = [flydle];
export const availableGames = games.filter((game) => game.available);
export const numberText = (n: number) => n.toLocaleString('en-US');
