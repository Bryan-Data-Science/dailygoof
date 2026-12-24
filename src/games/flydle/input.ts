import { mapInput, playable, phase, type Level, type Point } from './simulation.ts';

export function listenForCatch(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  attempt: (point: Point, time: number) => void,
  signal: AbortSignal,
) {
  field.addEventListener(
    'pointerdown',
    (event) => {
      const start = started();
      if (start === null || !event.isPrimary || event.button !== 0) return;
      event.preventDefault();
      // Pointer time and the RAF clock share the performance time origin in modern browsers.
      const timestamp =
        event.timeStamp > 1e12 ? event.timeStamp - performance.timeOrigin : event.timeStamp;
      const elapsed = timestamp - start;
      if (phase(elapsed, level().clock) !== 'catch') return;
      const bounds = field.getBoundingClientRect();
      const click = mapInput({ x: event.clientX, y: event.clientY }, bounds);
      // The portrait kitchen rotates the entire logical field clockwise.
      if (click && bounds.height > bounds.width) {
        const { x, y } = click;
        click.x = (y * 800) / 480;
        click.y = ((800 - x) * 480) / 800;
      }
      if (click && playable(click, level().cuts)) attempt(click, elapsed);
    },
    { signal },
  );
  field.addEventListener(
    'contextmenu',
    (event) => {
      if (started() !== null) event.preventDefault();
    },
    { signal },
  );
}
