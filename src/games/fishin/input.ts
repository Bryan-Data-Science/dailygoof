import { advance, type Level, type Line } from './simulation.ts';
import { localPoint, timestamp } from '../../platform/arcadeView.ts';
export function listen(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  line: Line,
  signal: AbortSignal,
) {
  const scene = field.querySelector('svg')!;
  function aim(e: Event, x?: number) {
    const start = started();
    if (start === null || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    advance(level(), line, timestamp(e) - start);
    line.aim = Math.max(66, Math.min(772, x ?? line.x));
  }
  function steer(e: PointerEvent) {
    if (e.isPrimary) aim(e, localPoint(scene, e).x);
  }
  field.addEventListener('pointermove', steer, { signal });
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (started() !== null && e.isPrimary) {
        field.setPointerCapture(e.pointerId);
        steer(e);
      }
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') aim(e, e.key === 'ArrowLeft' ? 66 : 772);
    },
    { signal },
  );
  window.addEventListener(
    'keyup',
    (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') aim(e);
    },
    { signal },
  );
}
