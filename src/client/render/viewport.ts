/** Keeps the game canvas sized to the window. */


import { gameCanvas } from './game-canvas';
import { view } from './view';

export function resizeViewport(){view.width=innerWidth;view.height=innerHeight;view.pixelRatio=Math.min(2,devicePixelRatio||1);gameCanvas.width=view.width*view.pixelRatio|0;gameCanvas.height=view.height*view.pixelRatio|0;gameCanvas.style.width=view.width+'px';gameCanvas.style.height=view.height+'px';view.zoom=Math.max(.8,Math.min(1.4,Math.min(view.width,view.height)/420));view.vignette=null}
