export const highMoon = {
  id: 'high-moon',
  name: 'High Moon',
  version: 4,
  route: '/games/high-moon/',
  available: true,
  rounds: 3,
  maxPoints: 1500,
  duration: '30 sec',
  thumbnail: '/games/high-moon/poster.webp',
  description: 'Hunt werewolves in the moonlight. Catch a glimpse between the trees!',
  instructions: [
    {
      title: 'Spot the wolf',
      text: 'Look for pointed ears, yellow eyes, fangs and a red bandana. Let the townsfolk, bears and dogs pass safely.',
    },
    {
      title: 'Take your shot',
      text: 'Click or tap a wolf the moment it peeks up or crosses a clearing. Only the exposed part counts. Aim at the small wolves in the distance for double points. Use Q/W for far, A/S for middle or Z/X for near.',
    },
    {
      title: 'Watch the clock',
      text: 'Ten werewolves pop up in each round. The gallery gets faster each time. There’s a short pause between shots, so pick your targets carefully.',
    },
  ],
} as const;
