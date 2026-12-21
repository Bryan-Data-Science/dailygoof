import { arcadeView } from '../../platform/arcadeView.ts';
import type { Progress } from '../../platform/storage.ts';
import type { soundEffects } from '../../platform/sound.ts';
import { hoopShot } from './meta.ts';
import { origin, step, type Sample, newAim, type Aim, type Level } from './simulation.ts';
import { recap, type Result } from './scoring.ts';
export function renderer(aim: Aim) {
  const ui = arcadeView(hoopShot, 'Shot');
  const el = (id: string) => ui.fieldEl.querySelector<SVGElement>('#' + id)!;
  const ball = el('ball'),
    above = el('above'),
    vector = el('vector'),
    rim = el('hoop'),
    net = el('net'),
    charge = el('charge'),
    text = el('power'),
    trail = el('path'),
    shadow = el('shadow'),
    call = el('shot-call');
  let index = -1,
    finished = false;
  function preview(start?: Sample, end?: Sample) {
    const strength = aim.strength;
    el('gesture').setAttribute('visibility', start ? 'visible' : 'hidden');
    if (start && end) {
      el('cancel').setAttribute('cx', String(start.x));
      el('cancel').setAttribute('cy', String(start.y));
      el('drag-line').setAttribute('d', `M${start.x} ${start.y}L${end.x} ${end.y}`);
    }
    const pct = Math.round(100 * strength);
    vector.setAttribute(
      'transform',
      `translate(${origin.x} ${origin.y}) rotate(${-aim.angle}) scale(${1 + strength * 0.68} 1)`,
    );
    ui.phase.textContent =
      start && !strength ? 'Release to cancel' : Math.round(aim.angle) + '° · ' + pct + '%';
    charge.setAttribute('width', String(190 * strength));
    text.textContent = pct + '%';
  }
  function position(x: number, y: number, spin: number) {
    ball.setAttribute('transform', `translate(${x} ${y}) rotate(${spin})`);
    above.setAttribute('visibility', y < -21 || x > 821 || x < -21 ? 'visible' : 'hidden');
    above.setAttribute(
      'transform',
      x > 821 || x < -21
        ? `translate(${x > 821 ? 800 : 0} ${Math.max(22, y)}) rotate(${x > 821 ? 90 : -90})`
        : `translate(${x} 0)`,
    );
    shadow.setAttribute('cx', String(x));
    shadow.setAttribute('opacity', String(0.12 + 0.3 * Math.max(0, y / 463)));
  }
  function ready(p: Progress<Result>, l: Level) {
    ui.ready(p);
    Object.assign(aim, newAim());
    index = -1;
    finished = false;
    position(origin.x, origin.y, 0);
    for (const node of [rim, net]) node.setAttribute('transform', `translate(${l.x} ${l.y})`);
    call.textContent = '';
    vector.setAttribute('visibility', 'visible');
    trail.setAttribute('d', '');
    ui.hint.textContent = 'Drag to aim · Slide back to cancel';
    preview();
  }
  function draw(l: Level, t: number, audio: ReturnType<typeof soundEffects> | null) {
    ui.board.dataset.phase = 'playing';
    const shot = aim.shot;
    if (!shot) return;
    if (index < 0) {
      audio?.play(240, 410);
      vector.setAttribute('visibility', 'hidden');
      preview();
    }
    const elapsed = Math.max(0, t);
    const i = Math.min(shot.path.length - 1, Math.floor(elapsed / step));
    if (shot.audio.some((frame) => frame > index && frame <= i)) audio?.play(162, 100);
    const { x, y } = shot.path[i]!;
    position(x, y, elapsed * 0.52);
    const path = shot.path.slice(Math.max(0, i - 48), i + 1);
    trail.setAttribute('d', 'M' + path.map((p) => p.x + ' ' + p.y).join('L'));
    if (shot.madeAt !== undefined && i >= shot.madeAt) {
      const u = Math.min(1, (i - shot.madeAt) / 86);
      net.setAttribute(
        'transform',
        `translate(${l.x} ${l.y}) scale(1 ${1 + 0.27 * Math.sin(Math.PI * u)})`,
      );
    }
    index = i;
    finished = elapsed >= shot.duration;
  }
  function reveal(p: Progress<Result>) {
    const r = p.rounds.at(-1)!;
    ui.reveal(p, recap(r) + (r.points ? ' · Basket!' : ''));
    call.textContent = r.outcome + (r.points ? '!' : '');
    vector.setAttribute('visibility', 'hidden');
  }
  return {
    ...ui,
    ready,
    draw,
    reveal,
    preview,
    resolved: () => (finished ? (aim.shot ?? null) : undefined),
  };
}
