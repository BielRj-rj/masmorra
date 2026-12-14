/**
 * Fixed-timestep accumulator (Glenn Fiedler pattern) for deterministic simulation
 * across 60Hz, 120Hz, and 144Hz monitors without spiral-of-death on tab switches.
 */
export interface FixedStepController {
  step(frameDtSec: number): { ticks: number; alpha: number };
  reset(): void;
}

export function createFixedStepController(
  fixedDt: number = 1 / 60,
  maxFrameDt: number = 0.05,
  onTick: (dt: number) => void,
): FixedStepController {
  let accumulator = 0;

  return {
    step(frameDtSec: number) {
      const clamped = Math.max(0, Math.min(maxFrameDt, frameDtSec));
      accumulator += clamped;
      let ticks = 0;
      while (accumulator >= fixedDt) {
        onTick(fixedDt);
        accumulator -= fixedDt;
        ticks++;
      }
      return { ticks, alpha: accumulator / fixedDt };
    },
    reset() {
      accumulator = 0;
    },
  };
}
