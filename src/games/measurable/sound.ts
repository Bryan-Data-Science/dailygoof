// Filtered rushing water with short, rising resonances from individual bubbles.
export function pourSound(ctx: AudioContext) {
  const rate = 22050;
  const buffer = ctx.createBuffer(1, rate * 3, rate);
  const samples = buffer.getChannelData(0);
  let low = 0,
    high = 0;
  for (let i = 0; i < samples.length; i++) {
    const noise = Math.random() - 0.5;
    low += 0.035 * (noise - low);
    high += 0.4 * (noise - high);
    samples[i] = (high - low) * (0.14 + 0.028 * Math.sin((2 * Math.PI * 7 * i) / samples.length));
  }
  for (let j = 0; j < 270; j++) {
    const start = Math.floor(Math.random() * samples.length);
    const freq = 230 + Math.random() ** 2 * 1400;
    const volume = 0.022 + Math.random() * 0.055;
    for (let i = 0; i < rate * 0.085; i++) {
      const t = i / rate;
      const index = (start + i) % samples.length;
      samples[index]! +=
        volume *
        Math.sin(2 * Math.PI * freq * t * (1 + 3 * t)) *
        Math.min(1, 600 * t) *
        Math.exp(-50 * t);
    }
  }
  return buffer;
}
