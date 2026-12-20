export const hoopShot = {
  id: 'hoop-shot',
  name: 'Hoop Shot',
  version: 1,
  route: '/games/hoop-shot/',
  available: true,
  rounds: 5,
  roundLabel: 'shots',
  maxPoints: 1000,
  duration: '30 sec',
  thumbnail: '/games/hoop-shot/poster.webp',
  description: 'Pick an angle, hold for power and lob the ball through the hoop.',
  instructions: [
    {
      title: 'Line up',
      text: 'Point above and to the right of the ball. The arrow shows your launch angle. On a phone, press and slide to aim.',
    },
    {
      title: 'Hold for power',
      text: 'Hold anywhere on the court to fill the meter. Release to shoot. The bar stops at full power. You can also aim with the up and down keys and hold Space.',
    },
    {
      title: 'Read the rim',
      text: 'Take five shots. The basket changes height and distance every time. Try a higher arc for a tall hoop or bank a shot off the backboard.',
    },
  ],
} as const;
