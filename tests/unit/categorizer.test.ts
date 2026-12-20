import {
  categorizeByKeywords,
  categorizeTransaction,
  extractMerchantPattern,
} from '@/lib/categorizer';

const SLUGS = [
  'groceries',
  'dining',
  'transport',
  'housing',
  'utilities',
  'shopping',
  'entertainment',
  'subscriptions',
  'health',
  'travel',
  'income',
  'other',
];

describe('categorizer (TC-AI-01, TC-AI-02, TC-AI-03, TC-AI-04)', () => {
  const originalKey = process.env.OPENAI_API_KEY;
  const originalFetch = global.fetch;

  afterEach(() => {
    process.env.OPENAI_API_KEY = originalKey;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('TC-AI-01: categorizes common merchants via keyword fallback without API key', async () => {
    delete process.env.OPENAI_API_KEY;

    expect(categorizeByKeywords('Whole Foods Market', 'EXPENSE')).toBe('groceries');
    expect(categorizeByKeywords('Uber Trip', 'EXPENSE')).toBe('transport');
    expect(categorizeByKeywords('Uber Eats Dinner', 'EXPENSE')).toBe('dining');
    expect(categorizeByKeywords('Netflix.com', 'EXPENSE')).toBe('subscriptions');
    expect(categorizeByKeywords('Delta Air Lines', 'EXPENSE')).toBe('travel');
    expect(categorizeByKeywords('AMC Theater', 'EXPENSE')).toBe('entertainment');
    expect(categorizeByKeywords('Client Payment', 'INCOME')).toBe('income');
  });

  it('TC-AI-02: uses OpenAI API response when configured', async () => {
    process.env.OPENAI_API_KEY = 'sk-test-placeholder';
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: '{"category":"health"}' } }],
      }),
    }) as jest.Mock;

    const result = await categorizeTransaction({
      description: 'Summit Wellness Center',
      merchant: 'Summit Wellness',
      type: 'EXPENSE',
      rules: [],
      availableSlugs: SLUGS,
    });

    expect(result).toEqual({
      categorySlug: 'health',
      aiCategorized: true,
      source: 'openai',
    });
  });

  it('TC-AI-03: prioritizes user correction feedback rules over AI/keywords', async () => {
    delete process.env.OPENAI_API_KEY;
    const pattern = extractMerchantPattern('Blue Bottle Coffee #42');
    expect(pattern).toBe('blue bottle coffee');

    const result = await categorizeTransaction({
      description: 'Blue Bottle Coffee #12',
      merchant: 'Blue Bottle Coffee',
      type: 'EXPENSE',
      rules: [{ pattern, categorySlug: 'dining' }],
      availableSlugs: SLUGS,
    });

    expect(result).toEqual({
      categorySlug: 'dining',
      aiCategorized: true,
      source: 'rule',
    });
  });

  it('TC-AI-04: gracefully falls back on OpenAI failure', async () => {
    process.env.OPENAI_API_KEY = 'sk-test-placeholder';
    global.fetch = jest.fn().mockRejectedValue(new Error('Network error')) as jest.Mock;

    const result = await categorizeTransaction({
      description: 'Whole Foods Market',
      merchant: 'Whole Foods',
      type: 'EXPENSE',
      rules: [],
      availableSlugs: SLUGS,
    });

    expect(result).toEqual({
      categorySlug: 'groceries',
      aiCategorized: true,
      source: 'keyword',
    });
  });
});
