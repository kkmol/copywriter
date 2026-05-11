import { http, HttpResponse } from 'msw'

function isVariantRequest(instruction: string): 'audience' | 'product' | null {
  const t = instruction.toLowerCase()
  if (/audience|segment|customer type|demographic/i.test(t)) return 'audience'
  if (/product( code)?|isa|sipp|lisa|fund type/i.test(t)) return 'product'
  if (/variant|version|multiple|each/i.test(t)) return 'audience'
  return null
}

const AUDIENCE_VARIANTS = [
  {
    label: 'Young investors (18–35)',
    content: 'Your ISA allowance doesn\'t roll over — use it before 5 April or it\'s gone. Even a small amount invested now can compound over decades. Start with what you can afford.',
  },
  {
    label: 'Established investors (35–55)',
    content: 'With £20,000 to shelter from tax each year, your ISA allowance is one of the most valuable tools available. Make sure you\'re using it fully before the April deadline.',
  },
  {
    label: 'Retirement-focused (55+)',
    content: 'Protecting your savings from tax matters more than ever. Your annual ISA allowance lets you shield up to £20,000 — use it before 5 April and it counts toward a tax-free legacy.',
  },
]

const PRODUCT_VARIANTS = [
  {
    label: 'Stocks & Shares ISA',
    content: 'Invest up to £20,000 this tax year in a Stocks & Shares ISA. Any growth and income is sheltered from UK capital gains and income tax. Capital at risk.',
  },
  {
    label: 'Lifetime ISA (LISA)',
    content: 'Save up to £4,000 per tax year and get a 25% government bonus — up to £1,000 free. Available if you\'re between 18 and 39. Restrictions apply on withdrawal.',
  },
  {
    label: 'Junior ISA',
    content: 'Save up to £9,000 this tax year for a child\'s future in a Junior ISA. The money is locked away until they turn 18 — and every penny of growth is tax-free.',
  },
]

function mockRewrites(originalText: string): Array<{ style: string; description: string; content: string }> {
  // Trim to ~120 chars for the mock base
  const base = originalText.trim().slice(0, 120)
  return [
    {
      style: 'Direct',
      description: 'Plain, factual, FCA-safe',
      content: base
        .replace(/guaranteed|certain|always/gi, 'typically')
        .replace(/Don't|do not/gi, 'Avoid')
        .replace(/\s+/g, ' ')
        .trim()
        + ' Capital at risk.',
    },
    {
      style: 'Warm',
      description: 'Conversational, reassuring',
      content: 'We understand your ' + base.toLowerCase().replace(/^[^a-z]*/i, '').replace(/\s+/g, ' ').trim()
        + ' — and we\'re here to help you make the most of it.',
    },
    {
      style: 'Bold',
      description: 'Short, punchy, memorable',
      content: base
        .split(/[,.]/)
        .filter(s => s.trim().length > 8)
        .slice(0, 1)
        .join('')
        .trim()
        + '. Don\'t leave it on the table.',
    },
  ]
}

function delay(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms))
}

export const selectionHandlers = [
  http.post('*/selections/rewrite', async ({ request }) => {
    const body = await request.json() as { text: string; instruction: string }
    await delay(900 + Math.random() * 400)

    const variantType = isVariantRequest(body.instruction)

    if (variantType === 'audience') {
      return HttpResponse.json({ type: 'variants', variantType: 'audience', items: AUDIENCE_VARIANTS })
    }

    if (variantType === 'product') {
      return HttpResponse.json({ type: 'variants', variantType: 'product', items: PRODUCT_VARIANTS })
    }

    return HttpResponse.json({
      type: 'rewrites',
      items: mockRewrites(body.text),
    })
  }),
]
