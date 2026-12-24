export const hypnotize = {
  id: 'hypnotize',
  name: 'Hypnotize',
  version: 3,
  route: '/games/hypnotize/',
  available: true,
  rounds: 1,
  roundLabel: 'run',
  maxPoints: 1000,
  duration: '1 min',
  thumbnail: '/games/hypnotize/poster.webp',
  briefing: 'Tap at the bottom of each swing',
  description: 'Tap every time the gold watch crosses the gray circle.',
  instructions: [
    {
      title: 'Find the beat',
      text: 'The watch starts at the side and swings through the gray circle. It starts slowly and speeds up each swing. The starting tempo changes daily.',
    },
    {
      title: 'Tap at the bottom',
      text: 'Click anywhere, tap or press Space once on every crossing, in both directions.',
    },
    {
      title: 'Keep the streak',
      text: 'You have one run. A missed or extra tap ends it. Can you get all 100?',
    },
  ],
} as const;
