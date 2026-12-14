/** Web Audio SFX engine: procedural retro-ARPG synthesis, optional .ogg/.mp3 overrides, pitch variation and voice limiting. */

import { clamp } from '@shared/math';

export type SfxId =
  | 'attack'
  | 'crit'
  | 'dash'
  | 'skill'
  | 'hurt'
  | 'kill'
  | 'elite_kill'
  | 'coin'
  | 'levelup'
  | 'chest'
  | 'boss_warn'
  | 'ui_click';

export interface PlaySfxOptions {
  /** Multiplier applied on top of master volume (0..1). */
  volume?: number;
  /** Optional explicit pitch shift in cents; defaults to random +-110 cents. */
  pitchCents?: number;
}

export interface SoundDriver {
  unlock(): void;
  suspend(): void;
  resume(): void;
  playProcedural(sfxId: SfxId, volume: number, detuneCents: number, onEnded: () => void): boolean;
  playUrl?(url: string, volume: number, detuneCents: number, onEnded: () => void): boolean;
  preloadUrl?(url: string): void;
}

export interface SoundEngineOptions {
  maxVoices?: number;
  cooldownMs?: number;
  now?: () => number;
  random?: () => number;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
}

const STORAGE_KEY = 'masmorra.audio';
const DEFAULT_MAX_VOICES = 16;
const DEFAULT_COOLDOWN_MS = 40;
const DEFAULT_PITCH_SPREAD_CENTS = 110;

interface PersistedAudioPrefs {
  volume: number;
  muted: boolean;
}

export class SoundEngine {
  private readonly maxVoices: number;
  private readonly cooldownMs: number;
  private readonly now: () => number;
  private readonly random: () => number;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;
  private readonly lastPlayedAt = new Map<SfxId, number>();
  private readonly urlOverrides = new Map<SfxId, string>();

  private unlocked = false;
  private suspended = false;
  private activeVoices = 0;
  private volume = 0.7;
  private muted = false;

  constructor(private readonly driver: SoundDriver, options: SoundEngineOptions = {}) {
    this.maxVoices = options.maxVoices ?? DEFAULT_MAX_VOICES;
    this.cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
    this.now = options.now ?? (() => Date.now());
    this.random = options.random ?? Math.random;
    this.storage = options.storage !== undefined ? options.storage : defaultStorage();
    this.loadPreferences();
  }

  get activeVoiceCount(): number {
    return this.activeVoices;
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(value: number): void {
    this.volume = clamp(Number.isFinite(value) ? value : this.volume, 0, 1);
    this.savePreferences();
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = Boolean(muted);
    this.savePreferences();
  }

  unlock(): void {
    if (!this.unlocked) {
      this.unlocked = true;
      this.driver.unlock();
    }
  }

  suspend(): void {
    if (this.suspended) return;
    this.suspended = true;
    this.driver.suspend();
  }

  resume(): void {
    if (!this.suspended) return;
    this.suspended = false;
    if (!this.muted) this.driver.resume();
  }

  /** Registers an external .ogg/.mp3 URL override for an sfxId without changing callers. */
  registerAudioUrl(sfxId: SfxId, url: string): void {
    this.urlOverrides.set(sfxId, url);
    this.driver.preloadUrl?.(url);
  }

  play(sfxId: SfxId, opts?: PlaySfxOptions): boolean {
    if (!this.unlocked || this.muted || this.suspended || this.volume <= 0) return false;
    if (this.activeVoices >= this.maxVoices) return false;

    const ts = this.now();
    const prev = this.lastPlayedAt.get(sfxId);
    if (prev !== undefined && ts - prev < this.cooldownMs) return false;

    const effectiveVolume = clamp(this.volume * (opts?.volume ?? 1), 0, 1);
    if (effectiveVolume <= 0) return false;

    const detuneCents =
      opts?.pitchCents !== undefined
        ? opts.pitchCents
        : Math.round((this.random() * 2 - 1) * DEFAULT_PITCH_SPREAD_CENTS);

    let finished = false;
    const onEnded = () => {
      if (finished) return;
      finished = true;
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };

    const customUrl = this.urlOverrides.get(sfxId);
    let started = false;
    if (customUrl && this.driver.playUrl) {
      started = this.driver.playUrl(customUrl, effectiveVolume, detuneCents, onEnded);
    }
    if (!started) {
      started = this.driver.playProcedural(sfxId, effectiveVolume, detuneCents, onEnded);
    }
    if (!started) return false;

    this.activeVoices++;
    this.lastPlayedAt.set(sfxId, ts);
    return true;
  }

  private loadPreferences(): void {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedAudioPrefs>;
      if (typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)) {
        this.volume = clamp(parsed.volume, 0, 1);
      }
      if (typeof parsed.muted === 'boolean') {
        this.muted = parsed.muted;
      }
    } catch {
      // ignore corrupted storage entry
    }
  }

  private savePreferences(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(STORAGE_KEY, JSON.stringify({ volume: this.volume, muted: this.muted }));
    } catch {
      // ignore storage quota / private-mode errors
    }
  }
}

function defaultStorage(): Pick<Storage, 'getItem' | 'setItem'> | null {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/** Browser Web Audio API driver with procedural retro-ARPG synthesis and decoded AudioBuffer cache. */
export class WebAudioDriver implements SoundDriver {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private readonly rawBuffers = new Map<string, ArrayBuffer>();
  private readonly buffers = new Map<string, AudioBuffer>();
  private readonly loadingUrls = new Set<string>();
  private readonly decodingUrls = new Set<string>();

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.25);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buf;
    return buf;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx) {
      for (const [url, raw] of this.rawBuffers) {
        this.decodeCachedUrl(ctx, url, raw);
      }
    }
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private decodeCachedUrl(ctx: AudioContext, url: string, raw: ArrayBuffer): void {
    if (this.buffers.has(url) || this.decodingUrls.has(url)) return;
    this.decodingUrls.add(url);
    ctx
      .decodeAudioData(raw.slice(0))
      .then((decoded) => {
        this.buffers.set(url, decoded);
        this.rawBuffers.delete(url);
      })
      .catch(() => {
        // fallback cleanly to procedural synthesis if audio file cannot be decoded
      })
      .finally(() => {
        this.decodingUrls.delete(url);
      });
  }

  preloadUrl(url: string): void {
    if (this.buffers.has(url) || this.rawBuffers.has(url) || this.loadingUrls.has(url)) return;
    if (typeof fetch !== 'function') return;
    this.loadingUrls.add(url);
    fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error('HTTP ' + res.status))))
      .then((arr) => {
        // Avoid creating AudioContext before the first user gesture
        if (this.ctx) {
          this.decodeCachedUrl(this.ctx, url, arr);
        } else {
          this.rawBuffers.set(url, arr);
        }
      })
      .catch(() => {
        // fallback cleanly to procedural synthesis if audio file is unavailable
      })
      .finally(() => {
        this.loadingUrls.delete(url);
      });
  }

  playUrl(url: string, volume: number, detuneCents: number, onEnded: () => void): boolean {
    const ctx = this.ensureContext();
    const buffer = this.buffers.get(url);
    if (!ctx || !buffer) {
      this.preloadUrl(url);
      return false;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.detune.value = detuneCents;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.onended = onEnded;
    src.start();
    return true;
  }

  playProcedural(sfxId: SfxId, volume: number, detuneCents: number, onEnded: () => void): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const pitchMul = Math.pow(2, detuneCents / 1200);
    let endAt = now + 0.14;

    const tone = (
      type: OscillatorType,
      f0: number,
      f1: number,
      startOffset: number,
      dur: number,
      peak: number,
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      const t0 = now + startOffset;
      const t1 = t0 + dur;
      osc.frequency.setValueAtTime(Math.max(40, f0 * pitchMul), t0);
      if (f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * pitchMul), t1);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, volume * peak), t0 + Math.min(0.012, dur * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t1 + 0.01);
      endAt = Math.max(endAt, t1 + 0.02);
    };

    const noise = (startOffset: number, dur: number, peak: number, freq: number) => {
      const src = ctx.createBufferSource();
      src.buffer = this.ensureNoiseBuffer(ctx);
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq * pitchMul;
      const gain = ctx.createGain();
      const t0 = now + startOffset;
      const t1 = t0 + dur;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.001, volume * peak), t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t1);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t1 + 0.01);
      endAt = Math.max(endAt, t1 + 0.02);
    };

    switch (sfxId) {
      case 'attack':
        tone('triangle', 340, 150, 0, 0.075, 0.22);
        noise(0, 0.05, 0.14, 1600);
        break;
      case 'crit':
        tone('sawtooth', 520, 880, 0, 0.08, 0.24);
        tone('triangle', 880, 1320, 0.04, 0.12, 0.22);
        noise(0, 0.06, 0.16, 2400);
        break;
      case 'dash':
        noise(0, 0.11, 0.2, 900);
        tone('sine', 260, 520, 0, 0.09, 0.16);
        break;
      case 'skill':
        tone('sawtooth', 240, 620, 0, 0.14, 0.22);
        tone('triangle', 480, 960, 0.04, 0.14, 0.18);
        break;
      case 'hurt':
        tone('sawtooth', 190, 85, 0, 0.14, 0.28);
        noise(0, 0.08, 0.18, 420);
        break;
      case 'kill':
        tone('square', 300, 180, 0, 0.07, 0.15);
        tone('triangle', 460, 620, 0.03, 0.08, 0.14);
        break;
      case 'elite_kill':
        tone('sawtooth', 330, 660, 0, 0.12, 0.22);
        tone('triangle', 660, 990, 0.08, 0.18, 0.24);
        noise(0, 0.12, 0.16, 1200);
        break;
      case 'coin':
        tone('sine', 988, 1318, 0, 0.065, 0.18);
        tone('sine', 1318, 1568, 0.05, 0.09, 0.15);
        break;
      case 'levelup':
        tone('triangle', 440, 440, 0, 0.1, 0.24);
        tone('triangle', 554, 554, 0.09, 0.1, 0.24);
        tone('triangle', 659, 659, 0.18, 0.12, 0.24);
        tone('triangle', 880, 880, 0.28, 0.22, 0.26);
        break;
      case 'chest':
        tone('triangle', 392, 523, 0, 0.12, 0.22);
        tone('triangle', 523, 784, 0.11, 0.16, 0.24);
        tone('sine', 1046, 1175, 0.24, 0.24, 0.2);
        break;
      case 'boss_warn':
        tone('sawtooth', 110, 82, 0, 0.28, 0.3);
        tone('sawtooth', 146, 98, 0.24, 0.34, 0.3);
        break;
      case 'ui_click':
        tone('sine', 640, 480, 0, 0.04, 0.14);
        break;
    }

    const waitMs = Math.max(40, Math.ceil((endAt - now) * 1000));
    setTimeout(onEnded, waitMs);
    return true;
  }
}

export const soundEngine = new SoundEngine(new WebAudioDriver());

let lifecycleWired = false;

/** Wires first-gesture AudioContext unlock and automatic tab-visibility suspend/resume. */
export function initSoundEngineLifecycle(): void {
  if (lifecycleWired || typeof window === 'undefined') return;
  lifecycleWired = true;

  const unlockOnce = () => {
    soundEngine.unlock();
  };
  window.addEventListener('pointerdown', unlockOnce, { once: true, capture: true });
  window.addEventListener('keydown', unlockOnce, { once: true, capture: true });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) soundEngine.suspend();
      else soundEngine.resume();
    });
  }
}

export function playSfx(sfxId: SfxId, opts?: PlaySfxOptions): boolean {
  return soundEngine.play(sfxId, opts);
}
