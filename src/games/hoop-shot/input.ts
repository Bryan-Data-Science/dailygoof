import { localPoint, timestamp } from '../../platform/arcadeView.ts';
import { origin, clampAngle, throwBall, holdLimit, type Level, type Aim } from './simulation.ts';
export function listen(
  field: HTMLElement,
  level: () => Level,
  started: () => number | null,
  settle: (s: null, t: number) => void,
  signal: AbortSignal,
  begin: (t: number) => void,
  aim: Aim,
  preview: () => void,
) {
  const scene = field.querySelector('svg')!;
  let owner: number | string | null = null;
  const enabled = () =>
    !document.querySelector('dialog[open]') &&
    field.closest('[data-phase]')?.getAttribute('data-phase') === 'ready' &&
    !field.closest('[hidden]') &&
    !aim.shot;
  function point(e: PointerEvent) {
    if (!e.isPrimary || aim.shot || (!enabled() && owner !== e.pointerId)) return;
    const p = localPoint(scene, e);
    if (p.x < origin.x + 5 && p.y >= origin.y - 8) return;
    aim.angle = clampAngle(
      (Math.atan2(origin.y - p.y, Math.max(1, p.x - origin.x)) * 180) / Math.PI,
    );
    if (started() === null) preview();
  }
  function press(e: Event, id: number | string) {
    if (!enabled()) return;
    e.preventDefault();
    begin(timestamp(e));
    if (started() !== null) owner = id;
  }
  function release(e: Event, id: number | string, cancel = false) {
    if (owner !== id) return;
    owner = null;
    const start = started();
    if (start === null || aim.shot) return;
    const t = Math.max(0, timestamp(e) - start);
    if (cancel || t >= holdLimit) return settle(null, t);
    aim.shot = throwBall(level(), aim.angle, t);
  }
  field.addEventListener('pointermove', point, { signal });
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0 || !enabled()) return;
      point(e);
      press(e, e.pointerId);
      if (owner === e.pointerId) field.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  field.addEventListener('pointerup', (e) => release(e, e.pointerId), { signal });
  for (const type of ['pointercancel', 'lostpointercapture'] as const)
    field.addEventListener(type, (e) => release(e, e.pointerId, true), { signal });
  field.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,button,a,textarea,dialog'))
        return;
      if (!enabled() && owner !== 'Space') return;
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
        aim.angle = clampAngle(aim.angle + (e.code === 'ArrowUp' ? 1 : -1));
        preview();
      } else if (e.code === 'Space' && !e.repeat) press(e, e.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => release(e, e.code), { signal });
  window.addEventListener(
    'blur',
    (e) => {
      if (owner !== null) release(e, owner, true);
    },
    { signal },
  );
}
