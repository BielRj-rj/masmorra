import type {
  AuthSuccessResponse,
  ClanListResponse,
  ClanMutationResponse,
  MeResponse,
  PingResponse,
  WsTicketResponse,
} from '@shared/protocol';

export class ApiClient {
  constructor(private getToken: () => string | null) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(path, { ...init, headers });
    const data = (await res.json()) as T & { erro?: string };
    if (!res.ok) {
      throw new Error(data.erro || `HTTP ${res.status}`);
    }
    return data;
  }

  ping(): Promise<PingResponse> {
    return this.request('/api/ping');
  }

  register(user: string, pass: string): Promise<AuthSuccessResponse> {
    return this.request('/api/register', {
      method: 'POST',
      body: JSON.stringify({ user, pass }),
    });
  }

  login(user: string, pass: string): Promise<AuthSuccessResponse> {
    return this.request('/api/login', {
      method: 'POST',
      body: JSON.stringify({ user, pass }),
    });
  }

  me(): Promise<MeResponse> {
    return this.request('/api/me');
  }

  requestWsTicket(): Promise<WsTicketResponse> {
    return this.request('/api/ws-ticket', { method: 'POST' });
  }

  save(save: Record<string, unknown>, lv: number): Promise<{ ok: true }> {
    return this.request('/api/save', {
      method: 'PUT',
      body: JSON.stringify({ save, lv }),
    });
  }

  logout(): Promise<{ ok: true }> {
    return this.request('/api/logout', { method: 'POST' });
  }

  listClans(): Promise<ClanListResponse> {
    return this.request('/api/clan/list');
  }

  createClan(name: string, tag: string): Promise<ClanMutationResponse> {
    return this.request('/api/clan/create', {
      method: 'POST',
      body: JSON.stringify({ name, tag }),
    });
  }

  joinClan(name: string): Promise<ClanMutationResponse> {
    return this.request('/api/clan/join', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  leaveClan(): Promise<ClanMutationResponse> {
    return this.request('/api/clan/leave', { method: 'POST' });
  }
}
