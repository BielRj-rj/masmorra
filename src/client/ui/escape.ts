/** HTML escaping for text that goes into innerHTML. */


const HTML_ENTITIES: Record<string, string> = {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};

/** Escapes text for element content (quotes in attributes need escapeUserText). */
export function escapeHtml(t: unknown){return String(t).replace(/[&<>"]/g,m=>HTML_ENTITIES[m])}

/** Escapes text from other players, including single quotes; null and undefined become ''. */
export const escapeUserText=(t: unknown)=>String(t==null?'':t).replace(/[&<>"']/g,c=>HTML_ENTITIES[c]);
