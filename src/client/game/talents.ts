/** Talent points and applying the talent trees to the run hero. */

import type { HeroCombatStats } from '../data/stat-modifiers';

import { TALENT_TREES } from '../data/progression';
import { getCharacterLevel, getClassSave } from './character-save';

export function unspentTalentPoints(c?: string): number{const o=getClassSave(c);o.tal=o.tal||{};let used=0;for(const k in o.tal)used+=o.tal[k];return getCharacterLevel(c)-1+1-used+(o.btal||0)}

export function talentPointsInBranch(c: string, bi: number, upto: number): number{const t=getClassSave(c).tal||{};return TALENT_TREES[bi][1].slice(0,upto).reduce((a,n)=>a+(t[n[0]]||0),0)}

export function applyTalents(q: HeroCombatStats, c?: string){const t=getClassSave(c).tal||{};for(const[,ns]of TALENT_TREES)for(const n of ns)for(let i=0;i<(t[n[0]]||0);i++)n[4](q)}
