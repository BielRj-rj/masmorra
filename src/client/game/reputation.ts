/** NPC reputation (hearts) and the shop discount it grants. */


import { questProgressKey } from './npc-quests';
import { session } from './session';

export function reputationHearts(id: string): number{session.save.qi=session.save.qi||{};const B=(session.save.repB||{})[id]||0;if(id==='capitao')return Math.min(5,(session.save.repCap||0)+B);return Math.min(5,(session.save.qi[questProgressKey(id)]||0)+B)}

export const formatHearts=(n: number): string=>'♥'.repeat(n)+'♡'.repeat(5-n);

export const reputationDiscountFactor=(id: string): number=>1-.06*reputationHearts(id);
