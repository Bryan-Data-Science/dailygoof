export const homerundle = {
  id: 'homerundle',
  name: 'Homerundle',
  version: 1,
  route: '/games/homerundle/',
  available: true,
  rounds: 10,
  roundLabel: 'pitches',
  maxPoints: 5000,
  duration: '40 sec',
  thumbnail: '/games/homerundle/poster.webp',
  description: 'Ten wild pitches. Time your swing and see how many you can send over the fence!',
  instructions: [
    {
      title: 'Line it up',
      text: 'Move your mouse to aim the dark circle. On a phone, tap directly on the ball to aim and swing in one move.',
    },
    {
      title: 'Swing on gold',
      text: 'Click or press Space when the ball crosses the plate. The box turns gold during the hitting window. Each pitch gives you one swing.',
    },
    {
      title: 'Go deep',
      text: 'Center the ball in the circle for more distance. Fair hits earn 1 point per foot. Clear the 350 ft fence for 10× points. Fouls and misses score zero.',
    },
  ],
} as const;
