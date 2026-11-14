let audioCtx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

function ac(): AudioContext | null {
  try {
    if (!audioCtx) {
      const Ctor: typeof AudioContext | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctor) return null;
      audioCtx = new Ctor();
      master = audioCtx.createGain();
      master.gain.value = 0.75;
      master.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") void audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function tickAt(ctx: AudioContext, time: number) {
  const src = ctx.createBufferSource();
  src.buffer = getNoise(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400 + Math.random() * 800;
  bp.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.3, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.025);
  src.connect(bp);
  bp.connect(g);
  if (master) g.connect(master);
  src.start(time);
  src.stop(time + 0.03);
}

function thunkAt(ctx: AudioContext, time: number) {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(110, time);
  osc.frequency.exponentialRampToValueAtTime(55, time + 0.09);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.5, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
  if (master) g.connect(master);
  osc.connect(g);
  osc.start(time);
  osc.stop(time + 0.14);
}

function dingAt(ctx: AudioContext, time: number) {
  const notes: Array<[number, number, number]> = [
    [880, 0.12, 0],
    [1320, 0.06, 0.06],
  ];
  for (const [freq, vol, delay] of notes) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, time + delay);
    g.gain.exponentialRampToValueAtTime(0.001, time + delay + 0.35);
    if (master) g.connect(master);
    osc.connect(g);
    osc.start(time + delay);
    osc.stop(time + delay + 0.4);
  }
}

// Schedule one ratchet tick per word passing the window, spaced to match the
// expo-out reel easing, then the landing thunk (and a ding on the finale).
export function scheduleReelSound(
  steps: number,
  duration: number,
  finale: boolean
) {
  const ctx = ac();
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + 0.02;
  const T = duration / 1000;
  for (let k = 1; k <= steps; k++) {
    const t = -0.1 * Math.log2(1 - 0.999 * (k / steps));
    tickAt(ctx, t0 + t * T);
  }
  thunkAt(ctx, t0 + T);
  if (finale) dingAt(ctx, t0 + T + 0.05);
}

export function playThunk() {
  const ctx = ac();
  if (!ctx) return;
  thunkAt(ctx, ctx.currentTime + 0.02);
}
