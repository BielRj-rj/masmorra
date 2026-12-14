import type { AccountRole, AdminDebugAction, ChatChannel, ClanRecord, ClanSummary, OnlinePlayerSnapshot, PlayerLocation } from './types';

/* ---------- REST API contracts ---------- */

export interface ApiErrorResponse {
  erro: string;
}

export interface PingResponse {
  ok: true;
  game: 'masmorra';
  ver: string;
}

export interface AuthSuccessResponse {
  token: string;
  user: string;
  role: AccountRole;
  save: Record<string, unknown> | null;
}

export interface MeResponse {
  user: string;
  role: AccountRole;
  save: Record<string, unknown> | null;
}

export interface WsTicketResponse {
  ticket: string;
  expiresInMs: number;
}

export interface ClanListResponse {
  clans: ClanSummary[];
  mine: ClanRecord | null;
}

export interface ClanMutationResponse {
  mine: ClanRecord | null;
}

/* ---------- WebSocket protocol ---------- */

export type ClientWsMessage =
  | {
      t: 'pos';
      x?: number;
      y?: number;
      dir?: number;
      cls?: string;
      name?: string;
      lv?: number;
      where?: PlayerLocation;
      mv?: boolean | number;
      w?: number;
      fem?: boolean | number;
    }
  | {
      t: 'chat';
      ch?: Exclude<ChatChannel, 'sys' | 'whisper'>;
      msg: string;
    }
  | {
      t: 'whisper';
      to: string;
      msg: string;
    }
  | {
      t: 'pinv';
      to: string;
    }
  | {
      t: 'pacc';
      from: string;
    }
  | {
      t: 'pleave';
    };

export type ServerWsMessage =
  | {
      t: 'players';
      list: OnlinePlayerSnapshot[];
    }
  | {
      t: 'chat';
      ch: ChatChannel;
      from?: string;
      user?: string;
      to?: string;
      toName?: string;
      msg: string;
      ts?: number;
    }
  | {
      t: 'party';
      members: string[];
      leader: string | null;
    }
  | {
      t: 'pinv';
      from: string;
      name: string;
    }
  | {
      t: 'reload';
      ver: string;
    }
  | {
      /** Sent right before the server closes a moderated player's connection. */
      t: 'kicked';
      reason: string;
    }
  | ({ t: 'admin' } & AdminDebugAction);
