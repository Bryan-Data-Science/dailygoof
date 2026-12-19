import type { Level } from './simulation.ts';
export function listenForCatch(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  settle: (input: true | null, t: number) => void,
  signal: AbortSignal,
) {
  function catchAt(event: Event) {
    const start = started();
    if (start === null) return;
    const time =
      event.timeStamp > 1e12 ? event.timeStamp - performance.timeOrigin : event.timeStamp;
    const t = time - start;
    if (t < 0) return;
    event.preventDefault();
    settle(t < level().clock.end ? true : null, t);
  }
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (e.isPrimary && e.button === 0) catchAt(e);
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.code === 'Space' &&
        !e.repeat &&
        !document.querySelector('dialog[open]') &&
        !(e.target instanceof HTMLElement && e.target.closest('input,button,a,textarea'))
      )
        catchAt(e);
    },
    { signal },
  );
}
