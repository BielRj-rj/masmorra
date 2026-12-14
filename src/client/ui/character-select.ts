/** Character select / create overlay. */


import { getElement, requireElement } from './dom';
import type { HeroClassId } from '@shared/types';

export function closeCharacterSelect(){requireElement('cc').classList.remove('on')}

export const characterSelect = {
  /** Class highlighted in the create screen. */
  selectedClass: 'mago' as HeroClassId,
  /** 'create' a new character or 'pick' an existing one. */
  mode: 'create',
  /** Class of the existing character highlighted in pick mode. */
  pickedClass: null as HeroClassId | null,
};
