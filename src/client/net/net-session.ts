/** Online session state: connection, auth token, socket, players, chat, party and clan. */

import type { AccountRole, HeroClassId } from '@shared/types';

/** Another online player, as broadcast by the server and smoothed locally. */
export interface RemotePlayer {
  u: string;
  n: string;
  c?: HeroClassId;
  /** Where the player is: 'run', 'town' or the menu. */
  wh?: string;
  /** World number while in a run. */
  w?: number;
  l?: number;
  tag?: string;
  x: number;
  y: number;
  /** Smoothed draw position, eased toward x/y every frame. */
  lx?: number;
  ly?: number;
  /** Facing (sheet row) and walking flag sent by the server. */
  d?: number;
  m?: boolean;
  wt: number;
  [serverField: string]: unknown;
}

export interface ChatMessage {
  ch: string;
  msg: string;
  from?: string;
  user?: string;
  to?: string;
  toName?: string;
  ts?: number;
}

export interface ClanInfo {
  name: string;
  tag: string;
  owner: string;
  members: string[];
}

export interface ClanListing {
  name: string;
  tag: string;
  owner: string;
  n: number;
}

/** Last chat line per user, drawn as a speech bubble over their head. */
export interface ChatBubble {
  m: string;
  t: number;
}

export interface NetSession {
  on: boolean;
  token: string | null;
  user: string | null;
  /** Shown in the UI only; the server checks permissions on every command. */
  role: AccountRole;
  /** Why a moderator closed this connection; stops automatic reconnects. */
  kickedReason?: string;
  ws: WebSocket | null;
  P: Record<string, RemotePlayer>;
  chat: ChatMessage[];
  party: string[];
  clan: ClanInfo | null;
  clans?: ClanListing[];
  ch: string;
  /** Debounce timer for pushing the save to the server. */
  st: ReturnType<typeof setTimeout> | number;
  /** Auto-hide timer for the party invite toast. */
  pt?: ReturnType<typeof setTimeout>;
  bub: Record<string, ChatBubble>;
  /** Server build version seen on the first ping; a change triggers a reload. */
  ver?: string;
  /** Set once a reload for a new version has been scheduled. */
  rl?: number;
  /** A WebSocket ticket request is in flight; blocks duplicate connects. */
  connecting: boolean;
}

export const netSession: NetSession = {on:false,token:null,user:null,role:'player',ws:null,P:{},chat:[],party:[],clan:null,ch:'all',st:0,bub:{},connecting:false};
