/** Random number helpers: the global source and deterministic seeded generators. */

/** Seeded generator (mulberry32) behind procedural levels; same seed, same sequence. */
export function mulberry32(a: number): () => number{return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/** Unseeded uniform random in [0, 1). */
export const randomUnit=Math.random;
