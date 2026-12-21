export const christmasDriveBy = {
  id: 'christmas-drive-by',
  name: 'Christmas Drive-By',
  version: 2,
  route: '/games/christmas-drive-by/',
  available: true,
  rounds: 3,
  maxPoints: 1000,
  duration: '1 min',
  thumbnail: '/games/christmas-drive-by/poster.webp',
  briefing: 'Drop early • Aim for chimneys',
  description: 'Ride with Santa. Time each drop to land presents in snowy chimneys.',
  instructions: [
    {
      title: 'Watch the rooftops',
      text: 'Santa flies on his own. Look for the gold arrow above the next chimney. You get one present for each of ten houses.',
    },
    {
      title: 'Drop a gift',
      text: 'Tap or click anywhere in the sky or village, or press Space. The gift keeps moving with the sleigh. Drop it before the chimney reaches you.',
    },
    {
      title: 'Read the flight',
      text: 'Low chimneys need an earlier drop. Santa speeds up in level two. In level three he climbs and dives, and the present carries that motion too.',
    },
  ],
} as const;
