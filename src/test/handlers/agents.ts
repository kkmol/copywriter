import { http, HttpResponse } from 'msw'
import type { Annotation, SSEEnvelope } from '@/types/api'

// Anchors must be verbatim substrings of SAMPLE_MARKDOWN
const MOCK_ANNOTATIONS: Annotation[] = [
  {
    id: 'ann_fca00001',
    rule_id: 'COBS 4.5.2',
    rule_type: 'fca',
    severity: 'high',
    section: 'body',
    anchor_text: 'that allowance is gone for good — you cannot carry it forward',
    title: 'Risk not prominently disclosed',
    explanation:
      'Risk warnings must appear with equal or greater prominence than any benefit claim. This sentence follows a benefit claim with no co-located risk disclosure.',
    rewrites: [
      'that allowance is gone — it cannot be carried forward. As with all investments, your capital is at risk.',
      'your unused allowance is lost. Please note that the value of investments can go down as well as up.',
      'that allowance cannot be carried forward. The value of investments can fall as well as rise.',
    ],
    sources: [
      { type: 'rule', label: 'COBS 4.5.2 — Prominence of risk warnings' },
      { type: 'web',  label: 'FCA guidance: Fair, clear and not misleading — Mar 2025' },
    ],
  },
  {
    id: 'ann_fca00002',
    rule_id: 'COBS 4.2.1',
    rule_type: 'fca',
    severity: 'medium',
    section: 'body',
    anchor_text: 'Any growth inside your ISA is yours to keep, every year, for life.',
    title: 'Absolute benefit claim',
    explanation:
      "The phrase 'every year, for life' implies certainty of outcome. Benefits must not be described in absolute terms.",
    rewrites: [
      'Returns inside your ISA are generally sheltered from income tax and capital gains tax — though tax rules can change.',
      'Inside an ISA, growth is typically tax-free — though tax treatment depends on your circumstances.',
      'Any growth inside your ISA is sheltered from tax — though tax rules can change and depend on your circumstances.',
    ],
    sources: [
      { type: 'rule',  label: 'COBS 4.2.1 — Fair, clear and not misleading' },
      { type: 'brand', label: 'HL Brand guidelines — Certainty language, p.14' },
    ],
  },
  {
    id: 'ann_brd00001',
    rule_id: 'TONE-001',
    rule_type: 'brand',
    severity: 'medium',
    section: 'preheader',
    anchor_text: "Don't let it go to waste",
    title: "Urgency language — 'gone for good'",
    explanation:
      "Brand voice is calm and considered. 'Don't let it go to waste' is mildly alarmist — inconsistent with the plain-spoken HL tone.",
    rewrites: [
      'Make the most of it before 5 April.',
      'There is still time to put it to work.',
      'Use it before 5 April.',
    ],
    sources: [
      { type: 'brand', label: 'HL Brand guidelines — Voice & tone, p.12' },
    ],
  },
]

function sseEvent<T>(envelope: SSEEnvelope<T>): string {
  return `id: ${envelope.sequence}\nevent: ${envelope.event}\ndata: ${JSON.stringify(envelope)}\n\n`
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export const agentHandlers = [
  http.post('*/agents/run', () => {
    const sessionId = 'mock-sess-1'
    const ts = () => new Date().toISOString()
    const encoder = new TextEncoder()

    const stream = new ReadableStream({
      async start(controller) {
        const enqueue = (chunk: string) =>
          controller.enqueue(encoder.encode(chunk))

        enqueue(sseEvent({ event: 'session_created', sessionId, sequence: 1, ts: ts(), payload: { sessionId, intent: 'review', estimatedSteps: 5 } }))

        await delay(400)
        enqueue(sseEvent({ event: 'agent_thinking', sessionId, sequence: 2, ts: ts(), payload: { agent: 'orchestrator', thought: 'Routing to Review Agent…' } }))

        await delay(500)
        enqueue(sseEvent({ event: 'tool_start', sessionId, sequence: 3, ts: ts(), payload: { agent: 'review', tool: 'kb_retrieval', label: 'Retrieving FCA rulebook…' } }))

        await delay(600)
        enqueue(sseEvent({ event: 'agent_thinking', sessionId, sequence: 4, ts: ts(), payload: { agent: 'review', thought: 'Checking COBS 4.2 and 4.5 against draft…' } }))

        await delay(700)
        enqueue(sseEvent({ event: 'tool_complete', sessionId, sequence: 5, ts: ts(), payload: { agent: 'review', tool: 'kb_retrieval', durationMs: 620 } }))

        await delay(400)
        enqueue(sseEvent({
          event: 'review_complete', sessionId, sequence: 6, ts: ts(),
          payload: {
            emailIndex: 0,
            audienceId: 'aud-1',
            passedFca: false,
            annotations: MOCK_ANNOTATIONS,
          },
        }))

        await delay(200)
        enqueue(sseEvent({
          event: 'complete', sessionId, sequence: 7, ts: ts(),
          payload: {
            summaryStats: {
              emailCount: 1,
              annotationCount: MOCK_ANNOTATIONS.length,
              fcaPassed: false,
              iterationCount: 1,
              totalDurationMs: 2900,
            },
          },
        }))

        controller.close()
      },
    })

    return new HttpResponse(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Session-Id': sessionId,
      },
    })
  }),
]
