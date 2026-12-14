/** Draw calls deferred until after the scene, so they render above every actor. */


/** A draw call keyed by its ground y; scenes sort these so nearer things cover farther ones. */
export type DepthSortedDraw = [y: number, draw: () => void];

export const topLayerQueue: (() => void)[]=[];

export function flushTopLayer(){while(topLayerQueue.length)topLayerQueue.shift()!()}
