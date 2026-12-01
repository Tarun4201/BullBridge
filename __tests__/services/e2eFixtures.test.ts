import {
  E2E_ACTIVE,
  E2E_CANDLES,
  E2E_GAINERS,
  E2E_INDICES,
  E2E_LOSERS,
  E2E_NEWS,
  E2E_STOCKS,
  IS_E2E_MODE,
} from '../../services/e2eFixtures';

describe('e2eFixtures', () => {
  it('keeps IS_E2E_MODE disabled by default', () => {
    expect(IS_E2E_MODE).toBe(false);
  });

  it('provides valid deterministic market fixtures', () => {
    expect(E2E_INDICES).toHaveLength(3);
    expect(E2E_STOCKS['RELIANCE.NS'].price).toBeGreaterThan(0);
    expect(E2E_GAINERS.length).toBeGreaterThan(0);
    expect(E2E_LOSERS.length).toBeGreaterThan(0);
    expect(E2E_ACTIVE.length).toBeGreaterThan(0);
    expect(E2E_CANDLES.length).toBeGreaterThanOrEqual(5);
    expect(E2E_NEWS.length).toBeGreaterThan(0);
  });
});
