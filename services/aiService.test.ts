import { describe, it, expect, vi, beforeEach } from 'vitest';
import aiService from './aiService';

const api = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('../../../services/api', () => ({ default: api }));

describe('aiService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('drops empty filters, which the gateway would refuse', async () => {
    api.get.mockResolvedValue({ data: { data: { from: 'a', to: 'b', rows: [] } } });
    const usage = await aiService.getUsage({ from: '2026-12-01', to: '2026-12-21', bu_code: '', endpoint: undefined });
    expect(api.get).toHaveBeenCalledWith('/api-system/ai/usage', {
      params: { from: '2026-12-01', to: '2026-12-21' },
    });
    expect(usage.rows).toEqual([]);
  });

  it('escapes the request id in the path', async () => {
    api.get.mockResolvedValue({ data: { data: {} } });
    await aiService.getRequest('a/b');
    expect(api.get).toHaveBeenCalledWith('/api-system/ai/requests/a%2Fb');
  });
});
