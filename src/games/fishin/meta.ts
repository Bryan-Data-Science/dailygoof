export const fishin = {
  id: 'fishin',
  name: 'Fishin',
  version: 3,
  route: '/games/fishin/',
  available: true,
  rounds: 3,
  roundLabel: 'casts',
  maxPoints: 1350,
  duration: '30 sec',
  thumbnail: '/games/fishin/poster.webp',
  briefing: 'Steer past the jellyfish • Gold ×3',
  description: 'Dodge the little fish. Go deep for a golden catch worth triple.',
  instructions: [
    {
      title: 'Cast off',
      text: 'Cast your line and the hook sinks on its own. You get three casts, each in a different school of fish.',
    },
    {
      title: 'Steer slowly',
      text: 'Move your mouse, drag a finger or hold the left and right arrow keys. The hook takes time to turn, so plan your path through the gaps.',
    },
    {
      title: 'Pick your catch',
      text: 'The first fish to touch the hook is yours. Aim for a big one down deep, or grab a golden fish on the way. Avoid the pink jellyfish! A sting ends the cast for zero points, as does reaching the sand.',
    },
  ],
} as const;
