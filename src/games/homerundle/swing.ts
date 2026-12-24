import type { Point } from './simulation.ts';

// The SVG points left. Its grip is 86% along the bat, with the sweet spot
// 330 field units from the grip. Project its rotation around the hands.
const reach = 330;
export const contactMs = 120;
export const swingMs = 830;
type Pose = { ms: number; grip: Point; angle: number; depth: number };
export function batTransform({ grip, angle, depth, ms }: Pose) {
  // The narrower portrait camera still needs the resting barrel in frame.
  const offset = ms < 80 || ms >= 625 ? 'var(--stance-offset, 0px)' : '0px';
  return (
    'translate(calc(' +
    grip.x / 9.6 +
    'cqw + ' +
    offset +
    '),' +
    grip.y / 9.6 +
    'cqw) rotate(' +
    angle +
    'deg) rotateY(' +
    depth +
    'deg)'
  );
}
const stance: Pose = { ms: 0, grip: { x: 224, y: 511 }, angle: 77, depth: 8 };
export const rest = batTransform(stance);

export function swingPath(aim: Point): Pose[] {
  // Pull the hands toward the ball without sliding the entire bat across the plate.
  // Keep wild misses within a batter's reach.
  const target = { x: Math.max(340, Math.min(650, aim.x)), y: Math.max(195, Math.min(540, aim.y)) };
  const dx = target.x - 193,
    dy = target.y - 491;
  const span = Math.min(reach, Math.hypot(dx, dy));
  const angle = Math.atan2(dy, dx);
  const grip = { x: target.x - span * Math.cos(angle), y: target.y - span * Math.sin(angle) };
  const contact = {
    ms: contactMs,
    grip,
    angle: 180 + (angle * 180) / Math.PI,
    depth: (Math.acos(span / reach) * 180) / Math.PI,
  };
  return [
    stance,
    { ms: 38, grip: { x: 206, y: 506 }, angle: 86, depth: -13 },
    {
      ms: 82,
      grip: { x: (grip.x + 200) / 2, y: (grip.y + 488) / 2 },
      angle: contact.angle - 43,
      depth: -22,
    },
    contact,
    // The barrel travels away toward the mound and rises over the
    // shoulder. Keep its projected length nonzero throughout the wrap.
    { ms: 154, grip: { x: grip.x + 21, y: grip.y - 17 }, angle: contact.angle + 5, depth: 51 },
    { ms: 186, grip: { x: 253, y: 421 }, angle: 128, depth: 61 },
    { ms: 224, grip: { x: 240, y: 393 }, angle: 78, depth: 63 },
    { ms: 278, grip: { x: 215, y: 356 }, angle: 48, depth: 45 },
    { ms: 365, grip: { x: 192, y: 341 }, angle: 30, depth: 20 },
    { ms: 448, grip: { x: 190, y: 346 }, angle: 31, depth: 18 },
    { ms: 625, grip: { x: 183, y: 430 }, angle: 52, depth: 28 },
    { ms: 752, grip: { x: 216, y: 500 }, angle: 74, depth: 12 },
    { ...stance, ms: swingMs },
  ];
}
