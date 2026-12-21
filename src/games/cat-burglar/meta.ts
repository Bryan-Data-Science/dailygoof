export const catBurglar = {
  id: 'cat-burglar',
  name: 'Cat Burglar',
  version: 2,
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
      text: 'Each level gives you 12 seconds and one drop. Cats walk one way at first. In level two, cats and people walk both ways. Six more pedestrians join the crowd in level three.',
    },
    {
      title: 'Lead your target',
      text: 'Tap the scene, use Drop bag or press Space before a cat reaches the yellow marker. The crane takes 0.8 seconds to reach the pavement.',
    },
    {
      title: 'Watch for people',
      text: 'The bag catches whoever is under it when it lands. A person costs more than a miss.',
    },
  ],
  minPoints: -1000,
} as const;
