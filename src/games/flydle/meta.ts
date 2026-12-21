export const flydle = {
  id: 'flydle',
  name: 'Flydle',
  version: 4,
  route: '/games/flydle/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  thumbnail: '/games/flydle/poster.webp',
  duration: '1 min',
  briefing: 'Watch → Track → Catch',
  description: 'Track the fly. When the lights go out, catch it with your chopsticks!',
  instructions: [
    {
      title: 'Watch for 3 seconds',
      text: 'Follow the fly as it bounces off the edges. The furniture is just for show.',
    },
    {
      title: 'Wait 3 seconds',
      text: 'The lights go out. Picture the fly moving at the same speed, still bouncing off the walls.',
    },
    {
      title: 'Catch in 5 seconds',
      text: 'When you see “Catch now”, tap or click once where you think the fly is. It keeps moving until you tap!',
    },
  ],
} as const;
