/** Draw calls deferred until after the scene, so they render above every actor. */


export const topLayerQueue: (() => void)[]=[];

export function flushTopLayer(){while(topLayerQueue.length)topLayerQueue.shift()!()}
