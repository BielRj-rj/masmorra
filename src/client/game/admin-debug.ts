/**
 * Debug tools an admin turns on with `/god`, `/tp` and `/give`. The server checks
 * the admin permission before sending the action; this only applies it locally.
 */

import type { AdminDebugAction } from '@shared/types';
import { EQUIP_SLOTS, RARITY_MULTIPLIERS } from '../data/items';
import { townHero } from '../world/town-state';
import { addToInventory, getClassSave } from './character-save';
import { currentRun } from './current-run';
import { createItem } from './item-factory';
import { persistSave } from './save-storage';
import { enterLimbo } from '../limbo/limbo-session';
import { session } from './session';

export const adminDebug = { invulnerable: false };

/** Applies the action and returns a short confirmation for the chat. */
export function applyAdminDebugAction(debug: AdminDebugAction): string {
  switch (debug.action) {
    case 'god':
      adminDebug.invulnerable = !adminDebug.invulnerable;
      return `Invencível: ${adminDebug.invulnerable ? 'ligado' : 'desligado'}.`;
    case 'tp':
      if (session.screen === 'play' && currentRun.player) {
        currentRun.player.x = debug.x;
        currentRun.player.y = debug.y;
      } else {
        townHero.x = townHero.tx = debug.x;
        townHero.y = townHero.ty = debug.y;
      }
      return `Teleportado para ${debug.x}, ${debug.y}.`;
    case 'give':
      return giveToCurrentHero(debug.kind, debug.amount);
    case 'limbo':
      enterLimbo();
      return 'Entrando no Mundo 0 · Limbo dos Portais.';
  }
}

function giveToCurrentHero(kind: 'coins' | 'xp' | 'item', amount: number): string {
  if (!session.heroClass) return 'Escolha um personagem antes.';
  const save = getClassSave();
  if (kind === 'coins') save.coins += amount;
  if (kind === 'xp') save.xp = (save.xp || 0) + amount;
  if (kind === 'item') {
    for (let i = 0; i < amount; i++) {
      const rarity = Math.floor(Math.random() * RARITY_MULTIPLIERS.length);
      addToInventory(createItem(EQUIP_SLOTS[i % EQUIP_SLOTS.length], rarity));
    }
  }
  persistSave();
  return `Recebido: ${amount} ${kind === 'coins' ? 'moedas' : kind === 'xp' ? 'de XP' : 'itens'}.`;
}
