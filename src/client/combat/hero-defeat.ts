/**
 * Announces that the hero's HP reached zero. Combat code raises the event and the
 * game flow (game-over screen) listens, so combat never depends on menus.
 */

const heroDefeatedListeners: (() => void)[] = [];

export function onHeroDefeated(listener: () => void) {
  heroDefeatedListeners.push(listener);
}

export function notifyHeroDefeated() {
  for (const listener of heroDefeatedListeners) listener();
}
