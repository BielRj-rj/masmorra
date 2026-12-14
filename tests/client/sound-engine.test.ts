import { describe, expect, it } from 'vitest';
import { SoundEngine, type SfxId, type SoundDriver } from '@client/audio/sound-engine';

interface RecordedPlay {
  kind: 'procedural' | 'url';
  sfxId?: SfxId;
  url?: string;
  volume: number;
  detuneCents: number;
  end: () => void;
}

function createFakeDriver() {
  const played: RecordedPlay[] = [];
  const preloaded: string[] = [];
  let unlocks = 0;
  let suspends = 0;
  let resumes = 0;

  const driver: SoundDriver = {
    unlock() {
      unlocks++;
    },
    suspend() {
      suspends++;
    },
    resume() {
      resumes++;
    },
    preloadUrl(url) {
      preloaded.push(url);
    },
    playProcedural(sfxId, volume, detuneCents, onEnded) {
      played.push({ kind: 'procedural', sfxId, volume, detuneCents, end: onEnded });
      return true;
    },
    playUrl(url, volume, detuneCents, onEnded) {
      played.push({ kind: 'url', url, volume, detuneCents, end: onEnded });
      return true;
    },
  };

  return {
    driver,
    played,
    preloaded,
    get unlocks() {
      return unlocks;
    },
    get suspends() {
      return suspends;
    },
    get resumes() {
      return resumes;
    },
  };
}

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

describe('SoundEngine (Seam 4)', () => {
  it('stays silent until unlocked, then plays with pitch variation', () => {
    const fake = createFakeDriver();
    let now = 1000;
    const engine = new SoundEngine(fake.driver, { now: () => now, random: () => 0.9, storage: null });

    expect(engine.play('attack')).toBe(false);
    expect(fake.played).toHaveLength(0);

    engine.unlock();
    expect(fake.unlocks).toBe(1);
    expect(engine.play('attack')).toBe(true);
    expect(fake.played).toHaveLength(1);
    expect(fake.played[0].sfxId).toBe('attack');
    expect(Math.abs(fake.played[0].detuneCents)).toBeGreaterThan(0);
    expect(Math.abs(fake.played[0].detuneCents)).toBeLessThanOrEqual(150);
  });

  it('throttles repeated identical sfxId within 40ms cooldown (anti machine-gun)', () => {
    const fake = createFakeDriver();
    let now = 2000;
    const engine = new SoundEngine(fake.driver, { now: () => now, cooldownMs: 40, storage: null });
    engine.unlock();

    expect(engine.play('attack')).toBe(true);
    now += 15;
    expect(engine.play('attack')).toBe(false);
    // Different sfxId is not blocked by attack's cooldown
    expect(engine.play('crit')).toBe(true);

    now += 30; // total 45ms since first attack
    expect(engine.play('attack')).toBe(true);
    expect(fake.played).toHaveLength(3);
  });

  it('enforces max simultaneous voices (16) and frees slots as voices finish', () => {
    const fake = createFakeDriver();
    let now = 5000;
    const engine = new SoundEngine(fake.driver, { maxVoices: 16, cooldownMs: 0, now: () => now, storage: null });
    engine.unlock();

    for (let i = 0; i < 20; i++) {
      now += 1;
      engine.play('coin');
    }

    expect(fake.played).toHaveLength(16);
    expect(engine.activeVoiceCount).toBe(16);

    // Finish 2 voices -> 2 more plays are allowed
    fake.played[0].end();
    fake.played[1].end();
    expect(engine.activeVoiceCount).toBe(14);
    expect(engine.play('dash')).toBe(true);
    expect(engine.play('skill')).toBe(true);
    expect(engine.play('hurt')).toBe(false);
  });

  it('respects mute, volume clamping, persistence and suspend/resume lifecycle', () => {
    const storage = createMemoryStorage();
    const fake = createFakeDriver();
    let now = 1000;
    const engine = new SoundEngine(fake.driver, { now: () => now, storage });
    engine.unlock();

    engine.setVolume(0.4);
    expect(engine.play('coin')).toBe(true);
    expect(fake.played[0].volume).toBeCloseTo(0.4, 5);

    engine.setMuted(true);
    now += 100;
    expect(engine.play('coin')).toBe(false);

    // Persisted preferences survive a fresh engine instance
    const reloaded = new SoundEngine(createFakeDriver().driver, { storage });
    expect(reloaded.getVolume()).toBeCloseTo(0.4, 5);
    expect(reloaded.isMuted()).toBe(true);

    engine.setMuted(false);
    engine.suspend();
    expect(fake.suspends).toBe(1);
    now += 100;
    expect(engine.play('coin')).toBe(false);

    engine.resume();
    expect(fake.resumes).toBe(1);
    now += 100;
    expect(engine.play('coin')).toBe(true);
  });

  it('routes registered custom audio URLs and falls back to procedural if URL is not ready', () => {
    const fake = createFakeDriver();
    let now = 1000;
    const engine = new SoundEngine(fake.driver, { now: () => now, storage: null });
    engine.unlock();
    engine.registerAudioUrl('boss_warn', '/audio/boss_warn.ogg');

    expect(fake.preloaded).toEqual(['/audio/boss_warn.ogg']);
    expect(engine.play('boss_warn')).toBe(true);
    expect(fake.played[0].kind).toBe('url');
    expect(fake.played[0].url).toBe('/audio/boss_warn.ogg');

    // Driver returning false on playUrl must seamlessly fall back to procedural SFX
    const fallbackDriver: SoundDriver = {
      ...fake.driver,
      playUrl: () => false,
    };
    const fallbackEngine = new SoundEngine(fallbackDriver, { now: () => (now += 100), storage: null });
    fallbackEngine.unlock();
    fallbackEngine.registerAudioUrl('chest', '/audio/unloaded.ogg');
    expect(fallbackEngine.play('chest')).toBe(true);
    expect(fake.played.at(-1)).toMatchObject({ kind: 'procedural', sfxId: 'chest' });
  });

  it('does not resume audio driver on tab focus when muted', () => {
    const fake = createFakeDriver();
    const engine = new SoundEngine(fake.driver, { now: () => 1000, storage: null });
    engine.unlock();
    engine.setMuted(true);
    engine.suspend();
    engine.resume();

    expect(fake.suspends).toBe(1);
    expect(fake.resumes).toBe(0);
  });
});
