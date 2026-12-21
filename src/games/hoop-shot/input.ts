import { localPoint, timestamp } from '../../platform/arcadeView.ts';
import { gesture, throwBall, clampAngle, type Level, type Aim, type Sample } from './simulation.ts';

export function listen(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  signal: AbortSignal,
  begin: (t: number) => void,
  aim: Aim,
  preview: (start?: Sample, end?: Sample) => void,
) {
  const scene = field.querySelector('svg')!;
  let drag: { id: number; start: Sample } | null = null;
  const ready = () =>
    !field.inert &&
    !document.querySelector('dialog[open]') &&
    field.closest('[data-phase]')?.getAttribute('data-phase') === 'ready' &&
    !field.closest('[hidden]') &&
    !aim.shot;
  function cancel() {
    if (!drag) return;
    drag = null;
    if (ready()) {
      aim.strength = 0;
      preview();
    }
  }
  function update(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id || !ready()) return;
    const point = localPoint(scene, e);
    const v = gesture(drag.start, point, level().range);
    if (v.strength) aim.angle = v.angle;
    aim.strength = v.strength;
    preview(drag.start, point);
  }
  function release(e: Event) {
    if (!ready() || !aim.strength) return;
    // Only a real throw starts the daily attempt and its clock.
    const shot = throwBall(level(), aim.angle, aim.strength);
    begin(timestamp(e));
    if (started() !== null) aim.shot = shot;
  }
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0 || !ready() || drag) return;
      e.preventDefault();
      field.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, start: localPoint(scene, e) };
      update(e);
    },
    { signal },
  );
  field.addEventListener('pointermove', update, { signal });
  field.addEventListener(
    'pointerup',
    (e) => {
      if (e.pointerId !== drag?.id) return;
      update(e);
      drag = null;
      preview();
      release(e);
    },
    { signal },
  );
  for (const name of ['lostpointercapture', 'pointercancel'] as const)
    field.addEventListener(
      name,
      (e) => {
        if (drag?.id === e.pointerId) cancel();
      },
      { signal },
    );
  field.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener('blur', cancel, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) cancel();
    },
    { signal },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,button,a,textarea,dialog'))
        return;
      if (!ready()) return;
      if (e.code === 'Escape') {
        cancel();
        aim.strength = 0;
        preview();
        return;
      }
      if (drag) return;
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown')
        aim.angle = clampAngle(aim.angle + (e.code === 'ArrowUp' ? 1 : -1));
      else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight')
        aim.strength = Math.min(
          1,
          Math.max(0, aim.strength + (e.code === 'ArrowRight' ? 0.01 : -0.01)),
        );
      else if (e.code === 'Space' && !e.repeat) release(e);
      else return;
      e.preventDefault();
      if (ready()) preview();
    },
    { signal },
  );
}
