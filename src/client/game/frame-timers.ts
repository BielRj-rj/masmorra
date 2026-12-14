/** Timers driven by the main animation-frame loop. */
export const frameTimers = {
  /** Timestamp of the previous animation frame, in ms. */
  lastFrameTimestamp: 0,
  /** Seconds until the in-progress run is saved again. */
  autosaveCountdown: 2,
  /** Seconds until the DOM HUD is refreshed (it updates at ~16 Hz, not every frame). */
  hudRefreshCountdown: 0,
};
