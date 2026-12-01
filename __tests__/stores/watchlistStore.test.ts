import { useWatchlistStore } from '../../stores/watchlistStore';

describe('useWatchlistStore', () => {
  beforeEach(() => {
    useWatchlistStore.setState({ watchlistTickers: [] });
  });

  it('adds unique tickers and checks membership', () => {
    const store = useWatchlistStore.getState();
    store.addToWatchlist('RELIANCE.NS');
    store.addToWatchlist('RELIANCE.NS');
    store.addToWatchlist('TCS.NS');

    expect(useWatchlistStore.getState().getWatchlistTickers()).toEqual([
      'RELIANCE.NS',
      'TCS.NS',
    ]);
    expect(useWatchlistStore.getState().isInWatchlist('RELIANCE.NS')).toBe(true);
    expect(useWatchlistStore.getState().isInWatchlist('INFY.NS')).toBe(false);
  });

  it('removes and toggles tickers accurately', () => {
    const store = useWatchlistStore.getState();
    store.toggleWatchlist('HDFCBANK.NS');
    expect(useWatchlistStore.getState().isInWatchlist('HDFCBANK.NS')).toBe(true);

    store.toggleWatchlist('HDFCBANK.NS');
    expect(useWatchlistStore.getState().isInWatchlist('HDFCBANK.NS')).toBe(false);

    store.addToWatchlist('INFY.NS');
    store.removeFromWatchlist('INFY.NS');
    expect(useWatchlistStore.getState().watchlistTickers).toEqual([]);
  });
});
