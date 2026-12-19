// Music and cues share the player’s saved sound preference.
export function soundEffects() {
  let audio: AudioContext | undefined;
  function unlock() {
    try {
      audio ??= new AudioContext();
      if (audio.state !== 'running') void audio.resume().catch(() => {});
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
  let effect: AudioBufferSourceNode | undefined;
  function loop(buffer: AudioBuffer) {
    const source = audio!.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.connect(audio!.destination);
    source.start();
    return source;
  }
  let tune: number | undefined;
  function music(render: (ctx: AudioContext) => AudioBuffer, round: number) {
    if (!audio || (song && tune === round)) return;
    song?.stop();
    tune = round;
    song = loop(render(audio));
  }
  function stopEffect() {
    effect?.stop();
    effect = undefined;
  }
  function playEffect(render: (ctx: AudioContext) => AudioBuffer) {
    if (audio && !effect) effect = loop(render(audio));
  }
  function buzzing(on: boolean) {
    if (!on) return stopEffect();
    playEffect((audio) => {
      const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = (2 * Math.PI * i) / samples.length;
        const phase = 211 * t + 4 * Math.sin(3 * t) + 0.6 * Math.sin(17 * t);
        samples[i] =
          (0.014 + 0.005 * Math.sin(29 * t)) *
          (Math.sin(phase) + 0.65 * Math.sin(phase * 2) + 0.4 * Math.sin(phase * 3));
      }
      return buffer;
    });
  }
  let theme: HTMLAudioElement | undefined;
  function track(url: string) {
    theme ??= new Audio(url);
    if (!theme.paused) return;
    theme.volume = 0.42;
    theme.loop = true;
    void theme.play().catch(() => {});
  }
  function stopMusic() {
    theme?.pause();
    stopEffect();
    song?.stop();
    song = undefined;
  }
  function close() {
    stopMusic();
    if (audio) void audio.close().catch(() => {});
    audio = undefined;
  }
  function bindMusic(signal: AbortSignal, enabled: () => boolean, start: () => void) {
    function resume() {
      if (document.hidden || !enabled()) return;
      unlock();
      start();
    }
    // Browsers can block either kind of audio until the first interaction.
    function retry() {
      if (audio?.state !== 'running' || theme?.paused) resume();
    }
    document.addEventListener('pointerdown', retry, { signal });
    document.addEventListener('pointerup', retry, { signal });
    document.addEventListener('keydown', retry, { signal });
    document.addEventListener(
      'visibilitychange',
      () => (document.hidden ? stopMusic() : resume()),
      { signal },
    );
    window.addEventListener('pagehide', stopMusic, { signal });
    window.addEventListener(
      'pageshow',
      (e) => {
        if (e.persisted) resume();
      },
      { signal },
    );
    return resume;
  }
  function cue(render: (context: AudioContext) => void) {
    if (audio?.state === 'running') render(audio);
  }
  return { bindMusic, cue, play, close, track, music, buzzing, playEffect, stopEffect };
}
