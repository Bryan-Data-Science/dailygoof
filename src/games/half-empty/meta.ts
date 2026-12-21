export const halfEmpty = {
  id: 'half-empty',
  name: 'Half Empty',
  version: 4,
  route: '/games/half-empty/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  duration: '30 sec',
  thumbnail: '/games/half-empty/poster.webp',
  briefing: 'Hold to pour • Stop at 50%',
  description: 'Fill the cup halfway. Sounds easy until you see the next cup!',
  instructions: [
    {
      title: 'Check the shape',
      text: 'Aim for half the cup’s volume. If the top is wider than the base, the halfway mark sits above the middle.',
    },
    {
      title: 'Hold to pour',
      text: 'Press and hold anywhere on the scene or hold Space. The pitcher tips and lemonade starts to flow.',
    },
    {
      title: 'Release at 50%',
      text: 'Let go to lock in your fill. Only the cup counts, so ignore how much lemonade is left in the pitcher.',
    },
  ],
} as const;
