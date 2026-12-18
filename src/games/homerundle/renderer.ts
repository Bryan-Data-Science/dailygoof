import { numberText } from '../../platform/games.ts';
import { ballAt, box, windup, type Settings, type Point, type Pitch } from './simulation.ts';
import { labels, type Result } from './scoring.ts';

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
    call = get('#call'),
    meter = get('#meter'),
    bar = get('#meter span'),
    needle = get('#meter i');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function configure(s: Settings) {
    const size = box(s.box);
    aim.style.width = xPct(2 * s.radius);
    zone.style.width = xPct(size.width);
    zone.style.height = yPct(size.height);
  }
  function pose(time: number) {
    const lift = reduced.matches ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, -time / windup)));
    const follow = reduced.matches ? 0 : Math.min(1, Math.max(0, time / 180));
    get('#throw-arm').setAttribute(
      'transform',
      'rotate(' + (-85 * lift - 110 * follow) + ' 465 203)',
    );
    get('#front-leg').setAttribute('transform', 'rotate(' + -52 * lift + ' 483 237)');
    get('#torso').setAttribute('transform', 'rotate(' + (12 * lift - 8 * follow) + ' 480 237)');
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
    configure(s);
    pose(-windup);
    board.dataset.phase = ready ? 'ready' : 'windup';
    ball.hidden = shadow.hidden = call.hidden = true;
    meter.hidden = ready;
    get('#start').hidden = !ready;
    bar.style.transform = '';
    needle.style.left = '0%';
    if (ready) cue('Aim the dark circle at the ball', 'Click or tap as the box turns gold.');
    else cue('Windup…', 'Watch the pitcher.');
  }
  function frame(p: Pitch, t: number) {
    pose(t);
    if (t < 0) return;
    const offset = t - p.flight;
    const phase = Math.abs(offset) <= p.settings.window ? 'contact' : 'flight';
    if (board.dataset.phase !== phase) {
      board.dataset.phase = phase;
      cue(phase === 'contact' ? 'Swing!' : 'Track the ball', 'Aim and click, tap or press Space.');
    }
    const point = ballAt(p, t);
    ball.hidden = shadow.hidden = false;
    draw(point, point.radius, t);
    place(shadow, { x: point.x, y: 288 + 249 * Math.min(1, t / p.flight) });
    shadow.style.width = xPct(2 * point.radius);
    needle.style.left =
      (offset < -p.settings.window
        ? (38 * t) / (p.flight - p.settings.window)
        : Math.min(100, 50 + (12 * offset) / p.settings.window)) + '%';
  }
  function feedback(p: Pitch, t: number, r: Result, point: Point) {
    board.dataset.phase = 'feedback';
    shadow.hidden = true;
    const timing =
      r.offset === null
        ? 'No swing'
        : r.offset === 0
          ? 'On time'
          : Math.abs(r.offset) + ' ms ' + (r.offset < 0 ? 'early' : 'late');
    cue(p.kind + ' · ' + labels[r.outcome], timing + ' · +' + numberText(r.points) + ' pts');
    call.dataset.outcome = r.outcome;
    get('#call strong').textContent = labels[r.outcome];
    get('#call span').textContent = r.distance
      ? r.distance + ' ft · +' + numberText(r.points)
      : timing + ' · 0 pts';
    if (r.offset !== null && !reduced.matches)
      get('#bat').animate(
        [
          { rotate: '60deg', left: '77%', top: '52%' },
          { rotate: '12deg', left: xPct(point.x - 58), top: yPct(point.y - 32), offset: 0.22 },
          { rotate: '-95deg', left: '10%', top: '60%', offset: 0.63 },
          { rotate: '60deg', left: '77%', top: '52%' },
        ],
        { duration: 440, easing: 'ease-out' },
      );
    const from = ballAt(p, t);
    return (elapsed: number, gap: number) => {
      bar.style.transform = 'scaleX(' + Math.max(0, 1 - elapsed / gap) + ')';
      const u = Math.min(1, elapsed / 600);
      ball.hidden = reduced.matches || r.outcome === 'miss' || u >= 1;
      call.hidden = !ball.hidden && elapsed < 420;
      if (!ball.hidden) {
        const endX = r.outcome === 'foul' ? 480 + Math.sign(r.angle) * 600 : 480 + r.angle * 8;
        const endY = r.outcome === 'home' ? 132 : 410 - r.distance * 0.55;
        draw(
          {
            x: from.x + (endX - from.x) * u,
            y: from.y + (endY - from.y) * u - 4 * u * (1 - u) * (r.outcome === 'home' ? 185 : 95),
          },
          from.radius * (1 - u) + 4 * u,
          t + elapsed,
        );
      }
    };
  }
  return { reset, configure, frame, feedback, aim: (point: Point) => place(aim, point) };
}
