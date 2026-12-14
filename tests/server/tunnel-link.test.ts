import { describe, expect, it } from 'vitest';
import { pickTunnelUrl } from '../../src/server/updater';

describe('pickTunnelUrl', () => {
  const log = 'INF ... https://old-one.trycloudflare.com\nINF ... https://new-one.trycloudflare.com\n';

  it('returns the latest trycloudflare URL from a log written by this run', () => {
    expect(pickTunnelUrl(log, 2_000, 1_000)).toBe('https://new-one.trycloudflare.com');
  });

  it('ignores a stale log left over from a previous run (e.g. when ngrok is used now)', () => {
    expect(pickTunnelUrl(log, 500, 1_000)).toBeNull();
  });

  it('returns null when the log has no tunnel URL yet', () => {
    expect(pickTunnelUrl('starting...', 2_000, 1_000)).toBeNull();
  });
});
