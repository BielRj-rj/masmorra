/** Character select / create overlay. */


import { getElement, requireElement } from './dom';

export function closeCharacterSelect(){requireElement('cc').classList.remove('on')}

export const characterSelect = {
  /** Class highlighted in the create screen. */
  selectedClass: 'mago',
  /** 'create' a new character or 'pick' an existing one. */
  mode: 'create',
  /** Class of the existing character highlighted in pick mode. */
  pickedClass: null as string | null,
};
