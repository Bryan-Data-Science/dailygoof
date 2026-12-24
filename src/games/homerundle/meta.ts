export const homerundle = {
  id: 'homerundle',
  name: 'Homerun Derby',
  version: 3,
  route: '/games/homerundle/',
  available: true,
  rounds: 10,
  roundLabel: 'pitches',
  maxPoints: 1000,
  duration: '40 sec',
  thumbnail: '/games/homerundle/poster.webp',
  briefing: 'Aim at the ball • Swing on gold',
  description: 'Ten wild pitches. Time your swing and see how many you can send over the fence!',
  instructions: [
    {
      title: 'Line it up',
      text: 'Move your mouse to aim the dark circle. On a phone, tap directly on the ball to aim and swing in one move.',
    },
    {
      title: 'Time your swing',
      text: 'Click, tap or press Space once per pitch. Gold flashes within 40 ms of the plate. For the most power, time your swing as the ball crosses the plate.',
    },
    {
      title: 'Go deep',
      text: 'Center the ball in the circle for more distance. A hit earns 250 plus its distance in feet. Clear 350 ft for 1,000 points. Fouls replay the pitch. Misses earn zero.',
    },
  ],
} as const;
