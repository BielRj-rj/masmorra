/** The main game canvas element and its 2D context. */


import { getElement } from '../ui/dom';

export const gameCanvas=getElement('cv') as HTMLCanvasElement,gameContext=gameCanvas.getContext('2d')!;
