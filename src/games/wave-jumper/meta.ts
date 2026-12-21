export const waveJumper = {
  id: 'wave-jumper',
  name: 'Wave Jumper',
  version: 1,
  route: '/games/wave-jumper/',
  available: true,
  rounds: 3,
  roundLabel: 'levels',
  maxPoints: 1000,
  duration: '30 sec',
  thumbnail: '/games/wave-jumper/poster.webp',
  briefing: 'Tap to jump • Survive 10 seconds',
  description: 'Jump over the waves. Stay on the rock for ten seconds.',
  instructions: [
    {
      title: 'Watch the crests',
      text: 'Waves roll in from the right. Jump just before each crest reaches your rock.',
    },
    {
      title: 'Time your landing',
      text: 'Click, tap or press Space. Land before jumping again. Aim to be at the top of your jump as a crest reaches you.',
    },
    {
      title: 'Stay dry',
      text: 'Survive ten seconds per level. Each level brings faster, taller waves with less space between them.',
    },
  ],
} as const;
