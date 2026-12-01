import { MarketAPI, NewsAPI, PredictionAPI, StockAPI } from '../../services/api';
import { checkBackendHealth } from '../../services/apiHealth';

jest.mock('../../services/apiHealth', () => ({
  API_BASE_URL: 'http://localhost:8000/api',
  checkBackendHealth: jest.fn(),
}));

describe('StockAPI, MarketAPI, PredictionAPI, NewsAPI', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (checkBackendHealth as jest.Mock).mockResolvedValue({
      status: 'unreachable',
      latencyMs: -1,
      checkedAt: '2026-01-01T00:00:00Z',
    });
  });

  it('fetches stock by ticker via v7 and falls back to v8 when v7 fails', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        quoteResponse: {
          result: [
            {
              symbol: 'TCS.NS',
              longName: 'Tata Consultancy Services',
              fullExchangeName: 'NSE',
              regularMarketPrice: 3950.123,
              regularMarketPreviousClose: 3900,
              regularMarketOpen: 3910,
              regularMarketDayHigh: 3965,
              regularMarketDayLow: 3895,
              regularMarketChange: 50.123,
              regularMarketChangePercent: 1.285,
              regularMarketVolume: 2_500_000,
              marketCap: 14_300_000_000_000,
              trailingPE: 30.2,
              priceToBook: 14.5,
              epsTrailingTwelveMonths: 130.8,
              dividendYield: 1.4,
              fiftyTwoWeekLow: 3300,
              fiftyTwoWeekHigh: 4250,
            },
          ],
        },
      }),
    }) as any;

    const stock = await StockAPI.getByTicker('TCS.NS');
    expect(stock?.ticker).toBe('TCS.NS');
    expect(stock?.price).toBe(3950.12);
    expect(stock?.marketCap).toBe('14.30T');
    expect(stock?.pe).toBe(30.2);

    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 401 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          chart: {
            result: [
              {
                meta: {
                  symbol: 'TCS.NS',
                  shortName: 'TCS',
                  exchangeName: 'NSI',
                  regularMarketPrice: 3920,
                  chartPreviousClose: 3900,
                  regularMarketVolume: 1_200_000,
                },
              },
            ],
          },
        }),
      }) as any;

    const fallbackStock = await StockAPI.getByTicker('TCS.NS');
    expect(fallbackStock?.price).toBe(3920);
    expect(fallbackStock?.change).toBe(20);
    expect(fallbackStock?.marketCap).toBe('-');
  });

  it('returns undefined when both Yahoo v7 and v8 fail or return empty', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Network down')) as any;
    const result = await StockAPI.getByTicker('INFY.NS');
    expect(result).toBeUndefined();
  });

  it('filters StockAPI.search strictly to Indian NSE/BSE equities and handles empty/error inputs', async () => {
    expect(await StockAPI.search('  ')).toEqual([]);

    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        quotes: [
          { symbol: 'RELIANCE.NS', shortname: 'Reliance Industries', quoteType: 'EQUITY', exchDisp: 'NSE', sector: 'Energy' },
          { symbol: 'RELIANCE.BO', longname: 'Reliance BSE', quoteType: 'EQUITY' },
          { symbol: 'AAPL', shortname: 'Apple Inc', quoteType: 'EQUITY' },
          { symbol: 'NIFTYBEES.NS', shortname: 'Nifty ETF', quoteType: 'ETF' },
        ],
      }),
    }) as any;

    const results = await StockAPI.search('Reliance');
    expect(results).toHaveLength(2);
    expect(results.map(r => r.ticker)).toEqual(['RELIANCE.NS', 'RELIANCE.BO']);

    global.fetch = jest.fn().mockRejectedValueOnce(new Error('timeout')) as any;
    expect(await StockAPI.search('Reliance')).toEqual([]);
  });

  it('parses candle data, skips null closes, and handles index symbols and timeframes', async () => {
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        chart: {
          result: [
            {
              timestamp: [1735689600, 1735776000, 1735862400],
              indicators: {
                quote: [
                  {
                    open: [100, 102, 104],
                    high: [105, 106, 107],
                    low: [99, 101, 103],
                    close: [103, null, 106],
                    volume: [1000, 0, 2000],
                  },
                ],
              },
            },
          ],
        },
      }),
    }) as any;

    const candles = await StockAPI.getCandleData('^NSEI', 5);
    expect(candles).toHaveLength(2);
    expect(candles[0].close).toBe(103);
    expect(candles[1].close).toBe(106);
    expect((global.fetch as jest.Mock).mock.calls[0][0]).toContain('range=1mo&interval=1d');

    global.fetch = jest.fn().mockResolvedValueOnce({ ok: false }) as any;
    expect(await StockAPI.getCandleData('TCS.NS', 90)).toEqual([]);

    global.fetch = jest.fn().mockRejectedValueOnce(new Error('chart timeout')) as any;
    expect(await StockAPI.getCandleData('TCS.NS', 365)).toEqual([]);
  });

  it('fetches live MarketAPI indices with mock fallback on partial failure and supports screener + Nifty snapshot fallback', async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          chart: { result: [{ meta: { symbol: '^NSEI', regularMarketPrice: 24500, chartPreviousClose: 24400 } }] },
        }),
      })
      .mockRejectedValueOnce(new Error('SENSEX failed'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          chart: { result: [{ meta: { symbol: '^NSEBANK', regularMarketPrice: 52000, chartPreviousClose: 51800 } }] },
        }),
      }) as any;

    const indices = await MarketAPI.getIndices();
    expect(indices).toHaveLength(3);
    expect(indices[0].value).toBe(24500);
    expect(indices[1].ticker).toBe('^BSESN');
    expect(indices[1].value).toBeGreaterThan(0);

    // Screener success for gainers, losers, active
    const screenerPayload = {
      finance: {
        result: [
          {
            quotes: [
              { symbol: 'NVDA', regularMarketPrice: 120, regularMarketChange: 2, regularMarketChangePercent: 1.5 },
              { symbol: 'INFY.NS', longName: 'Infosys', regularMarketPrice: 1850, regularMarketChange: 35, regularMarketChangePercent: 1.93, regularMarketVolume: 5_000_000 },
            ],
          },
        ],
      },
    };
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => screenerPayload }) as any;

    expect((await MarketAPI.getTopGainers())[0].ticker).toBe('INFY.NS');
    expect((await MarketAPI.getTopLosers())[0].ticker).toBe('INFY.NS');
    expect((await MarketAPI.getMostActive())[0].ticker).toBe('INFY.NS');

    // Screener fails -> falls back to bulk Nifty snapshot
    global.fetch = jest.fn().mockImplementation((url: string) => {
      if (url.includes('screener')) {
        return Promise.resolve({ ok: false, status: 401 });
      }
      if (url.includes('/v7/finance/quote')) {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            quoteResponse: {
              result: [
                { symbol: 'RELIANCE.NS', shortName: 'Reliance', regularMarketPrice: 2950, regularMarketChange: 20, regularMarketChangePercent: 2.1, regularMarketVolume: 5000000, marketCap: 2e12 },
                { symbol: 'ITC.NS', shortName: 'ITC', regularMarketPrice: 430, regularMarketChange: -5, regularMarketChangePercent: -1.4, regularMarketVolume: 9000000, marketCap: 5e11 },
              ],
            },
          }),
        });
      }
      return Promise.resolve({ ok: false });
    }) as any;

    const fallbackGainers = await MarketAPI.getTopGainers();
    const fallbackLosers = await MarketAPI.getTopLosers();
    const fallbackActive = await MarketAPI.getMostActive();
    expect(fallbackGainers.some(s => s.ticker === 'RELIANCE.NS')).toBe(true);
    expect(fallbackLosers.some(s => s.ticker === 'ITC.NS')).toBe(true);
    expect(fallbackActive.length).toBeGreaterThan(0);
  }, 15000);

  it('handles PredictionAPI and NewsAPI across reachable and unreachable backend states', async () => {
    expect(await PredictionAPI.getByTicker('TCS.NS')).toBeUndefined();
    expect(await PredictionAPI.getBatch(['TCS.NS'])).toEqual([]);

    (checkBackendHealth as jest.Mock).mockResolvedValue({ status: 'ok', latencyMs: 12, checkedAt: 'now' });
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ ticker: 'TCS.NS', timestamp: 'now', predictions: [] }),
    }) as any;

    const pred = await PredictionAPI.getByTicker('TCS.NS');
    expect(pred?.ticker).toBe('TCS.NS');

    // Backend prediction throws -> returns undefined
    global.fetch = jest.fn().mockRejectedValueOnce(new Error('backend crash')) as any;
    expect(await PredictionAPI.getByTicker('TCS.NS')).toBeUndefined();

    // NewsAPI.getLatest Indian relevance filter + error path
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        news: [
          { uuid: '1', title: 'Nifty 50 surges on RBI commentary', publisher: 'ET', providerPublishTime: 1735689600, link: 'https://example.com/1' },
          { uuid: '2', title: 'US Tech earnings beat estimates', publisher: 'Yahoo', providerPublishTime: 1735689600, link: 'https://example.com/2' },
        ],
      }),
    }) as any;

    const latest = await NewsAPI.getLatest(10);
    expect(latest).toHaveLength(1);
    expect(latest[0].id).toBe('1');

    global.fetch = jest.fn().mockRejectedValueOnce(new Error('news down')) as any;
    expect(await NewsAPI.getLatest()).toEqual([]);

    // NewsAPI.getByTicker backend success then fallback
    (checkBackendHealth as jest.Mock).mockResolvedValue({ status: 'ok', latencyMs: 10, checkedAt: 'now' });
    global.fetch = jest.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => [{ id: 'b1', title: 'Backend news' }],
    }) as any;
    expect(await NewsAPI.getByTicker('TCS.NS')).toHaveLength(1);

    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(new Error('backend error'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          news: [{ uuid: '3', title: 'TCS wins cloud deal', publisher: 'MC', providerPublishTime: 1735689600, link: 'https://example.com/3' }],
        }),
      }) as any;

    const stockNews = await NewsAPI.getByTicker('TCS.NS');
    expect(stockNews).toHaveLength(1);
    expect(stockNews[0].title).toContain('TCS');

    global.fetch = jest.fn().mockRejectedValue(new Error('all failed')) as any;
    expect(await NewsAPI.getByTicker('TCS.NS')).toEqual([]);
  });
});
