export const measurable = {
  id: 'measurable',
  name: 'Measurable',
  version: 1,
  route: '/games/measurable/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  duration: '30 sec',
  thumbnail: '/games/measurable/poster.webp',
  description: 'One pitcher, one glass. Can you split the lemonade exactly in half?',
  instructions: [
    {
      title: 'Size it up',
      text: 'The glass always holds 400 mL. The pitcher changes shape and size, but half the lemonade always fits in the glass.',
    },
    {
      title: 'Hold to pour',
      text: 'Press and hold anywhere on the scene or hold Space. Watch both levels. A wide pitcher can hold a lot in a shallow layer.',
    },
    {
      title: 'Release once',
      text: 'Let go when each container holds half the lemonade. You get one pour per round. Fill the glass to overflowing and you score zero.',
    },
  ],
} as const;
