import { get } from '../../platform/roundResults.ts';
import { numberText } from '../../platform/games.ts';
import { total, type Progress } from '../../platform/storage.ts';
import type { soundEffects } from '../../platform/sound.ts';
import {
  height,
  halfBun,
  halfDog,
  bunY,
  skyY,
  groundY,
  squeeze,
  exit,
  launch,
  type Level,
} from './simulation.ts';
import { timingText, type Result } from './scoring.ts';
import { hotdogBoy } from './meta.ts';

export function renderer() {
  const board = get('#board'),
    fieldEl = get('#field'),
    dog = get('#sausage'),
    catcher = get('#catcher'),
    bread = get('#bread'),
    fingers = get('#fingers'),
    thumb = get('#thumb'),
    call = get('#call'),
    action = get<HTMLButtonElement>('#action'),
    phase = get('#phase'),
    hint = get('#explain');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const palm = get('#palm'),
    left = get('#left-bun'),
    right = get('#right-bun'),
    crumb = get('#crumb');
  let frame = 0;
  function grip(u: number) {
    palm.setAttribute('transform', `translate(400 0) scale(${1 - u * 0.26} 1) translate(-400 0)`);
    left.setAttribute('transform', `translate(${31 * u} 0)`);
    right.setAttribute('transform', `translate(${-31 * u} 0)`);
    crumb.setAttribute('transform', `translate(400 0) scale(${1 - u * 0.6} 1) translate(-400 0)`);
    fingers.setAttribute('transform', `translate(${24 * u} 0)`);
    thumb.setAttribute('transform', `translate(${-24 * u} 0)`);
  }
  function animate(duration: number, render: (u: number) => void) {
    const start = performance.now();
    function tick() {
      const u = reduced.matches ? 1 : Math.min(1, (performance.now() - start) / duration);
      render(u);
      if (u < 1) frame = requestAnimationFrame(tick);
    }
    tick();
  }
  // Bend the free end around the lip while the part in the bun stays vertical.
  // Sample distance along the frank, so the face and mustard follow the same arc.
  function droop(delta: number) {
    const lip = -halfBun - delta;
    const start = Math.max(-86, Math.min(86, lip));
    const length = Math.min(96, 86 + start);
    const turn = 1.24;
    get('#straight').setAttribute('display', 'none');
    get('#bent').setAttribute('display', 'inline');
    animate(440, (u) => {
      const angle = turn * (1 - (1 - u) ** 3 + 0.095 * Math.sin(2 * Math.PI * u));
      function point(d: number, offset = 0) {
        const free = start - d;
        if (free <= 0 || !angle) return { x: 400 + offset, y: bunY + d, rotation: 0 };
        const radius = length / angle;
        const a = Math.min(free / radius, angle);
        const tail = Math.max(0, free - length);
        return {
          x: 400 + radius - (radius - offset) * Math.cos(a) + tail * Math.sin(a),
          y: bunY + start - ((radius - offset) * Math.sin(a) + tail * Math.cos(a)),
          rotation: (a * 180) / Math.PI,
        };
      }
      function curve(from: number, to: number, offset: (d: number) => number) {
        let path = '';
        for (let d = from; d <= to; d += 2) {
          const p = point(d, offset(d));
          path += (path ? 'L' : 'M') + p.x + ' ' + p.y;
        }
        return path;
      }
      const outline = curve(-86, 86, () => 0);
      get('#bend').setAttribute('d', outline);
      get('#bend-red').setAttribute('d', outline);
      get('#bend-fill').setAttribute(
        'd',
        curve(-86, 86, () => -4),
      );
      get('#bend-shine').setAttribute(
        'd',
        curve(-92, -70, () => -29),
      );
      get('#bend-sauce').setAttribute(
        'd',
        curve(-16, 82, (d) => 17 * Math.sin((d + 16) * 0.16 - 1)),
      );
      const face = point(-58);
      get('#bend-face').setAttribute(
        'transform',
        `translate(${face.x} ${face.y}) rotate(${face.rotation}) translate(-400 -292)`,
      );
    });
  }
  function pose(y: number, pressure: number, lower = 0, angle = 0) {
    catcher.setAttribute('transform', `translate(0 ${lower})`);
    bread.setAttribute(
      'transform',
      `translate(400 350) scale(${1 - pressure * 0.095} 1) translate(-400 -350)`,
    );
    fingers.setAttribute('transform', `translate(${8 * pressure} 0)`);
    thumb.setAttribute('transform', `translate(${-7 * pressure} 0)`);
    dog.setAttribute('transform', `translate(0 ${y - bunY}) rotate(${angle} 400 350)`);
  }
  function position(l: Level, t: number) {
    // Older saves have shorter travel. Only extend it beyond the catch zone.
    const y = height(l, t);
    if (l.top < skyY) return y;
    if (y < 180) return y + (skyY - 130 - l.top) * ((180 - y) / (180 - l.top)) ** 2;
    if (l.top === -54 && y > 460) return y + (groundY - 542) * ((y - 460) / 82) ** 2;
    return y;
  }
  function ready(p: Progress) {
    cancelAnimationFrame(frame);
    grip(0);
    get('#straight').setAttribute('display', 'inline');
    get('#bent').setAttribute('display', 'none');
    dog.removeAttribute('data-motion');
    board.hidden = false;
    get('#results').hidden = true;
    board.dataset.phase = 'ready';
    get('#round').textContent = 'Round ' + (1 + p.rounds.length) + ' / ' + hotdogBoy.rounds;
    get('#total').textContent = numberText(total(p));
    phase.textContent = 'Get ready';
    call.hidden = true;
    hint.textContent = 'Tap when the falling hot dog is inside the bun.';
    pose(bunY, 0, 94);
    get('.scene').append(action);
    get('#action span').textContent = 'Start round';
    action.hidden = action.disabled = false;
  }
  function draw(l: Level, t: number, sounds: ReturnType<typeof soundEffects> | null) {
    const state =
      t < squeeze ? 'Squeeze!' : t < exit ? 'Liftoff!' : t < l.entry ? 'Wait…' : 'Catch!';
    if (phase.textContent !== state) {
      board.dataset.phase = 'playing';
      phase.textContent = state;
      hint.textContent = 'Click, tap or press Space once to catch.';
      if (state === 'Liftoff!') sounds?.play(430, 660, 990);
    }
    const pressure = Math.max(0, Math.min(1, t / squeeze, (squeeze + 190 - t) / 190));
    const lower = reduced.matches ? 0 : 94 * (1 - Math.min(1, t / squeeze)) ** 2;
    const turn = (t - squeeze) / launch;
    const angle =
      !reduced.matches && turn > 0.45 && turn < 1
        ? -24 * Math.sin((Math.PI * (turn - 0.45)) / 0.55)
        : 0;
    pose(position(l, t), Math.sin((pressure * Math.PI) / 2), lower, angle);
  }
  function reveal(p: Progress<Result>, l: Level) {
    const r = p.rounds.at(-1)!;
    board.dataset.phase = 'reveal';
    const dropped = r.outcome === 'DROPPED';
    const y = position(l, r.elapsed);
    pose(y, 0);
    if (!dropped) {
      // Keep the exact position at the instant of the catch.
      const delta = y - bunY;
      if (delta < -halfBun) {
        dog.dataset.motion = 'droop';
        droop(delta);
      }
    } else if (r.offset !== null && r.offset < 0) {
      dog.dataset.motion = 'bounce';
      const start = r.elapsed < l.entry ? skyY - 130 : y;
      const impact = bunY - halfBun - halfDog;
      const fall = Math.max(50, Math.sqrt(Math.max(0, impact - start)) * 21);
      animate(fall + 630, (u) => {
        const ms = u * (fall + 630);
        grip(Math.min(1, ms / Math.min(120, fall)));
        if (ms < fall) {
          const v = ms / fall;
          dog.setAttribute('transform', `translate(0 ${start + (impact - start) * v * v - bunY})`);
        } else {
          const v = (ms - fall) / 630;
          const h = impact - 370 * v + 970 * v * v;
          dog.setAttribute(
            'transform',
            `translate(${277 * v} ${h - bunY}) rotate(${153 * v} 400 350)`,
          );
        }
      });
    } else if (y < groundY) {
      animate(190, (u) => pose(y + (groundY - y) * u, 0));
    }
    phase.textContent = '+' + numberText(r.points) + ' pts';
    get('#total').textContent = numberText(total(p));
    call.dataset.type = r.outcome;
    call.textContent = dropped ? 'YOU DROPPED YOUR GLIZZY!' : r.outcome;
    call.hidden = false;
    hint.textContent = timingText(r);
    get('.controls').append(action);
    get('#action span').textContent =
      p.rounds.length === hotdogBoy.rounds ? 'See results' : 'Next round';
    action.hidden = false;
  }
  return {
    board,
    fieldEl,
    ready,
    draw,
    reveal,
  };
}
