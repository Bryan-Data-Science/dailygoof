import { drop, type Level, type Drop } from './simulation.ts';
export function listen(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  drops: Drop[],
  signal: AbortSignal,
) {
  function release(e: Event) {
    const start = started();
    if (start === null || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    const stamp = e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
    drop(level(), drops, stamp - start);
  }
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isPrimary && e.button === 0) release(e);
    },
    { signal },
  );
  field.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.code !== 'Space' || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if (e.target instanceof HTMLElement && e.target.closest('button,a,input,textarea,select'))
        return;
      release(e);
    },
    { signal },
  );
}
