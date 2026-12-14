/** Named counters that quests read their progress from. */


import { session } from './session';

export function getQuestCounters(): Record<string, number>{return session.save.qc||(session.save.qc={})}

export function incrementQuestCounter(k: string, n?: number){const q=getQuestCounters();q[k]=(q[k]||0)+(n==null?1:n)}

export const getQuestCounter=(k: string): number=>getQuestCounters()[k]||0;
