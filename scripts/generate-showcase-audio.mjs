/**
 * Frame-accurate 26.67s (1600 frames @ 60fps) soundtrack for
 * @remocn/launch-anything (LandProductShowcase).
 *
 * Output: public/audio/land-showcase-beat.wav (44.1kHz, 16-bit stereo PCM)
 */
import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const FPS = 60;
const TOTAL_FRAMES = 1600;
const DURATION_SEC = TOTAL_FRAMES / FPS;
const NUM_SAMPLES = Math.ceil(SAMPLE_RATE * DURATION_SEC);

const dryL = new Float32Array(NUM_SAMPLES);
const dryR = new Float32Array(NUM_SAMPLES);
const wetL = new Float32Array(NUM_SAMPLES);
const wetR = new Float32Array(NUM_SAMPLES);

const frameToSec = (f) => f / FPS;

let seed = 77321;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 0xffffffff;
}

function addDry(idx, l, r, reverbSend = 0) {
  if (idx < 0 || idx >= NUM_SAMPLES) return;
  dryL[idx] += l;
  dryR[idx] += r;
  if (reverbSend > 0) {
    wetL[idx] += l * reverbSend;
    wetR[idx] += r * reverbSend;
  }
}

function addWarmPad(startSec, durSec, freqs, gain, cutoffStart = 650, cutoffEnd = 1600, attack = 0.08) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const lpL = new Float32Array(freqs.length);
  const lpR = new Float32Array(freqs.length);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / durSec;
    const atk = Math.min(1, t / attack);
    const rel = Math.min(1, (durSec - t) / Math.min(0.65, durSec * 0.45));
    const env = atk * Math.max(0, rel);
    const cutoff = cutoffStart + (cutoffEnd - cutoffStart) * p;
    const alpha = Math.min(0.45, (2 * Math.PI * cutoff) / SAMPLE_RATE);

    let sumL = 0;
    let sumR = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k];
      const o1 = Math.sin(2 * Math.PI * f * 0.9986 * t) + 0.32 * Math.sin(2 * Math.PI * f * 2 * 0.9986 * t);
      const o2 = Math.sin(2 * Math.PI * f * 1.0014 * t) + 0.32 * Math.sin(2 * Math.PI * f * 2 * 1.0014 * t);
      lpL[k] += alpha * (o1 - lpL[k]);
      lpR[k] += alpha * (o2 - lpR[k]);
      sumL += lpL[k];
      sumR += lpR[k];
    }
    const v = (gain * env) / Math.sqrt(freqs.length);
    addDry(start + i, sumL * v, sumR * v, 0.35);
  }
}

function addSubBass(startSec, durSec, freq, gain = 0.32) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const atk = Math.min(1, t / 0.025);
    const rel = Math.min(1, (durSec - t) / 0.14);
    const env = atk * Math.max(0, rel);
    const s = (Math.sin(2 * Math.PI * freq * t) * 0.86 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.14) * env * gain;
    addDry(start + i, s, s, 0.0);
  }
}

function addPluck(startSec, freq, gain = 0.18, pan = 0, reverb = 0.45, decay = 11) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.45;
  const len = Math.floor(dur * SAMPLE_RATE);
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * decay) * Math.min(1, t / 0.003);
    const tone =
      Math.sin(2 * Math.PI * freq * t) * 0.66 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.24 * Math.exp(-t * 18) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.1 * Math.exp(-t * 28);
    const s = tone * env * gain;
    addDry(start + i, s * panL, s * panR, reverb);
  }
}

function addKeystroke(startSec, pan = 0, gain = 0.11) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.03 * SAMPLE_RATE);
  const baseFreq = 600 + rand() * 140;
  const clickFreq = 2900 + rand() * 600;
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const thock = Math.sin(2 * Math.PI * baseFreq * t) * Math.exp(-t * 145);
    const click = (Math.sin(2 * Math.PI * clickFreq * t) * 0.5 + (rand() * 2 - 1) * 0.5) * Math.exp(-t * 260);
    const s = (thock * 0.65 + click * 0.35) * gain;
    addDry(start + i, s * panL, s * panR, 0.12);
  }
}

function addKick(startSec, gain = 0.6) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.25 * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 47 + 145 * Math.exp(-t * 38);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) * Math.exp(-t * 13.5);
    const transient = Math.exp(-t * 215) * 0.3;
    const s = (body + transient) * gain;
    addDry(start + i, s, s, 0.02);
  }
}

function addClapSnare(startSec, gain = 0.29) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(0.18 * SAMPLE_RATE);
  let hp = 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const white = rand() * 2 - 1;
    hp = 0.78 * (hp + white - prev);
    prev = white;
    const flam = t < 0.013 ? Math.exp(-t * 165) * 0.55 : Math.exp(-(t - 0.013) * 24);
    const body = Math.sin(2 * Math.PI * 190 * t) * Math.exp(-t * 38) * 0.42;
    const s = (hp * flam * 0.8 + body) * gain;
    addDry(start + i, s * 0.98, s * 1.02, 0.24);
  }
}

function addHat(startSec, gain = 0.1, open = false, pan = 0.12) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = open ? 0.2 : 0.04;
  const len = Math.floor(dur * SAMPLE_RATE);
  let hp = 0;
  let prev = 0;
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const white = rand() * 2 - 1;
    hp = 0.88 * (hp + white - prev);
    prev = white;
    const env = Math.exp(-t * (open ? 15 : 88));
    const s = hp * env * gain;
    addDry(start + i, s * panL, s * panR, open ? 0.22 : 0.07);
  }
}

function addRiser(startSec, durSec, gain = 0.2, descending = false) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / durSec;
    const curve = descending ? 1 - p : p;
    const env = Math.sin(Math.PI * p) * (0.35 + 0.65 * curve);
    const cutoff = 240 + 3600 * curve * curve;
    const alpha = Math.min(0.6, (2 * Math.PI * cutoff) / SAMPLE_RATE);
    const white = rand() * 2 - 1;
    lp += alpha * (white - lp);
    const s = lp * env * gain;
    addDry(start + i, s * 0.95, s * 1.05, 0.35);
  }
}

// 1. Opening (0 - 228): Warm Dmaj9 atmospheric swell
addWarmPad(frameToSec(10), 3.6, [146.83, 185.0, 220.0, 277.18, 329.63], 0.25, 450, 1300, 0.25);
addSubBass(frameToSec(24), 3.1, 73.42, 0.26);
addKick(frameToSec(24), 0.38);

// 2. Action & Portal (228 - 440): Button click at 5.35s, portal whoosh at 5.83s -> 7.33s
addWarmPad(frameToSec(228), 3.4, [123.47, 185.0, 220.0, 293.66], 0.24, 650, 1750, 0.08);
addKick(frameToSec(228), 0.48);
addKeystroke(5.35, 0, 0.22); // crisp button click
addPluck(5.35, 880.0, 0.16, 0, 0.35, 16);
addRiser(5.83, 1.48, 0.22, false); // portal zoom into laptop

// 3. Showcase Laptop (440 - 907): Energetic 120 BPM groove across 7 screens
const showcaseCuts = [440, 506, 555, 621, 675, 741, 841];
const showcaseNotes = [587.33, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33];

addWarmPad(frameToSec(440), 3.9, [146.83, 185.0, 220.0, 277.18, 329.63], 0.28, 1100, 2200, 0.03); // Dmaj9
addSubBass(frameToSec(440), 3.8, 73.42, 0.35);

addWarmPad(frameToSec(675), 3.8, [123.47, 185.0, 220.0, 293.66, 369.99], 0.28, 1100, 2100, 0.03); // Bm9
addSubBass(frameToSec(675), 3.7, 61.74, 0.35);

for (let step = 0; step < 62; step++) {
  const f = 440 + step * 7.5;
  if (f >= 907) break;
  const t = frameToSec(f);
  if (step % 4 === 0) addKick(t, 0.58);
  if (step % 8 === 4) addClapSnare(t, 0.29);
  addHat(t, step % 2 === 0 ? 0.1 : 0.055, step % 8 === 6, step % 2 === 0 ? 0.18 : -0.18);
}

showcaseCuts.forEach((f, idx) => {
  addPluck(frameToSec(f), showcaseNotes[idx], 0.16, idx % 2 === 0 ? -0.25 : 0.25, 0.42, 13);
});

// 4. Proof & Industry & Space (907 - 1293)
addWarmPad(frameToSec(907), 3.4, [196.0, 246.94, 293.66, 369.99], 0.25, 900, 1450, 0.04); // Gmaj7
addSubBass(frameToSec(907), 3.2, 98.0, 0.3);
addKick(frameToSec(907), 0.54);
addClapSnare(frameToSec(967), 0.25);

addWarmPad(frameToSec(1110), 3.0, [220.0, 277.18, 329.63, 392.0], 0.24, 950, 1750, 0.05); // A7sus4
addKick(frameToSec(1021), 0.5);
addKick(frameToSec(1110), 0.48);
addRiser(frameToSec(1213), frameToSec(80), 0.2, false);

// 5. Address (1293 - 1423): land.app typing & glow chime
addWarmPad(frameToSec(1293), 2.1, [146.83, 185.0, 220.0, 277.18], 0.22, 700, 1200, 0.04);
addKick(frameToSec(1293), 0.5);
for (let i = 0; i < 8; i++) {
  addKeystroke(21.94 + i * 0.072, ((i % 4) - 1.5) * 0.15, 0.1);
}
addPluck(22.15, 1174.66, 0.16, 0, 0.65, 9);

// 6. Closing Mark (1423 - 1600): Deep sub-impact + Dmaj9 resolve
addKick(frameToSec(1423), 0.62);
addSubBass(frameToSec(1423), 2.4, 73.42, 0.34);
addWarmPad(frameToSec(1423), 2.8, [146.83, 185.0, 220.0, 277.18, 329.63, 440.0], 0.32, 1650, 520, 0.02);
addPluck(frameToSec(1423), 880.0, 0.15, 0, 0.72, 6.5);

// Stereo multi-tap reverb bus
const tapDelays = [
  Math.floor(0.031 * SAMPLE_RATE),
  Math.floor(0.053 * SAMPLE_RATE),
  Math.floor(0.079 * SAMPLE_RATE),
  Math.floor(0.127 * SAMPLE_RATE),
  Math.floor(0.181 * SAMPLE_RATE),
];
const tapGains = [0.25, 0.19, 0.14, 0.1, 0.06];

const mixL = new Float32Array(NUM_SAMPLES);
const mixR = new Float32Array(NUM_SAMPLES);

for (let i = 0; i < NUM_SAMPLES; i++) {
  let revL = 0;
  let revR = 0;
  for (let t = 0; t < tapDelays.length; t++) {
    const idx = i - tapDelays[t];
    if (idx >= 0) {
      revL += (t % 2 === 0 ? wetL[idx] : wetR[idx]) * tapGains[t];
      revR += (t % 2 === 0 ? wetR[idx] : wetL[idx]) * tapGains[t];
    }
  }
  mixL[i] = dryL[i] + revL;
  mixR[i] = dryR[i] + revR;
}

const fadeSamples = Math.floor(0.2 * SAMPLE_RATE);
for (let i = 0; i < fadeSamples; i++) {
  const g = i / fadeSamples;
  const idx = NUM_SAMPLES - 1 - i;
  mixL[idx] *= g;
  mixR[idx] *= g;
}

const outDir = path.join(process.cwd(), "public", "audio");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "land-showcase-beat.wav");

const dataBytes = NUM_SAMPLES * 4;
const buffer = Buffer.alloc(44 + dataBytes);

buffer.write("RIFF", 0);
buffer.writeUInt32LE(36 + dataBytes, 4);
buffer.write("WAVE", 8);
buffer.write("fmt ", 12);
buffer.writeUInt32LE(16, 16);
buffer.writeUInt16LE(1, 20);
buffer.writeUInt16LE(2, 22);
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
buffer.writeUInt16LE(4, 32);
buffer.writeUInt16LE(16, 34);
buffer.write("data", 36);
buffer.writeUInt32LE(dataBytes, 40);

for (let i = 0; i < NUM_SAMPLES; i++) {
  const l = Math.tanh(mixL[i] * 0.9);
  const r = Math.tanh(mixR[i] * 0.9);
  buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(l * 32767))), 44 + i * 4);
  buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(r * 32767))), 44 + i * 4 + 2);
}

fs.writeFileSync(outPath, buffer);
console.log(`Generated ${outPath} (${(buffer.length / 1024).toFixed(1)} KB, ${DURATION_SEC.toFixed(2)}s)`);
