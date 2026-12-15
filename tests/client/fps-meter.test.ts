import { describe, expect, it } from 'vitest';
import { createFpsTracker, STUTTER_THRESHOLD_MS } from '../../src/client/ui/fps-meter';

describe('createFpsTracker', () => {
  it('computes 60 FPS and zero stutters on steady 16.67ms frames', () => {
    const tracker = createFpsTracker(10);
    let ts = 1000;
    tracker.push(ts);
    for (let i = 0; i < 10; i++) {
      ts += 16.6667;
      tracker.push(ts);
    }
    const snap = tracker.snapshot();
    expect(snap.fps).toBe(60);
    expect(snap.minFps).toBe(60);
    expect(snap.stutters).toBe(0);
    expect(snap.sampleCount).toBe(10);
  });

  it('detects stutters >= STUTTER_THRESHOLD_MS and tracks worst frame', () => {
    const tracker = createFpsTracker(10);
    tracker.push(0);
    tracker.push(16);
    tracker.push(32);
    tracker.push(32 + STUTTER_THRESHOLD_MS + 40); // 90ms spike
    tracker.push(32 + STUTTER_THRESHOLD_MS + 56);

    const snap = tracker.snapshot();
    expect(snap.stutters).toBe(1);
    expect(snap.lastStutterMs).toBe(90);
    expect(snap.maxMs).toBe(90);
    expect(snap.minFps).toBe(Math.round(1000 / 90));
  });

  it('ignores huge gaps from backgrounded tabs (>2000ms)', () => {
    const tracker = createFpsTracker(10);
    tracker.push(0);
    tracker.push(16);
    tracker.push(15000); // tab slept for ~15s
    tracker.push(15016);

    const snap = tracker.snapshot();
    expect(snap.stutters).toBe(0);
    expect(snap.fps).toBe(63);
    expect(snap.sampleCount).toBe(2);
  });

  it('clears samples and stutter counters on reset', () => {
    const tracker = createFpsTracker(5);
    tracker.push(0);
    tracker.push(120);
    expect(tracker.snapshot().stutters).toBe(1);

    tracker.reset();
    const snap = tracker.snapshot();
    expect(snap.sampleCount).toBe(0);
    expect(snap.stutters).toBe(0);
    expect(snap.maxMs).toBe(0);
  });
});
