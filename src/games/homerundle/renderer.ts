import { batTransform, rest, contactMs, swingMs, swingPath } from './swing.ts';
import {
  ballAt,
  inWindow,
  release,
  box,
  windup,
  type Settings,
  type Point,
  type Pitch,
} from './simulation.ts';
import { swingTiming, labels, type Result } from './scoring.ts';

export const get = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!;
const xPct = (x: number) => x / 9.6 + '%',
  yPct = (y: number) => y / 6 + '%';
function place(el: HTMLElement, p: Point) {
  el.style.left = xPct(p.x);
  el.style.top = yPct(p.y);
}
export function fieldView() {
  const board = get('#board'),
    ball = get('#baseball'),
    shadow = get('#shadow'),
    aim = get('#aim'),
    zone = get('#zone'),
    call = get('#call');
  const bat = get('#bat');
  bat.style.transform = rest;
  let swing: Animation | undefined;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function configure(s: Settings) {
    const size = box(s.box);
    aim.style.width = xPct(2 * s.radius);
    zone.style.width = xPct(size.width);
    zone.style.height = yPct(size.height);
  }
  // Move the joints through set, knee lift, stride, release and follow-through.
  // The ball leaves the hand at the trajectory's exact starting coordinate.
  function pose(time: number, origin = release) {
    const ease = (from: number, to: number) => {
      const u = Math.max(0, Math.min(1, (time - from) / (to - from)));
      return reduced.matches ? 0 : u * u * (3 - 2 * u);
    };
    const lift = ease(-windup, -465) - ease(-465, -60);
    const stride = ease(-450, 0) - ease(300, 660);
    const load = ease(-480, -115);
    const throwBall = ease(-115, 0);
    const follow = ease(0, 210);
    const lean = 7 * lift - 9 * follow;
    const attr = (id: string, key: string, value: string) => get('#' + id).setAttribute(key, value);
    const kx = 493 - 22 * lift + 4 * stride,
      ky = 268 - 30 * lift;
    const fx = 500 - 20 * lift + 10 * stride,
      fy = 290 - 31 * lift + 3 * stride;
    const leg = 'M486 246L' + kx + ' ' + ky + 'L' + fx + ' ' + fy;
    attr('leg-line', 'd', leg);
    attr('leg-fill', 'd', leg);
    attr(
      'sock',
      'd',
      'M' + (kx * 0.75 + fx * 0.25) + ' ' + (ky * 0.75 + fy * 0.25) + 'L' + fx + ' ' + fy,
    );
    attr('shoe', 'transform', 'translate(' + fx + ' ' + fy + ')');
    attr('torso', 'transform', 'rotate(' + lean + ' 480 245)');
    attr('glove', 'transform', 'rotate(' + (-40 * stride + 12 * lift) + ' 497 215)');
    const ex = 457 - 14 * load + 8 * throwBall + 10 * follow,
      ey = 232 - 21 * load - 10 * lift + 14 * follow;
    const hx = 478 - 44 * load + (origin.x - 434) * throwBall + (485 - origin.x) * follow;
    const hy =
      218 - 23 * load - 8 * lift + (origin.y - 195) * throwBall + (233 - origin.y) * follow;
    const arm = 'M465 214L' + ex + ' ' + ey + 'L' + hx + ' ' + hy;
    attr('arm-line', 'd', arm);
    attr('arm-fill', 'd', arm);
    attr('sleeve', 'd', 'M465 214L' + (465 + ex) / 2 + ' ' + (214 + ey) / 2);
    attr('held', 'cx', String(hx));
    attr('held', 'cy', String(hy));
    get('#held').style.visibility = time >= 0 ? 'hidden' : 'visible';
  }
  function draw(p: Point, radius: number, time: number) {
    place(ball, p);
    ball.style.width = xPct(2 * radius);
    ball.style.rotate = (reduced.matches ? 0 : time * 0.55) + 'deg';
  }
  function cue(title: string, hint: string) {
    get('#cue').textContent = title;
    get('#hint').textContent = hint;
  }
  function reset(s: Settings, ready: boolean) {
    swing?.cancel();
    configure(s);
    pose(-windup);
    board.dataset.phase = ready ? 'ready' : 'windup';
    ball.hidden = shadow.hidden = call.hidden = true;
    get('#start').hidden = !ready;
    if (ready) cue('Aim the dark circle at the ball', 'Swing as the ball crosses the plate.');
    else cue('Windup…', 'Watch the pitcher.');
  }
  function frame(p: Pitch, t: number) {
    pose(t, p.origin);
    if (t < 0) return;
    const phase = inWindow(p, t) ? 'contact' : 'flight';
    if (board.dataset.phase !== phase) {
      board.dataset.phase = phase;
      cue(
        phase === 'contact' ? 'In range!' : 'Track the ball',
        'Swing as the ball crosses the plate.',
      );
    }
    const point = ballAt(p, t);
    ball.hidden = shadow.hidden = false;
    draw(point, point.radius, t);
    place(shadow, { x: point.x, y: 288 + 249 * (t / p.flight) });
    shadow.style.width = xPct(2 * point.radius);
  }
  function feedback(p: Pitch, t: number, r: Result, point: Point) {
    board.dataset.phase = 'feedback';
    shadow.hidden = true;
    const from = ballAt(p, t);
    const offTarget =
      r.outcome === 'miss' &&
      r.offset !== null &&
      Math.hypot(point.x - from.x, point.y - from.y) > p.settings.radius + 16;
    const detail = [
      swingTiming(r),
      offTarget ? 'Off target' : '',
      r.distance ? r.distance + ' ft' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    cue(p.kind, labels[r.outcome] + ' · ' + detail);
    call.dataset.outcome = r.outcome;
    get('#call strong').textContent = labels[r.outcome];
    get('#call span').textContent = detail;
    const animate = r.offset !== null && !reduced.matches;
    // Judge the swing at pointer time. Move the barrel and the ball together
    // during the short swing animation instead of parking the ball for 120 ms.
    const missed = r.outcome === 'miss';
    const contact = ballAt(p, t + (animate ? contactMs : 0));
    const reach = missed
      ? point
      : { x: point.x + contact.x - from.x, y: point.y + contact.y - from.y };
    if (animate) {
      swing = bat.animate(
        swingPath(reach).map((pose) => ({
          transform: batTransform(pose),
          offset: pose.ms / swingMs,
        })),
        { duration: swingMs },
      );
      draw(from, from.radius, t);
      ball.hidden = false;
    }
    return (elapsed: number) => {
      const after = elapsed - (animate ? contactMs : 0);
      if (after < 0 || (missed && !reduced.matches && elapsed < 300)) {
        const incoming = ballAt(p, t + elapsed);
        pose(t + elapsed, p.origin);
        draw(incoming, incoming.radius, t + elapsed);
        ball.hidden = false;
        call.hidden = after < 0;
        return;
      }
      const u = Math.min(1, after / 600);
      ball.hidden = reduced.matches || r.outcome === 'miss' || u >= 1;
      call.hidden = !ball.hidden && after < 360;
      if (!ball.hidden) {
        const endX = r.outcome === 'foul' ? 480 + Math.sign(r.angle) * 600 : 480 + r.angle * 8;
        const endY = r.outcome === 'home' ? 132 : 410 - r.distance * 0.55;
        draw(
          {
            x: contact.x + (endX - contact.x) * u,
            y:
              contact.y +
              (endY - contact.y) * u -
              4 * u * (1 - u) * (r.outcome === 'home' ? 185 : 95),
          },
          contact.radius * (1 - u) + 4 * u,
          t + elapsed,
        );
      }
    };
  }
  return { reset, configure, frame, feedback, aim: (point: Point) => place(aim, point) };
}
