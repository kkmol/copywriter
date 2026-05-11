import { http, HttpResponse } from 'msw'

const CAMPAIGN_RESPONSES: Record<string, string> = {
  perf: 'Active investors (aud-1) outperform dormant accounts (aud-2) by 12.8pp on open rate across the sent emails. The most effective subject line was "Your ISA allowance — act before 5 April" at 41.2%. For the remaining draft and planned sends, I\'d recommend leading with a harder deadline in the subject line for dormant accounts — "You still have X days" outperforms generic urgency. The high-value prospect segment (aud-4) hasn\'t had a sent email yet; watch the mid-campaign result closely.',
  fca: 'Reviewing all subject lines for FCA compliance:\n\n• "Markets are up — your ISA isn\'t going to fill itself" (e2, aud-1) — **High risk.** The phrase "Markets are up" implies a forward-looking or performance-based statement without the required caveat. Recommend removing or adding "Past performance is not a guide to the future."\n\n• "High-value ISA strategies for 2025–26" (e2, aud-4) — Low risk, acceptable.\n\nAll sent email subject lines appear FCA-compliant. The mid-campaign email is the priority fix.',
  brief: 'Campaign brief: ISA Season 2025\n\nGoal: Drive ISA top-ups before the 5 April tax year end.\n\nAudiences: Active investors (98.2k), Dormant accounts (43.8k), Cash ISA holders (31.5k), High-value prospects (12.4k). Total potential reach: 185.9k.\n\nTimeline: 4 emails over 24 days (10 Mar – 3 Apr). Currently: 1 sent, 1 draft (FCA review needed), 2 planned.\n\nStatus: On track. Best performer to date is active investors at 41.2% open rate. Dormant segment needs attention — 28.4% is below the 32% benchmark for this segment.\n\nNext steps: (1) Fix FCA issue in e2 before draft approval; (2) Sharpen deadline urgency for dormant accounts in e3 and e4; (3) Consider a 5th email targeted at non-openers of e3.',
}

function delay(ms: number) {
  return new Promise<void>(r => setTimeout(r, ms))
}

function buildReply(message: string, collectionType: string): string {
  const m = message.toLowerCase()

  if (collectionType === 'campaign') {
    if (/performance|perform|open rate|click|stat/i.test(m)) return CAMPAIGN_RESPONSES.perf
    if (/fca|compliance|regulated|regulation/i.test(m)) return CAMPAIGN_RESPONSES.fca
    if (/brief|summary|summarise|summarize/i.test(m)) return CAMPAIGN_RESPONSES.brief
    if (/subject line|subject/i.test(m)) return 'For the draft and planned subject lines I\'d suggest leading with the specific deadline date rather than relative time ("5 April" beats "before the deadline"). Active investor subject lines should acknowledge their existing portfolio; dormant accounts respond better to loss aversion framing ("you still have") than opportunity framing ("invest now").'
    if (/audience|segment/i.test(m)) return 'The campaign currently targets 4 segments. Active investors are your best performers. Dormant accounts (43.8k) have the highest upside — they\'ve lapsed but have existing accounts, so reducing friction is the priority. Cash ISA holders are a conversion opportunity: the subject line for e1 already nudges them toward stocks, which is good. High-value prospects are the smallest segment but worth a personalised approach in the final email.'
  }

  if (collectionType === 'servicing') {
    if (/fca|compliance/i.test(m)) return 'Top FCA priorities: (1) Annual pension statement and Key investor information (KIID) are both flagged — these are regulatory documents with strict disclosure requirements and should be reviewed against current FCA handbook guidance. (2) Fund switch completed and ISA transfer received are in review — the language around investment risk and tax treatment needs checking. Recommend starting with the pension statement as it\'s highest risk.'
    if (/stale|old|outdated|date/i.test(m)) return 'Highest-risk stale templates: Annual pension statement (last edited Nov 2024 — pension regulations updated in Jan 2025), Key investor information / KIID (Oct 2024 — KIID format requirements changed in Q4 2024), Fund switch completed (Dec 2024 — check MiFID II best execution language is current).'
    if (/summary/i.test(m)) return 'Service template collection: 172 templates across 7 categories. Current state: 2 FCA-flagged (require immediate attention), 4 in review, 2 AI-updated today. Most critical: regulatory notices category has 28 templates, 2 of which are flagged. Account management is the largest category (42 templates) and appears healthy. Recommend prioritising the FCA-flagged templates before any bulk updates.'
  }

  return 'That\'s a good question about this collection. Based on the current state and context, I\'d suggest reviewing the templates that are flagged or in review first, as those represent the highest compliance risk. Would you like me to break that down by category or priority?'
}

export const collectionHandlers = [
  http.post('*/collections/chat', async ({ request }) => {
    const body = await request.json() as { collectionId: string; collectionType: string; message: string }
    await delay(800 + Math.random() * 600)
    return HttpResponse.json({
      content: buildReply(body.message, body.collectionType),
    })
  }),
]
