import { normalizeMerchant } from './format';

export interface CategorizerRule {
  pattern: string;
  categorySlug: string;
}

export interface CategorizerCategory {
  id: string;
  slug: string;
  name: string;
}

export interface CategorizationResult {
  categorySlug: string;
  aiCategorized: boolean;
  source: 'rule' | 'openai' | 'keyword' | 'fallback';
}

const KEYWORD_MAP: Array<{ slug: string; keywords: string[] }> = [
  {
    slug: 'income',
    keywords: [
      'payroll',
      'salary',
      'direct deposit',
      'employer',
      'dividend',
      'interest earned',
      'tax refund',
      'freelance payout',
      'stripe payout',
    ],
  },
  {
    slug: 'groceries',
    keywords: [
      'whole foods',
      'trader joe',
      'safeway',
      'kroger',
      'aldi',
      'costco',
      'wegmans',
      'publix',
      'sprouts',
      'market',
      'grocery',
      'instacart',
      'supermarket',
    ],
  },
  {
    slug: 'dining',
    keywords: [
      'starbucks',
      'blue bottle',
      'coffee',
      'cafe',
      'chipotle',
      'sweetgreen',
      'mcdonald',
      'burger',
      'pizza',
      'sushi',
      'restaurant',
      'bistro',
      'bar ',
      'doordash',
      'ubereats',
      'uber eats',
      'grubhub',
      'diner',
      'bakery',
    ],
  },
  {
    slug: 'transport',
    keywords: [
      'uber',
      'lyft',
      'shell',
      'chevron',
      'exxon',
      'bp ',
      'gas station',
      'parking',
      'toll',
      'metro',
      'subway',
      'transit',
      'amtrak',
      'caltrain',
      'autozone',
    ],
  },
  {
    slug: 'travel',
    keywords: [
      'delta',
      'united air',
      'american air',
      'southwest',
      'jetblue',
      'airline',
      'airbnb',
      'marriott',
      'hilton',
      'hyatt',
      'hotel',
      'expedia',
      'booking.com',
      'airport',
    ],
  },
  {
    slug: 'housing',
    keywords: ['rent', 'mortgage', 'hoa', 'apartment', 'property management', 'lease'],
  },
  {
    slug: 'utilities',
    keywords: [
      'pg&e',
      'con edison',
      'electric',
      'water utility',
      'internet',
      'comcast',
      'xfinity',
      'verizon',
      'at&t',
      't-mobile',
      'cell phone',
      'utility',
    ],
  },
  {
    slug: 'subscriptions',
    keywords: [
      'netflix',
      'spotify',
      'hulu',
      'disney+',
      'apple.com/bill',
      'icloud',
      'openai',
      'chatgpt',
      'github',
      'notion',
      'adobe',
      'youtube premium',
      'amazon prime',
      'gym',
      'planet fitness',
      'equinox',
    ],
  },
  {
    slug: 'entertainment',
    keywords: [
      'amc',
      'regal',
      'cinema',
      'movie',
      'ticketmaster',
      'concert',
      'steam',
      'playstation',
      'nintendo',
      'xbox',
      'museum',
      'bowling',
      'arcade',
    ],
  },
  {
    slug: 'health',
    keywords: [
      'cvs',
      'walgreens',
      'pharmacy',
      'hospital',
      'clinic',
      'dental',
      'dentist',
      'doctor',
      'medical',
      'vision',
      'optometry',
      'therapy',
      'urgent care',
    ],
  },
  {
    slug: 'shopping',
    keywords: [
      'amazon',
      'target',
      'walmart',
      'apple store',
      'best buy',
      'nike',
      'zara',
      'uniqlo',
      'ikea',
      'home depot',
      'sephora',
      'nordstrom',
      'etsy',
      'ebay',
    ],
  },
];

export function extractMerchantPattern(merchantOrDescription: string): string {
  const normalized = normalizeMerchant(merchantOrDescription);
  const words = normalized.split(' ').filter((w) => w.length > 1);
  return words.slice(0, 3).join(' ') || normalized;
}

export function categorizeByRules(
  text: string,
  rules: CategorizerRule[],
): string | null {
  const normalized = normalizeMerchant(text);
  if (!normalized) return null;

  // Prefer longer, more specific patterns first
  const sorted = [...rules].sort((a, b) => b.pattern.length - a.pattern.length);
  for (const rule of sorted) {
    const pattern = normalizeMerchant(rule.pattern);
    if (pattern && normalized.includes(pattern)) {
      return rule.categorySlug;
    }
  }
  return null;
}

export function categorizeByKeywords(
  description: string,
  type: 'EXPENSE' | 'INCOME' = 'EXPENSE',
): string {
  if (type === 'INCOME') return 'income';

  const haystack = ` ${description.toLowerCase()} `;
  // Check dining/subscriptions before generic transport/shopping (e.g., "uber eats" before "uber", "amazon prime" before "amazon")
  const orderedSlugs = [
    'income',
    'subscriptions',
    'dining',
    'groceries',
    'travel',
    'transport',
    'housing',
    'utilities',
    'health',
    'entertainment',
    'shopping',
  ];

  for (const slug of orderedSlugs) {
    const entry = KEYWORD_MAP.find((k) => k.slug === slug);
    if (!entry) continue;
    for (const kw of entry.keywords) {
      if (haystack.includes(kw)) {
        return slug;
      }
    }
  }

  return 'other';
}

async function categorizeWithOpenAI(
  description: string,
  merchant: string,
  type: 'EXPENSE' | 'INCOME',
  validSlugs: string[],
): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 40,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content: `You categorize personal finance transactions. Reply ONLY with JSON {"category":"<slug>"} where <slug> is one of: ${validSlugs.join(', ')}.`,
          },
          {
            role: 'user',
            content: `Type: ${type}\nMerchant: ${merchant}\nDescription: ${description}`,
          },
        ],
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;

    const parsed = JSON.parse(content) as { category?: string };
    const slug = parsed.category?.trim().toLowerCase();
    if (slug && validSlugs.includes(slug)) {
      return slug;
    }
    return null;
  } catch {
    return null;
  }
}

export async function categorizeTransaction(input: {
  description: string;
  merchant?: string;
  type: 'EXPENSE' | 'INCOME';
  categoryHint?: string;
  rules: CategorizerRule[];
  availableSlugs: string[];
}): Promise<CategorizationResult> {
  const combined = `${input.merchant ?? ''} ${input.description}`.trim();

  // 1. User feedback rules always win
  const ruleSlug = categorizeByRules(combined, input.rules);
  if (ruleSlug && input.availableSlugs.includes(ruleSlug)) {
    return { categorySlug: ruleSlug, aiCategorized: true, source: 'rule' };
  }

  // 2. Explicit CSV hint matching an existing category slug
  if (input.categoryHint) {
    const hint = input.categoryHint.trim().toLowerCase();
    if (input.availableSlugs.includes(hint)) {
      return { categorySlug: hint, aiCategorized: false, source: 'fallback' };
    }
  }

  // 3. OpenAI categorization when configured
  const aiSlug = await categorizeWithOpenAI(
    input.description,
    input.merchant ?? input.description,
    input.type,
    input.availableSlugs,
  );
  if (aiSlug) {
    return { categorySlug: aiSlug, aiCategorized: true, source: 'openai' };
  }

  // 4. Deterministic keyword fallback
  const keywordSlug = categorizeByKeywords(combined, input.type);
  const resolvedSlug = input.availableSlugs.includes(keywordSlug) ? keywordSlug : 'other';
  return {
    categorySlug: resolvedSlug,
    aiCategorized: resolvedSlug !== 'other',
    source: resolvedSlug !== 'other' ? 'keyword' : 'fallback',
  };
}
