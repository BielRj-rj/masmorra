/** The hero's mount in town and its speed bonus. */


import { session } from './session';

export const isMounted=()=>!!(session.save.mount&&session.save.mountOn);

export const mountSpeedMultiplier=()=>isMounted()?1.7:1;
