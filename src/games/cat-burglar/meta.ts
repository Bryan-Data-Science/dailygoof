export const catBurglar = {
  id: 'cat-burglar',
  name: 'Cat Burglar',
  version: 1,
  route: '/games/cat-burglar/',
  available: true,
  rounds: 3,
  roundLabel: 'levels',
  maxPoints: 1000,
  duration: '45 sec',
  thumbnail: '/games/cat-burglar/poster.webp',
  briefing: 'Bag a cat • Avoid people',
  description: 'Time a rooftop heist. Bag a cat and let the people walk by.',
  instructions: [
    {
      title: 'Watch the sidewalk',
      text: 'Each level gives you 12 seconds and one drop. Cats walk one way, then people join in, then everyone walks both ways.',
    },
    {
      title: 'Lead your target',
      text: 'Tap the scene, use Drop bag or press Space before a cat reaches the yellow marker. The crane takes a second to reach the pavement.',
    },
    {
      title: 'Watch for people',
      text: 'The bag catches whoever is under it when it lands. A person costs more than a miss.',
    },
  ],
  minPoints: -1000,
} as const;
