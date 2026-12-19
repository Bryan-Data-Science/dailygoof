export const highMoon = {
  id: 'high-moon',
  name: 'High Moon',
  version: 2,
  route: '/games/high-moon/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  duration: '1 min',
  thumbnail: '/games/high-moon/poster.webp',
  description: 'Hunt werewolves in the moonlight. Watch the rocks and the rail!',
  instructions: [
    {
      title: 'Spot the wolf',
      text: 'Look for pointed ears, yellow eyes, fangs and a red bandana. Let the townsfolk, bears and dogs pass safely.',
    },
    {
      title: 'Take your shot',
      text: 'Click or tap a wolf as it pops up or rolls past. Trees block your shots. Use Q, W, E above the rocks or A, S, D as a wolf crosses those marks on the rail.',
    },
    {
      title: 'Watch the clock',
      text: 'Ten werewolves pop up in each round. The gallery gets faster each time. There’s a short pause between shots, so pick your targets carefully.',
    },
  ],
} as const;
