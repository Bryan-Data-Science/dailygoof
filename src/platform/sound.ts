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
  function music(render: (ctx: AudioContext) => AudioBuffer) {
    if (!audio || song) return;
    song = loop(render(audio));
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
  let theme: HTMLAudioElement | undefined;
  function track(url: string) {
    theme ??= new Audio(url);
    theme.volume = 0.42;
    theme.loop = true;
    void theme.play().catch(() => {});
  }
  function stopMusic() {
    theme?.pause();
    buzzing(false);
    song?.stop();
    song = undefined;
  }
  function close() {
    stopMusic();
    if (audio) void audio.close().catch(() => {});
    audio = undefined;
  }
  return { unlock, play, close, track, music, buzzing, stopMusic };
}
