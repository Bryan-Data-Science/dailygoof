export const hotdogBoy = {
  id: 'hotdog-boy',
  name: 'Hotdog Boy',
  version: 4,
  route: '/games/hotdog-boy/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  duration: '30 sec',
  thumbnail: '/games/hotdog-boy/poster.webp',
  briefing: 'Tap when it lands in the bun',
  description: 'One bun. One flying hot dog. Catch it on the way down before it slips away!',
  instructions: [
    {
      title: 'Squeeze',
      text: 'Start the round and watch the hand squeeze. The hot dog shoots straight up and disappears above the clouds.',
    },
    {
      title: 'Wait for it',
      text: 'The wait gets less predictable each round. Watch the top of the sky. The hot dog comes back faster every time.',
    },
    {
      title: 'Snap the bun',
      text: 'Click or tap anywhere in the sky, or press Space, when the falling hot dog lines up with the bun. You get one try.',
    },
  ],
} as const;
