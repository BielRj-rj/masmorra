/** Full-screen overlays (.ov): only one is shown at a time. */


import { resetInput } from '../game/input-state';
import { menuState } from './menu-state';

/** Shows overlay #id and hides the others; null hides them all. */
export function showOverlay(id: string | null){if(typeof resetInput==='function')resetInput();if(id!=='pause')menuState.isPauseMenuOpen=false;for(const o of document.querySelectorAll('.ov'))o.classList.toggle('show',o.id===id)}
