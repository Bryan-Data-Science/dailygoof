// Original eight-bar ballpark rock loop. A picked guitar answers the organ
// over a walking bass and a backbeat with paired handclaps.
const rate = 22050;
const eighth = Math.round((rate * 30) / 136);
const roots = [38, 38, 43, 38, 47, 43, 45, 38];
const lead = [
  [74, 0, 78, 81, 0, 78, 76, 0],
  [0, 69, 74, 0, 76, 78, 0, 0],
  [79, 0, 83, 81, 79, 0, 74, 0],
  [78, 0, 76, 74, 0, 0, 69, 0],
  [71, 74, 78, 0, 81, 0, 78, 74],
  [79, 0, 74, 0, 71, 74, 0, 0],
  [76, 0, 73, 76, 81, 0, 83, 81],
  [78, 0, 76, 74, 0, 0, 0, 0],
];
type Voice = 'bass' | 'guitar' | 'organ';
let cached: AudioBuffer | undefined;
export function ballparkTune(ctx: AudioContext) {
  if (cached) return cached;
  const track = ctx.createBuffer(1, eighth * 64, rate);
  const out = track.getChannelData(0);
  const samples = new Map<string, Float32Array>();
  function mix(at: number, sample: Float32Array, level: number) {
    const start = Math.round(at * eighth);
    for (let i = 0; i < sample.length; i++) out[(start + i) % out.length]! += sample[i]! * level;
  }
  function play(at: number, key: number, voice: Voice, level: number) {
    const id = voice + key;
    let sample = samples.get(id);
    if (!sample) {
      const omega = 2 * Math.PI * 440 * 2 ** ((key - 69) / 12);
      sample = new Float32Array(Math.floor(eighth * (voice === 'organ' ? 2.8 : 1.8)));
      for (let i = 0; i < sample.length; i++) {
        const t = i / rate,
          u = i / sample.length;
        const x = omega * t;
        const wave =
          voice === 'guitar'
            ? Math.tanh(
                1.6 * Math.sin(x + 0.16 * (1 - Math.exp(-70 * t))) +
                  0.62 * Math.sin(2 * x) +
                  0.36 * Math.sin(3 * x) +
                  0.2 * Math.sin(4 * x),
              )
            : voice === 'organ'
              ? Math.sin(x) + 0.48 * Math.sin(2 * x) + 0.32 * Math.sin(3 * x)
              : Math.sin(x) + 0.44 * Math.sin(2 * x) + 0.13 * Math.sin(3 * x);
        sample[i] =
          wave *
          Math.min(1, t / 0.004) *
          (voice === 'organ' ? Math.min(1, (1 - u) * 4) : (1 - u) ** 1.6);
      }
      samples.set(id, sample);
    }
    mix(at, sample, level);
  }
  const kick = new Float32Array(eighth),
    clap = new Float32Array(eighth),
    hat = new Float32Array(eighth >> 1);
  let noise = 137,
    last = 0;
  for (let i = 0; i < eighth; i++) {
    const t = i / rate;
    kick[i] = Math.sin(2 * Math.PI * (56 * t + 2.6 * (1 - Math.exp(-46 * t)))) * Math.exp(-21 * t);
    noise = (noise * 16807) % 2147483647;
    const n = noise / 1073741824 - 1;
    clap[i] = (n + 0.3 * Math.sin(1190 * t)) * Math.exp(-24 * t);
    if (i < hat.length) hat[i] = (n - last) * Math.exp(-57 * t);
    last = n;
  }
  roots.forEach((root, bar) => {
    const beat = bar * 8;
    for (let j = 0; j < 8; j++) mix(beat + j, hat, j % 2 ? 0.008 : 0.004);
    for (const j of [0, 3, 4]) mix(beat + j, kick, 0.054);
    for (const j of [2, 6]) {
      mix(beat + j, clap, 0.027);
      mix(beat + j + 0.075, clap, 0.016);
    }
    [0, 7, 12, 7].forEach((n, i) => play(beat + 2 * i, root + n, 'bass', 0.036));
    for (const j of [0, 3, 5, 7]) {
      play(beat + j, root + 12, 'guitar', 0.014);
      play(beat + j + 0.04, root + 19, 'guitar', 0.012);
    }
    lead[bar]!.forEach((key, j) => {
      if (key) play(beat + j, key, 'guitar', 0.03);
    });
    if (bar % 2 === 1)
      for (const j of [4, 6])
        for (const interval of [0, 4, 7]) play(beat + j, root + 24 + interval, 'organ', 0.011);
  });
  cached = track;
  return track;
}
