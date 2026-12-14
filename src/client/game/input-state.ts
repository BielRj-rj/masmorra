/** Player input: pressed keys, the attack button and the virtual joystick. */


import { getElement, requireElement } from '../ui/dom';

export const pressedKeys: Record<string, boolean> = {};

/** Attack is held by the keyboard (k) or by any of the touch pointers in ids. */
export const attackInput={on:false,k:false,ids:new Set<number>()};

export function syncAttackButton(){attackInput.on=attackInput.k||attackInput.ids.size>0;requireElement('atkb').classList.toggle('on',attackInput.on)}

export const virtualJoystick: {on: boolean; id: number | null; ox: number; oy: number; x: number; y: number} = {on:false,id:null,ox:0,oy:0,x:0,y:0};

export const releaseJoystick=(e: PointerEvent)=>{if(e.pointerId===virtualJoystick.id)virtualJoystick.on=false};

export function resetInput(){virtualJoystick.on=false;virtualJoystick.id=null;for(const k in pressedKeys)pressedKeys[k]=false;try{attackInput.k=false;attackInput.ids.clear();syncAttackButton()}catch(e){}}
