describe('apiHealth', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  it('returns ok when backend responds 200 and caches result for 30s', async () => {
    const mockFetch = jest.fn().mockResolvedValue({ ok: true });
    global.fetch = mockFetch as any;

    const { checkBackendHealth, getApiStatus } = require('../../services/apiHealth');

    const first = await checkBackendHealth();
    expect(first.status).toBe('ok');
    expect(first.latencyMs).toBeGreaterThanOrEqual(0);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const cached = await checkBackendHealth();
    expect(cached.status).toBe('ok');
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(getApiStatus().status).toBe('ok');
  });

  it('returns unreachable on non-ok response and on network error', async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 503 }) as any;
    const mod1 = require('../../services/apiHealth');
    const res1 = await mod1.checkBackendHealth();
    expect(res1.status).toBe('unreachable');

    jest.resetModules();
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNREFUSED')) as any;
    const mod2 = require('../../services/apiHealth');
    const res2 = await mod2.checkBackendHealth();
    expect(res2.status).toBe('unreachable');
    expect(res2.latencyMs).toBe(-1);
  });
});
