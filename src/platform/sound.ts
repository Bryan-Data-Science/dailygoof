// Short, quiet synthesized cues. Only initialize audio from a player gesture.
export function soundEffects() {
  let audio: AudioContext | undefined;
  function unlock() {
    try {
      audio ??= new AudioContext();
      void audio.resume().catch(() => {});
    } catch {
      /* Audio is optional. */
    }
  }
  function play(...notes: number[]) {
    if (!audio || audio.state !== 'running') return;
    const ctx = audio;
    notes.forEach((hz, i) => {
      const node = ctx.createOscillator(),
        gain = ctx.createGain();
      const time = ctx.currentTime + i * 0.09;
      node.frequency.value = hz;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.08, time + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
      node.connect(gain).connect(ctx.destination);
      node.start(time);
      node.stop(time + 0.17);
    });
  }
  let song: AudioBufferSourceNode | undefined;
  let buzz: AudioBufferSourceNode | undefined;
  function loop(buffer: AudioBuffer) {
    const source = audio!.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(audio!.destination);
    source.start();
    return source;
  }
  function music(game: 'flydle' | 'homerundle') {
    if (!audio || song) return;
    song = loop(melody(audio, game === 'flydle'));
  }
  function buzzing(on: boolean) {
    if (!on) {
      buzz?.stop();
      buzz = undefined;
      return;
    }
    if (!audio || buzz) return;
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = (2 * Math.PI * i) / samples.length;
      const phase = 211 * t + 4 * Math.sin(3 * t) + 0.6 * Math.sin(17 * t);
      samples[i] =
        (0.014 + 0.005 * Math.sin(29 * t)) *
        (Math.sin(phase) + 0.65 * Math.sin(phase * 2) + 0.4 * Math.sin(phase * 3));
    }
    buzz = loop(buffer);
  }
  function stopMusic() {
    buzzing(false);
    song?.stop();
    song = undefined;
  }
  function close() {
    stopMusic();
    if (audio) void audio.close().catch(() => {});
    audio = undefined;
  }
  return { unlock, play, close, music, buzzing, stopMusic };
}

// Two original eight-bar loops. Render the parts together on a single audio
// clock so the beat stays steady when the browser skips animation frames.
function melody(ctx: AudioContext, fly: boolean) {
  const step = fly ? 0.145 : 0.18;
  const rate = 22050;
  const track = ctx.createBuffer(1, Math.ceil(64 * step * rate), rate);
  const pcm = track.getChannelData(0);
  const riffs = fly
    ? [
        [76, 0, 79, 81, 0, 79, 76, 0],
        [74, 0, 71, 0, 74, 76, 0, 0],
        [72, 76, 0, 79, 0, 76, 72, 0],
        [71, 0, 74, 0, 79, 0, 0, 0],
      ]
    : [
        [67, 72, 76, 0, 79, 0, 76, 0],
        [69, 0, 72, 0, 77, 76, 72, 0],
        [71, 74, 77, 0, 79, 0, 74, 0],
        [76, 0, 72, 0, 0, 0, 67, 0],
      ];
  const roots = fly ? [48, 43, 45, 43, 48, 43, 45, 43] : [48, 41, 43, 48, 45, 41, 43, 48];
  function note(at: number, key: number, length: number, volume: number) {
    const start = Math.round(at * step * rate);
    const duration = step * length;
    const omega = 2 * Math.PI * 440 * 2 ** ((key - 69) / 12);
    for (let i = 0; i < duration * rate && start + i < pcm.length; i++) {
      const t = i / rate,
        x = omega * t;
      const gain = volume * Math.min(1, t / 0.009) * (1 - t / duration) ** 2;
      pcm[start + i]! +=
        gain * (Math.sin(x) + 0.28 * Math.sin(2 * x) + (fly ? 0 : 0.16 * Math.sin(3 * x)));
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
      if (key) note(beat + i, key - (bar >= 4 ? 12 : 0), fly ? 1.55 : 1.9, 0.024);
    });
  });
  return track;
}
