/** Sends messages over the realtime WebSocket when it is open. */


import { netSession } from './net-session';

/** A client-to-server socket message; `t` names its type. */
export interface ClientSocketMessage {
  t: string;
  [field: string]: unknown;
}

export const sendSocketMessage=(o: ClientSocketMessage)=>{if(netSession.ws&&netSession.ws.readyState===1)netSession.ws.send(JSON.stringify(o))};
