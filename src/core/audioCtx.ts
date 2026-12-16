/** One shared AudioContext for music + ambience. Browsers start it suspended until a key/click. */
let ctx: AudioContext | null = null;

export function audioCtx(): AudioContext | null {
  try {
    if (!ctx) {
      ctx = new AudioContext();
      const resume = (): void => void ctx?.resume();
      window.addEventListener('keydown', resume);
      window.addEventListener('pointerdown', resume);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

let noiseBuf: AudioBuffer | null = null;
/** 2 s of white noise, shared. */
export function noiseBuffer(c: AudioContext): AudioBuffer {
  if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
    noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
