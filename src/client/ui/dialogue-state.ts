/** NPC dialogue box: who is talking, typewriter text, tabs and story pages. */
import type { DialogueSpeaker } from '../game/legacy-types';

/** A paged story conversation, optionally ending in choices. */
export interface StoryDialogue {
  id: string | null;
  pages: string[];
  /** Index of the page on screen. */
  i: number;
  done: (() => void) | null;
  choices?: [label: string, onChoose: () => void][];
}

/** Floating particle behind the speaker on the dialogue stage. */
interface StageParticle {
  x: number;
  y: number;
  v: number;
  s: number;
  a: number;
  l: number;
}

export const dialogueState = {
  /** Town NPC id ('rei', 'ferreiro'...) or null for other speakers. */
  npcId: null as string | null,
  /** Speaker record (name, role, sprite). */
  npc: null as DialogueSpeaker | null,
  /** Active tab: 'q' (quests) or one of the NPC's services. */
  tab: 'q',
  typewriterTimer: null as ReturnType<typeof setInterval> | null,
  /** Full text of the line being typed, shown at once when skipped. */
  currentLine: '',
  /** Entrance animation start (seconds) and particles of the dialogue stage. */
  stage: { t0: 0, P: [] as StageParticle[] },
  story: null as StoryDialogue | null,
};
