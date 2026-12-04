import type { AudioMix, TrackId } from "@/lib/types";
import { TRACK_IDS } from "@/lib/types";

interface TrackNode {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const RAMP_SECONDS = 0.14;

/**
 * Equal-power crossfade from tail into head so AudioBufferSourceNode loops gaplessly.
 */
function foldSeamlessLoop(
  raw: Float32Array,
  loopSamples: number,
  fadeSamples: number
): Float32Array {
  const out = new Float32Array(loopSamples);
  for (let i = 0; i < loopSamples; i++) {
    out[i] = raw[i];
  }
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const fadeIn = Math.sin(t * Math.PI * 0.5);
    const fadeOut = Math.cos(t * Math.PI * 0.5);
    out[i] = out[i] * fadeIn + raw[loopSamples + i] * fadeOut;
  }
  return out;
}

function createSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function buildRainBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 8;
  const fade = Math.floor(sr * 0.6);
  const loopLen = sr * duration;
  const totalLen = loopLen + fade;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const rand = createSeededRandom(101 + ch * 73);
    const raw = new Float32Array(totalLen);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lp = 0;
    let hp = 0;
    let prev = 0;

    for (let i = 0; i < totalLen; i++) {
      const white = rand() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.969 * b2 + white * 0.153852;
      b3 = 0.8665 * b3 + white * 0.3104856;
      b4 = 0.55 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.016898;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
      b6 = white * 0.115926;

      // Warm window-filtered rainfall
      lp += 0.24 * (pink - lp);
      hp = 0.96 * (hp + lp - prev);
      prev = lp;
      raw[i] = lp * 0.72 + hp * 0.32;
    }

    // Sparse gentle raindrops hitting glass/awning
    const dropCount = 95;
    for (let d = 0; d < dropCount; d++) {
      const start = Math.floor(rand() * (totalLen - Math.floor(sr * 0.08)));
      const freq = 950 + rand() * 1450;
      const amp = 0.02 + rand() * 0.035;
      const len = Math.floor(sr * (0.025 + rand() * 0.04));
      for (let j = 0; j < len; j++) {
        const env = Math.exp((-j / len) * 6.5);
        raw[start + j] += Math.sin((2 * Math.PI * freq * j) / sr) * env * amp;
      }
    }

    buffer.getChannelData(ch).set(foldSeamlessLoop(raw, loopLen, fade));
  }
  return buffer;
}

function buildRiverBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 9;
  const fade = Math.floor(sr * 0.8);
  const loopLen = sr * duration;
  const totalLen = loopLen + fade;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const rand = createSeededRandom(303 + ch * 97);
    const raw = new Float32Array(totalLen);
    let brown = 0;
    let mid = 0;
    let last = 0;
    const phase = ch * 1.4;

    for (let i = 0; i < totalLen; i++) {
      const t = i / sr;
      const white = rand() * 2 - 1;
      brown = (brown + 0.035 * white) / 1.035;
      const rippleEnv =
        0.72 +
        0.18 * Math.sin(2 * Math.PI * (2 / duration) * t + phase) +
        0.1 * Math.sin(2 * Math.PI * (5 / duration) * t + phase * 1.7);

      // Band-shaped water flow
      const hp = white - last * 0.92;
      last = white;
      mid += 0.09 * (hp * 0.25 - mid);
      raw[i] = (brown * 1.35 + mid * 0.9) * rippleEnv * 0.42;
    }

    buffer.getChannelData(ch).set(foldSeamlessLoop(raw, loopLen, fade));
  }
  return buffer;
}

function buildWindBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 12;
  const fade = Math.floor(sr * 1.0);
  const loopLen = sr * duration;
  const totalLen = loopLen + fade;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const rand = createSeededRandom(509 + ch * 131);
    const raw = new Float32Array(totalLen);
    let lp1 = 0;
    let lp2 = 0;
    const phase = ch * 1.1;

    for (let i = 0; i < totalLen; i++) {
      const t = i / sr;
      const white = rand() * 2 - 1;
      // Integer-cycle LFOs guarantee seamless harmonic phase at loop boundaries
      const gust =
        0.5 +
        0.32 * Math.sin(2 * Math.PI * (1 / duration) * t + phase) +
        0.18 * Math.sin(2 * Math.PI * (3 / duration) * t + phase * 0.5);
      const cutoff = 0.012 + gust * 0.045;
      lp1 += cutoff * (white - lp1);
      lp2 += cutoff * (lp1 - lp2);
      raw[i] = lp2 * (0.45 + gust * 0.55) * 0.7;
    }

    buffer.getChannelData(ch).set(foldSeamlessLoop(raw, loopLen, fade));
  }
  return buffer;
}

function buildCafeBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 10;
  const fade = Math.floor(sr * 0.8);
  const loopLen = sr * duration;
  const totalLen = loopLen + fade;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  for (let ch = 0; ch < 2; ch++) {
    const rand = createSeededRandom(701 + ch * 53);
    const raw = new Float32Array(totalLen);
    let low = 0;
    let murmurA = 0;
    let murmurB = 0;

    for (let i = 0; i < totalLen; i++) {
      const t = i / sr;
      const w = rand() * 2 - 1;
      low += 0.045 * (w - low);

      // Layered muffled room voices (syllable-rate envelopes)
      const voiceA =
        Math.max(0, Math.sin(2 * Math.PI * (19 / duration) * t + ch * 0.7)) *
        (0.5 + 0.5 * Math.sin(2 * Math.PI * (4 / duration) * t));
      const voiceB =
        Math.max(0, Math.sin(2 * Math.PI * (27 / duration) * t + 1.9 + ch)) *
        (0.5 + 0.5 * Math.sin(2 * Math.PI * (3 / duration) * t + 1.2));

      murmurA += 0.075 * (w * voiceA - murmurA);
      murmurB += 0.11 * (w * voiceB - murmurB);
      raw[i] = (low * 0.42 + murmurA * 0.65 + murmurB * 0.45) * 0.48;
    }

    // Subtle distant ceramic cup clinks
    for (let c = 0; c < 4; c++) {
      const pos = Math.floor((0.12 + c * 0.23 + ch * 0.04) * loopLen);
      const len = Math.floor(sr * 0.09);
      const f1 = 2150 + c * 180 + ch * 70;
      const f2 = f1 * 1.48;
      for (let j = 0; j < len && pos + j < totalLen; j++) {
        const env = Math.exp((-j / len) * 7.5);
        raw[pos + j] +=
          (Math.sin((2 * Math.PI * f1 * j) / sr) * 0.7 +
            Math.sin((2 * Math.PI * f2 * j) / sr) * 0.3) *
          env *
          0.025;
      }
    }

    buffer.getChannelData(ch).set(foldSeamlessLoop(raw, loopLen, fade));
  }
  return buffer;
}

function buildLofiBuffer(ctx: AudioContext): AudioBuffer {
  const sr = ctx.sampleRate;
  const duration = 16; // 4 chords x 4 seconds each (60 BPM feel)
  const loopLen = sr * duration;
  const buffer = ctx.createBuffer(2, loopLen, sr);

  // Warm Rhodes jazz voicings: Fmaj7 -> Em7 -> Dm7 -> Cmaj7
  const chords = [
    [174.61, 220.0, 261.63, 329.63, 392.0],
    [164.81, 196.0, 246.94, 293.66, 392.0],
    [146.83, 174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63, 392.0],
  ];

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    const rand = createSeededRandom(907 + ch * 41);
    const detune = ch === 0 ? 1.0 : 1.0022;

    chords.forEach((notes, chordIdx) => {
      const chordStart = Math.floor(chordIdx * 4 * sr);
      const chordLen = Math.floor(4.15 * sr);

      notes.forEach((freq, noteIdx) => {
        // Gentle staggered piano strum
        const offset = Math.floor(noteIdx * 0.045 * sr);
        for (let j = 0; j < chordLen; j++) {
          const idx = (chordStart + offset + j) % loopLen;
          const t = j / sr;
          const attack = Math.min(1, t / 0.045);
          const decay = Math.exp(-t * 0.88);
          const env = attack * decay;
          const f = freq * detune;
          const tone =
            Math.sin(2 * Math.PI * f * t) * 0.72 +
            Math.sin(2 * Math.PI * f * 2 * t) * 0.18 * Math.exp(-t * 2.2) +
            Math.sin(2 * Math.PI * f * 3 * t) * 0.06 * Math.exp(-t * 4.5);
          data[idx] += tone * env * 0.085;
        }
      });
    });

    // Subtle warm tape saturation + faint vinyl room softness
    let lp = 0;
    for (let i = 0; i < loopLen; i++) {
      const dust = rand() > 0.9993 ? (rand() * 2 - 1) * 0.018 : 0;
      const sample = Math.tanh((data[i] + dust) * 1.15);
      lp += 0.28 * (sample - lp);
      data[i] = lp * 0.82;
    }
  }
  return buffer;
}

class SuaraKotaAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private buffers = new Map<TrackId, AudioBuffer>();
  private nodes = new Map<TrackId, TrackNode>();
  private unlocked = false;

  private ensureContext(): AudioContext {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      throw new Error("Browser tidak mendukung Web Audio API.");
    }
    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);
    return this.ctx;
  }

  private getOrCreateBuffer(trackId: TrackId, ctx: AudioContext): AudioBuffer {
    const existing = this.buffers.get(trackId);
    if (existing) return existing;

    let created: AudioBuffer;
    switch (trackId) {
      case "rain":
        created = buildRainBuffer(ctx);
        break;
      case "river":
        created = buildRiverBuffer(ctx);
        break;
      case "wind":
        created = buildWindBuffer(ctx);
        break;
      case "cafe":
        created = buildCafeBuffer(ctx);
        break;
      case "lofi":
        created = buildLofiBuffer(ctx);
        break;
    }
    this.buffers.set(trackId, created);
    return created;
  }

  private ensureTrackNode(trackId: TrackId): TrackNode {
    const existing = this.nodes.get(trackId);
    if (existing) return existing;

    const ctx = this.ensureContext();
    const buffer = this.getOrCreateBuffer(trackId, ctx);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, ctx.currentTime);
    source.connect(gain);
    gain.connect(this.masterGain!);
    source.start(0);

    const node: TrackNode = { source, gain };
    this.nodes.set(trackId, node);
    return node;
  }

  public async unlockAndSync(
    tracks: AudioMix,
    masterVolume: number,
    isMuted: boolean
  ): Promise<void> {
    const ctx = this.ensureContext();
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    this.unlocked = true;
    this.syncMix(tracks, masterVolume, isMuted);
  }

  public syncMix(
    tracks: AudioMix,
    masterVolume: number,
    isMuted: boolean
  ): void {
    if (!this.unlocked || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const targetMaster = isMuted ? 0 : Math.max(0, Math.min(1, masterVolume));
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(
      targetMaster,
      now + RAMP_SECONDS
    );

    for (const id of TRACK_IDS) {
      const vol = Math.max(0, Math.min(1, tracks[id] ?? 0));
      const existing = this.nodes.get(id);
      if (!existing && vol <= 0) {
        continue; // Lazy-load buffer only once user activates this track
      }
      const node = existing ?? this.ensureTrackNode(id);
      node.gain.gain.cancelScheduledValues(now);
      node.gain.gain.setValueAtTime(node.gain.gain.value, now);
      node.gain.gain.linearRampToValueAtTime(vol, now + RAMP_SECONDS);
    }
  }

  public playTimerBell(): void {
    if (!this.unlocked || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.22);
      gain.gain.setValueAtTime(0.001, now + idx * 0.22);
      gain.gain.linearRampToValueAtTime(0.14, now + idx * 0.22 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.22 + 1.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.22);
      osc.stop(now + idx * 0.22 + 1.2);
    });
  }

  public dispose(): void {
    for (const node of this.nodes.values()) {
      try {
        node.source.stop();
        node.source.disconnect();
        node.gain.disconnect();
      } catch {
        // Ignore already stopped sources
      }
    }
    this.nodes.clear();
    this.buffers.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.unlocked = false;
  }
}

export const audioEngine = new SuaraKotaAudioEngine();
