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
  function close() {
    if (audio) void audio.close().catch(() => {});
    audio = undefined;
  }
  return { unlock, play, close };
}
