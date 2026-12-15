/** Minimal shape of an event target, so the rule can be tested without a DOM. */
export interface FocusableLike {
  tagName?: string;
  isContentEditable?: boolean;
  type?: string;
}

const NON_TEXT_INPUTS = new Set(['button', 'checkbox', 'radio', 'range', 'submit', 'reset', 'color', 'file', 'image']);

/**
 * True while the player is typing in a text field (login, chat, character name…).
 * Global game hotkeys (WASD/arrows, Space dash, E) must not steal those keystrokes.
 */
export function isTypingTarget(target: FocusableLike | null | undefined): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = (target.tagName || '').toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return !NON_TEXT_INPUTS.has((target.type || 'text').toLowerCase());
  return false;
}
