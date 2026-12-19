import type { Level } from './simulation.ts';

function timestamp(e: Event) {
  return e.timeStamp > 1e12 ? e.timeStamp - performance.timeOrigin : e.timeStamp;
}
export function listenForPour(
  field: HTMLElement,
  _level: () => Level,
  started: () => number | null,
  settle: (input: true | null, t: number) => void,
  signal: AbortSignal,
  begin: (timestamp: number) => void,
) {
  let owner: number | string | null = null;
  function press(e: Event, id: number | string) {
    if (started() !== null || document.querySelector('dialog[open]')) return;
    e.preventDefault();
    begin(timestamp(e));
    if (started() !== null) owner = id;
  }
  function release(e: Event, id: number | string | null, cancel = false) {
    if (owner !== id) return;
    owner = null;
    const start = started();
    if (start !== null) settle(cancel ? null : true, Math.max(0, timestamp(e) - start));
  }
  field.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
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
      if (e.code !== 'Space' && !(e.code === 'Enter' && e.target === field)) return;
      if (
        e.target !== field &&
        e.target instanceof HTMLElement &&
        e.target.closest('button,a,input,textarea,select')
      )
        return;
      if (e.repeat) {
        if (owner === e.code) e.preventDefault();
        return;
      }
      if (!field.matches(':disabled')) press(e, e.code);
    },
    { signal },
  );
  window.addEventListener('keyup', (e) => release(e, e.code), { signal });
  window.addEventListener('blur', (e) => release(e, owner, true), { signal });
}
