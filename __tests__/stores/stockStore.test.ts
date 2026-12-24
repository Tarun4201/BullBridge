import { useStockStore } from '../../stores/stockStore';
import { MarketAPI, NewsAPI, PredictionAPI, StockAPI } from '../../services/api';
import { CandleData, MarketIndex, NewsArticle, Stock, StockPredictions, StockQuote } from '../../types';

jest.mock('../../services/api', () => ({
  StockAPI: {
    getByTicker: jest.fn(),
    getCandleData: jest.fn(),
    search: jest.fn(),
  },
  MarketAPI: {
    getIndices: jest.fn(),
    getTopGainers: jest.fn(),
    getTopLosers: jest.fn(),
    getMostActive: jest.fn(),
  },
  PredictionAPI: {
    getByTicker: jest.fn(),
  },
  NewsAPI: {
    getLatest: jest.fn(),
    getByTicker: jest.fn(),
  },
}));

const sampleStock: Stock = {
  ticker: 'RELIANCE.NS',
  name: 'Reliance Industries',
  exchange: 'NSE',
  price: 2950,
  change: 35,
  changePercent: 1.2,
  volume: 4_500_000,
  dayHigh: 2970,
  dayLow: 2910,
  high52Week: 3200,
  low52Week: 2400,
  marketCap: '19.8T',
  pe: 28.4,
  pb: 2.3,
  eps: 103.5,
  dividendYield: 0.35,
  previousClose: 2915,
  open: 2920,
  sector: 'Energy',
};

const sampleCandles: CandleData[] = Array.from({ length: 6 }, (_, i) => ({
  date: `2026-01-0${i + 1}`,
  open: 2900 + i * 5,
  high: 2920 + i * 5,
  low: 2890 + i * 5,
  close: 2910 + i * 8,
  volume: 1_000_000,
}));

describe('useStockStore', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useStockStore.setState({
      indices: [],
      topGainers: [],
      topLosers: [],
      mostActive: [],
      news: [],
      activeTrendTab: 'gainers',
      searchQuery: '',
      searchResults: [],
      recentSearches: ['RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS'],
      currentStock: null,
      currentCandleData: [],
      currentPredictions: null,
      currentStockNews: [],
      isLoadingMarket: false,
      isLoadingSearch: false,
      isLoadingDetail: false,
    });
  });

  it('loads market indices, trends, and news and clears loading flag', async () => {
    const mockIndices: MarketIndex[] = [{ name: 'NIFTY 50', ticker: '^NSEI', value: 24000, change: 100, changePercent: 0.42 }];
    const mockQuotes: StockQuote[] = [{ ticker: 'TCS.NS', name: 'TCS', price: 3900, change: 40, changePercent: 1.04 }];
    const mockNews: NewsArticle[] = [
      { id: 'n1', title: 'Nifty climbs', source: 'ET', timestamp: '2026-01-01T00:00:00Z', url: 'https://example.com', sentiment: 'positive', relatedTickers: ['^NSEI'] },
    ];

    (MarketAPI.getIndices as jest.Mock).mockResolvedValue(mockIndices);
    (MarketAPI.getTopGainers as jest.Mock).mockResolvedValue(mockQuotes);
    (MarketAPI.getTopLosers as jest.Mock).mockResolvedValue([]);
    (MarketAPI.getMostActive as jest.Mock).mockResolvedValue(mockQuotes);
    (NewsAPI.getLatest as jest.Mock).mockResolvedValue(mockNews);

    await useStockStore.getState().loadMarketData();

    const state = useStockStore.getState();
    expect(state.indices).toEqual(mockIndices);
    expect(state.topGainers).toEqual(mockQuotes);
    expect(state.news).toEqual(mockNews);
    expect(state.isLoadingMarket).toBe(false);
  });

  it('handles market data failures gracefully without crashing', async () => {
    (MarketAPI.getIndices as jest.Mock).mockRejectedValue(new Error('network error'));
    (MarketAPI.getTopGainers as jest.Mock).mockRejectedValue(new Error('timeout'));
    (NewsAPI.getLatest as jest.Mock).mockRejectedValue(new Error('down'));

    await useStockStore.getState().loadMarketData();

    expect(useStockStore.getState().isLoadingMarket).toBe(false);
    expect(useStockStore.getState().indices).toEqual([]);
  });

  it('searches stocks, handles blank queries, and manages recent searches up to 5 items', async () => {
    (StockAPI.search as jest.Mock).mockResolvedValue([sampleStock]);

    await useStockStore.getState().searchStocks('   ');
    expect(StockAPI.search).not.toHaveBeenCalled();
    expect(useStockStore.getState().searchResults).toEqual([]);

    await useStockStore.getState().searchStocks('RELIANCE');
    expect(useStockStore.getState().searchResults).toEqual([sampleStock]);
    expect(useStockStore.getState().isLoadingSearch).toBe(false);

    (StockAPI.search as jest.Mock).mockRejectedValueOnce(new Error('fail'));
    await useStockStore.getState().searchStocks('INFY');
    expect(useStockStore.getState().isLoadingSearch).toBe(false);

    useStockStore.getState().addRecentSearch('INFY.NS');
    useStockStore.getState().addRecentSearch('WIPRO.NS');
    useStockStore.getState().addRecentSearch('SBIN.NS');
    useStockStore.getState().addRecentSearch('TCS.NS');
    expect(useStockStore.getState().recentSearches).toEqual([
      'TCS.NS',
      'SBIN.NS',
      'WIPRO.NS',
      'INFY.NS',
      'RELIANCE.NS',
    ]);
  });

  it('removes one recent search and clears all of them', () => {
    useStockStore.getState().removeRecentSearch('TCS.NS');
    expect(useStockStore.getState().recentSearches).toEqual(['RELIANCE.NS', 'HDFCBANK.NS']);

    useStockStore.getState().removeRecentSearch('MISSING.NS');
    expect(useStockStore.getState().recentSearches).toEqual(['RELIANCE.NS', 'HDFCBANK.NS']);

    useStockStore.getState().clearRecentSearches();
    expect(useStockStore.getState().recentSearches).toEqual([]);
  });

  it('loads stock detail with dynamic fallback predictions when backend returns none', async () => {
    (StockAPI.getByTicker as jest.Mock).mockResolvedValue(sampleStock);
    (StockAPI.getCandleData as jest.Mock).mockResolvedValue(sampleCandles);
    (PredictionAPI.getByTicker as jest.Mock).mockResolvedValue(undefined);
    (NewsAPI.getByTicker as jest.Mock).mockResolvedValue([]);

    await useStockStore.getState().loadStockDetail('RELIANCE.NS');

    const state = useStockStore.getState();
    expect(state.currentStock?.ticker).toBe('RELIANCE.NS');
    expect(state.currentCandleData).toHaveLength(6);
    expect(state.currentPredictions?.predictions).toHaveLength(3);
    expect(state.isLoadingDetail).toBe(false);
  });

  it('uses backend predictions when available and handles null stock safely', async () => {
    const backendPreds: StockPredictions = {
      ticker: 'RELIANCE.NS',
      timestamp: '2026-01-01T00:00:00Z',
      predictions: [
        {
          model: 'Ensemble',
          direction: 'BULLISH',
          targetPrice: 3050,
          confidence: 84,
          horizon: 'T+1',
          factors: ['Momentum'],
          reasoning: 'Strong breakout',
          accuracy: 82,
        },
      ],
    };

    (StockAPI.getByTicker as jest.Mock).mockResolvedValue(sampleStock);
    (StockAPI.getCandleData as jest.Mock).mockResolvedValue(sampleCandles);
    (PredictionAPI.getByTicker as jest.Mock).mockResolvedValue(backendPreds);
    (NewsAPI.getByTicker as jest.Mock).mockResolvedValue([]);

    await useStockStore.getState().loadStockDetail('RELIANCE.NS');
    expect(useStockStore.getState().currentPredictions).toEqual(backendPreds);

    (StockAPI.getByTicker as jest.Mock).mockResolvedValue(undefined);
    (PredictionAPI.getByTicker as jest.Mock).mockResolvedValue(undefined);
    await useStockStore.getState().loadStockDetail('INVALID.NS');
    expect(useStockStore.getState().currentStock).toBeNull();
    expect(useStockStore.getState().currentPredictions).toBeNull();
  });

  it('updates trend tab, search query, and loads news directly', async () => {
    const mockNews: NewsArticle[] = [
      { id: 'n2', title: 'Sensex up', source: 'MC', timestamp: '2026-01-01T00:00:00Z', url: 'https://example.com', sentiment: 'neutral', relatedTickers: [] },
    ];
    (NewsAPI.getLatest as jest.Mock).mockResolvedValue(mockNews);

    useStockStore.getState().setTrendTab('losers');
    useStockStore.getState().setSearchQuery('TATA');
    await useStockStore.getState().loadNews();

    expect(useStockStore.getState().activeTrendTab).toBe('losers');
    expect(useStockStore.getState().searchQuery).toBe('TATA');
    expect(useStockStore.getState().news).toEqual(mockNews);
  });
});
