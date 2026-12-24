import type { Stage } from './modes.ts';
import type { LocalStore } from './storage.ts';

// Only a same-origin daily mode host can supply this context. Opening a game
// URL directly always uses its ordinary daily record.
export interface StageContext extends Stage {
  db: LocalStore;
  update: () => string;
  advance: () => void;
}
export type GameFrame = HTMLIFrameElement & { dailyStage?: StageContext };
export function currentStage(id: string) {
  const stage = (window.frameElement as GameFrame | null)?.dailyStage;
  if (stage?.title.id === id) {
    document.documentElement.classList.add('in-run');
    return stage;
  }
}
