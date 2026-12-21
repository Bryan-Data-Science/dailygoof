export const hoopShot = {
  id: 'hoop-shot',
  name: 'Swish',
  version: 2,
  route: '/games/swish/',
  available: true,
  rounds: 5,
  roundLabel: 'shots',
  maxPoints: 1000,
  duration: '30 sec',
  thumbnail: '/games/hoop-shot/poster.webp',
  briefing: 'Drag to aim • Release to shoot',
  description: 'Drag to aim, set your power and lob the ball through the hoop.',
  instructions: [
    {
      title: 'Line up',
      text: 'Start anywhere on the court. Drag up and right or pull down and left. The arrow follows your angle, and a longer drag adds power.',
    },
    {
      title: 'Shoot or cancel',
      text: 'Release to shoot. Slide back to the starting circle and release to cancel for free. With a keyboard, use ↑ ↓ for angle, ← → for power and Space to shoot.',
    },
    {
      title: 'Read the rim',
      text: 'Take five shots. The basket changes height and distance every time. Try a higher arc for a tall hoop or bank a shot off the backboard.',
    },
  ],
} as const;
