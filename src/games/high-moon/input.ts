import { slots, shoot, pan, type Level, type Kind, type Shot, type Point } from './simulation.ts';

export function listen(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  shots: Shot[],
  signal: AbortSignal,
) {
  const scene = field.querySelector('svg')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function inside(kind: Kind, x: number, y: number) {
    const shape = scene.querySelector<SVGPathElement>('#' + kind + '-shape')!;
    return shape.isPointInFill(new DOMPoint(x, y));
  }
  function fire(e: Event, p: Point) {
    const start = started();
    if (start === null || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    const stamp = e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
    const t = stamp - start;
    shoot(level(), shots, p, t, inside, e instanceof PointerEvent && !reduced.matches ? pan(t) : 0);
  }
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      const matrix = scene.getScreenCTM();
      if (matrix) fire(e, new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()));
    },
    { signal },
  );
  field.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey) return;
      const slot = slots.find((s) => s.key === e.key.toUpperCase());
      if (slot) fire(e, { x: slot.x, y: slot.y - 57 * slot.scale });
    },
    { signal },
  );
}
