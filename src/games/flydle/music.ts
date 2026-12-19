// Eight bars per round. Each new room has its own motif, bass and tempo.
const tunes = [
  {
    step: 0.145,
    color: 0,
    roots: [48, 43, 45, 43, 48, 43, 45, 43],
    riffs: [
      [76, 0, 79, 81, 0, 79, 76, 0],
      [74, 0, 71, 0, 74, 76, 0, 0],
      [72, 76, 0, 79, 0, 76, 72, 0],
      [71, 0, 74, 0, 79, 0, 0, 0],
    ],
  },
  {
    step: 0.133,
    color: 0.09,
    roots: [50, 47, 43, 45, 50, 47, 43, 45],
    riffs: [
      [78, 81, 0, 78, 74, 0, 76, 78],
      [83, 0, 81, 78, 0, 74, 0, 71],
      [79, 0, 74, 79, 83, 0, 81, 79],
      [76, 73, 76, 0, 81, 0, 0, 76],
    ],
  },
  {
    step: 0.12,
    color: 0.16,
    roots: [45, 41, 48, 43, 45, 41, 43, 40],
    riffs: [
      [81, 0, 76, 79, 81, 84, 83, 81],
      [77, 81, 84, 0, 81, 0, 79, 77],
      [76, 79, 0, 84, 0, 83, 79, 76],
      [74, 0, 79, 83, 81, 0, 76, 79],
    ],
  },
];
export function flyTune(ctx: AudioContext, round: number) {
  const { step, color, roots, riffs } = tunes[round]!;
  const rate = 22050;
  const track = ctx.createBuffer(1, Math.ceil(64 * step * rate), rate);
  const pcm = track.getChannelData(0);
  function note(at: number, key: number, length: number, volume: number) {
    const start = Math.round(at * step * rate);
    const duration = step * length;
    const omega = 2 * Math.PI * 440 * 2 ** ((key - 69) / 12);
    for (let i = 0; i < duration * rate && start + i < pcm.length; i++) {
      const t = i / rate,
        x = omega * t;
      const gain = volume * Math.min(1, t / 0.009) * (1 - t / duration) ** 2;
      pcm[start + i]! += gain * (Math.sin(x) + 0.28 * Math.sin(2 * x) + color * Math.sin(3 * x));
    }
  }
  roots.forEach((root, bar) => {
    const beat = bar * 8;
    note(beat, root, 3, 0.04);
    note(beat + 4, root + 7, 2.8, 0.032);
    for (const off of [2, 6]) {
      note(beat + off, root + 12, 1.2, 0.017);
      note(beat + off, root + 19, 1.2, 0.014);
    }
    riffs[bar % 4]!.forEach((key, i) => {
      if (key) note(beat + i, key - (bar >= 4 ? 12 : 0), 1.55, 0.024);
    });
  });
  return track;
}
