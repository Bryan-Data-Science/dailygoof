import { mapAim, type Point } from './simulation.ts';
export function battingInput(
  park: HTMLElement,
  move: (point: Point) => void,
  swing: (time: number) => void,
  signal: AbortSignal,
) {
  const aim = (e: PointerEvent) =>
    move(mapAim({ x: e.clientX, y: e.clientY }, park.getBoundingClientRect()));
  park.addEventListener(
    'pointermove',
    (e) => {
      if (e.isPrimary && e.pointerType !== 'touch') aim(e);
    },
    { signal },
  );
  park.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !e.isPrimary) return;
      e.preventDefault();
      aim(e);
      swing(eventTime(e));
    },
    { signal },
  );
  park.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (
        e.code !== 'Space' ||
        e.repeat ||
        document.querySelector('dialog[open]') ||
        (e.target instanceof HTMLElement && e.target.closest('input,button,textarea,a,summary'))
      )
        return;
      if (document.body.hasAttribute('data-session')) {
        e.preventDefault();
        swing(eventTime(e));
      }
    },
    { signal },
  );
}
function eventTime(e: Event) {
  return e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
}
