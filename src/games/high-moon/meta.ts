export const highMoon = {
  id: 'high-moon',
  name: 'High Moon',
  version: 1,
  route: '/games/high-moon/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  duration: '1 min',
  thumbnail: '/games/high-moon/poster.webp',
  description: 'Pick off the werewolves in a moonlit shooting gallery. Watch out for the locals!',
  instructions: [
    {
      title: 'Spot the wolf',
      text: 'Look for pointed ears, yellow eyes, fangs and a red bandana. Let the townsfolk, bears and dogs pass safely.',
    },
    {
      title: 'Take your shot',
      text: 'Click or tap the cardboard cutout as it pops up. On a keyboard, use Q, W, E for the back row and A, S, D for the front row.',
    },
    {
      title: 'Watch the clock',
      text: 'Ten werewolves pop up in each round. The gallery gets faster each time. There’s a short pause between shots, so pick your targets carefully.',
    },
  ],
} as const;
