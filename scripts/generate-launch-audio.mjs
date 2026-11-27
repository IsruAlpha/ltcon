/**
 * Bespoke, non-repetitive 17.87s (1072 frames @ 60fps) launch soundtrack
 * choreographed to @remocn/brand-guidelines scene transitions.
 *
 * Output: public/audio/land-launch-beat.wav (44.1kHz, 16-bit stereo PCM)
 */
import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const FPS = 60;
const TOTAL_FRAMES = 1072;
const DURATION_SEC = TOTAL_FRAMES / FPS;
const NUM_SAMPLES = Math.ceil(SAMPLE_RATE * DURATION_SEC);

const dryL = new Float32Array(NUM_SAMPLES);
const dryR = new Float32Array(NUM_SAMPLES);
const wetL = new Float32Array(NUM_SAMPLES);
const wetR = new Float32Array(NUM_SAMPLES);

const frameToSec = (f) => f / FPS;

let seed = 90701;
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

// Warm felt-like / analog pad with subtle organic drift
function addWarmPad(startSec, durSec, freqs, gain, cutoffStart = 650, cutoffEnd = 1500, attack = 0.09) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  const lpL = new Float32Array(freqs.length);
  const lpR = new Float32Array(freqs.length);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / durSec;
    const atk = Math.min(1, t / attack);
    const rel = Math.min(1, (durSec - t) / Math.min(0.7, durSec * 0.45));
    const env = atk * Math.max(0, rel);

    const cutoff = cutoffStart + (cutoffEnd - cutoffStart) * p;
    const alpha = Math.min(0.42, (2 * Math.PI * cutoff) / SAMPLE_RATE);

    let sumL = 0;
    let sumR = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k];
      const drift = 1 + 0.0008 * Math.sin(2 * Math.PI * 0.45 * t + k);
      const o1 = Math.sin(2 * Math.PI * f * 0.9988 * drift * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * 0.9988 * t);
      const o2 = Math.sin(2 * Math.PI * f * 1.0012 * drift * t) + 0.3 * Math.sin(2 * Math.PI * f * 2 * 1.0012 * t);
      lpL[k] += alpha * (o1 - lpL[k]);
      lpR[k] += alpha * (o2 - lpR[k]);
      sumL += lpL[k];
      sumR += lpR[k];
    }
    const v = (gain * env) / Math.sqrt(freqs.length);
    addDry(start + i, sumL * v, sumR * v, 0.36);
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
    const s = (Math.sin(2 * Math.PI * freq * t) * 0.88 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.12) * env * gain;
    addDry(start + i, s, s, 0.0);
  }
}

function addPluck(startSec, freq, gain = 0.18, pan = 0, reverb = 0.45, decay = 11) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.48;
  const len = Math.floor(dur * SAMPLE_RATE);
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.exp(-t * decay) * Math.min(1, t / 0.003);
    const tone =
      Math.sin(2 * Math.PI * freq * t) * 0.68 +
      Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 18) +
      Math.sin(2 * Math.PI * freq * 3 * t) * 0.1 * Math.exp(-t * 30);
    const s = tone * env * gain;
    addDry(start + i, s * panL, s * panR, reverb);
  }
}

// Humanized mechanical keystroke
function addKeystroke(startSec, isErase = false, pan = 0, vel = 1) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.03;
  const len = Math.floor(dur * SAMPLE_RATE);
  const baseFreq = isErase ? 320 + rand() * 55 : 580 + rand() * 160;
  const clickFreq = isErase ? 1650 : 2850 + rand() * 700;
  const gain = (isErase ? 0.08 : 0.115) * vel;
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const thock = Math.sin(2 * Math.PI * baseFreq * t) * Math.exp(-t * 145);
    const click = (Math.sin(2 * Math.PI * clickFreq * t) * 0.5 + (rand() * 2 - 1) * 0.5) * Math.exp(-t * 270);
    const s = (thock * 0.68 + click * 0.32) * gain;
    addDry(start + i, s * panL, s * panR, 0.1);
  }
}

function addKick(startSec, gain = 0.6, startPitch = 185) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.26;
  const len = Math.floor(dur * SAMPLE_RATE);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 47 + (startPitch - 47) * Math.exp(-t * 38);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const body = Math.sin(phase) * Math.exp(-t * 13.5);
    const transient = Math.exp(-t * 220) * 0.28;
    const s = (body + transient) * gain;
    addDry(start + i, s, s, 0.02);
  }
}

function addRim(startSec, gain = 0.22, pan = -0.15) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = 0.045;
  const len = Math.floor(dur * SAMPLE_RATE);
  const panL = Math.cos(((pan + 1) * Math.PI) / 4);
  const panR = Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const s =
      (Math.sin(2 * Math.PI * 820 * t) * 0.6 +
        Math.sin(2 * Math.PI * 1640 * t) * 0.4) *
      Math.exp(-t * 110) *
      gain;
    addDry(start + i, s * panL, s * panR, 0.2);
  }
}

function addClapSnare(startSec, gain = 0.28, ghost = false) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = ghost ? 0.09 : 0.18;
  const len = Math.floor(dur * SAMPLE_RATE);
  const g = ghost ? gain * 0.42 : gain;
  let hp = 0;
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const white = rand() * 2 - 1;
    hp = 0.78 * (hp + white - prev);
    prev = white;
    const flam = !ghost && t < 0.013 ? Math.exp(-t * 170) * 0.55 : Math.exp(-(t - (ghost ? 0 : 0.013)) * (ghost ? 42 : 24));
    const body = Math.sin(2 * Math.PI * 192 * t) * Math.exp(-t * 40) * 0.42;
    const sL = (hp * flam * 0.8 + body) * g;
    const sR = (hp * flam * 0.84 + body) * g;
    addDry(start + i, sL, sR, ghost ? 0.15 : 0.26);
  }
}

function addHat(startSec, gain = 0.1, open = false, pan = 0.15) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const dur = open ? 0.22 : 0.04;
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
    const env = Math.exp(-t * (open ? 14 : 90));
    const s = hp * env * gain;
    addDry(start + i, s * panL, s * panR, open ? 0.22 : 0.06);
  }
}

function addRiser(startSec, durSec, gain = 0.18, descending = false) {
  const start = Math.floor(startSec * SAMPLE_RATE);
  const len = Math.floor(durSec * SAMPLE_RATE);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / SAMPLE_RATE;
    const p = t / durSec;
    const curve = descending ? 1 - p : p;
    const env = Math.sin(Math.PI * p) * (0.3 + 0.7 * curve);
    const cutoff = 240 + 3600 * curve * curve;
    const alpha = Math.min(0.6, (2 * Math.PI * cutoff) / SAMPLE_RATE);
    const white = rand() * 2 - 1;
    lp += alpha * (white - lp);
    const s = lp * env * gain;
    addDry(start + i, s * 0.95, s * 1.05, 0.35);
  }
}

// ── 1. Identity (0 - 118): Organic Fmaj9 breath + soft sub-bloom ─────────────
addWarmPad(frameToSec(8), 2.1, [174.61, 220.0, 261.63, 329.63, 392.0], 0.24, 480, 1150, 0.2);
addSubBass(frameToSec(18), 1.65, 87.31, 0.25);
addKick(frameToSec(18), 0.36, 130);

// ── 2. 4-Panel Dashboard (118 - 326): Distinct tactile texture per panel ─────
addWarmPad(frameToSec(118), 3.45, [146.83, 220.0, 261.63, 329.63, 440.0], 0.25, 650, 1500, 0.05);
addSubBass(frameToSec(118), 1.5, 73.42, 0.31);
addSubBass(frameToSec(211), 1.4, 87.31, 0.31);

// 118 AI CHAT: deep pulse
addKick(frameToSec(118), 0.54);
// 166 SPIN: subtle double rim-spin
addRim(frameToSec(166), 0.2, -0.25);
addRim(frameToSec(171), 0.14, 0.25);
// 211 SAVED IDEAS: warm marimba grace double-tap
addPluck(frameToSec(211), 440.0, 0.12, -0.3, 0.35, 16);
addPluck(frameToSec(215), 587.33, 0.16, 0.2, 0.4, 12);
// 249 LAUNCH KIT: tight clap + hat
addClapSnare(frameToSec(249), 0.29);
addHat(frameToSec(264), 0.08, false, 0.2);
// 276->294 Wipe: breathy riser into clean cut
addRiser(frameToSec(274), 0.33, 0.17, false);
addKick(frameToSec(294), 0.48, 150);

// ── 3. Typography & Quick Cuts (294 - 614) ───────────────────────────────────
addWarmPad(frameToSec(294), 2.75, [233.08, 293.66, 349.23, 440.0], 0.19, 620, 1050, 0.08);
addWarmPad(frameToSec(460), 2.65, [261.63, 329.63, 392.0, 466.16], 0.21, 780, 1850, 0.08);

// Humanized typing cadence for "Stop searching." (324-380)
const typeOffsets1 = [0, 3, 7, 10, 15, 18, 22, 26, 29, 34, 38, 42, 46, 51, 55];
typeOffsets1.forEach((off, i) => {
  addKeystroke(frameToSec(324 + off), false, ((i % 5) - 2) * 0.14, 0.85 + (i % 3) * 0.12);
});
// Softer backspace thocks (395-430)
for (let i = 0; i < 7; i++) {
  addKeystroke(frameToSec(395 + i * 5), true, -0.18, 0.8 + (i % 2) * 0.15);
}
// Humanized typing cadence for "Start building." (443-493)
const typeOffsets2 = [0, 3, 6, 10, 14, 17, 21, 24, 28, 31, 35, 39, 43, 46, 49];
typeOffsets2.forEach((off, i) => {
  addKeystroke(frameToSec(443 + off), false, ((i % 5) - 2) * 0.14, 0.85 + (i % 3) * 0.12);
});

// Tension riser from 498 -> 614
addRiser(frameToSec(498), frameToSec(614 - 498), 0.22, false);

// 6 Quick Cuts (512, 538, 550, 562, 578, 594) — varied percussive textures, NOT repeated plucks
addKick(frameToSec(512), 0.45, 160);
addRim(frameToSec(538), 0.24, 0.28);
addPluck(frameToSec(550), 440.0, 0.16, -0.25, 0.3, 18);
addClapSnare(frameToSec(562), 0.24, false);
addKick(frameToSec(578), 0.42, 120);
addHat(frameToSec(594), 0.14, true, 0.0);
addPluck(frameToSec(594), 698.46, 0.15, 0.2, 0.5, 14);

// ── 4. Collage Groove (614 - 806): Syncopated 2-bar beat + evolving chords ───
addWarmPad(frameToSec(614), 1.15, [174.61, 220.0, 261.63, 329.63, 392.0], 0.29, 1150, 2200, 0.02); // Fmaj9
addSubBass(frameToSec(614), 1.1, 87.31, 0.35);

addWarmPad(frameToSec(680), 0.55, [164.81, 246.94, 293.66, 392.0], 0.22, 1100, 1700, 0.02); // Em7 passing
addSubBass(frameToSec(680), 0.5, 82.41, 0.3);

addWarmPad(frameToSec(710), 1.15, [146.83, 220.0, 261.63, 329.63, 440.0], 0.29, 1150, 2000, 0.02); // Dm9
addSubBass(frameToSec(710), 1.05, 73.42, 0.35);

addWarmPad(frameToSec(775), 0.58, [130.81, 196.0, 233.08, 293.66, 349.23], 0.24, 1000, 1500, 0.02); // C9sus4 turnaround
addSubBass(frameToSec(775), 0.5, 65.41, 0.3);

// Syncopated, human-grooved drum hits (not a rigid 16th loop)
const kickFrames = [614, 636, 659, 689, 710, 732, 755, 785];
kickFrames.forEach((f) => addKick(frameToSec(f), 0.6));

const snareFrames = [644, 704, 740, 796];
snareFrames.forEach((f) => addClapSnare(frameToSec(f), 0.31, false));

const ghostFrames = [629, 674, 725, 770];
ghostFrames.forEach((f) => addClapSnare(frameToSec(f), 0.26, true));

const hatPattern = [
  { f: 622, open: false }, { f: 652, open: true }, { f: 667, open: false },
  { f: 682, open: false }, { f: 718, open: false }, { f: 748, open: true },
  { f: 763, open: false }, { f: 792, open: false },
];
hatPattern.forEach((h, i) => addHat(frameToSec(h.f), h.open ? 0.11 : 0.08, h.open, i % 2 === 0 ? 0.2 : -0.2));

// ── 5. Cinematic Outro (806 - 1072): Clean space -> 3 chimes -> warm resolve ─
addWarmPad(frameToSec(806), 2.3, [233.08, 293.66, 349.23, 440.0], 0.25, 850, 1300, 0.04); // Bbmaj7
addSubBass(frameToSec(806), 2.1, 116.54, 0.29);
addKick(frameToSec(806), 0.52, 145);
addRim(frameToSec(836), 0.18, 0.15);

// 3 Tile flips ("Discover. Build. Ship.")
addRiser(frameToSec(852), 0.22, 0.14, true);
addPluck(frameToSec(860), 523.25, 0.17, -0.4, 0.55, 10);
addPluck(frameToSec(863), 659.25, 0.17, 0.0, 0.55, 10);
addPluck(frameToSec(866), 783.99, 0.2, 0.4, 0.6, 9);

// Clean breath into final Land lockup (926 - 944)
addRiser(frameToSec(926), frameToSec(18), 0.19, false);

// Final Land Lockup (944 - 1072): Deep sub-impact + warm Fmaj9 + single pure C6 harmonic
addKick(frameToSec(944), 0.64, 150);
addSubBass(frameToSec(944), 1.95, 87.31, 0.34);
addWarmPad(frameToSec(944), 2.08, [174.61, 220.0, 261.63, 329.63, 392.0, 523.25], 0.33, 1650, 520, 0.02);
addPluck(frameToSec(944), 1046.5, 0.14, 0, 0.72, 6.5);

// ── STEREO MULTI-TAP REVERB BUS & WAV EXPORT ─────────────────────────────────
const tapDelays = [
  Math.floor(0.031 * SAMPLE_RATE),
  Math.floor(0.053 * SAMPLE_RATE),
  Math.floor(0.079 * SAMPLE_RATE),
  Math.floor(0.127 * SAMPLE_RATE),
  Math.floor(0.181 * SAMPLE_RATE),
];
const tapGains = [0.26, 0.2, 0.15, 0.1, 0.07];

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

const fadeSamples = Math.floor(0.18 * SAMPLE_RATE);
for (let i = 0; i < fadeSamples; i++) {
  const g = i / fadeSamples;
  const idx = NUM_SAMPLES - 1 - i;
  mixL[idx] *= g;
  mixR[idx] *= g;
}

const outDir = path.join(process.cwd(), "public", "audio");
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, "land-launch-beat.wav");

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
