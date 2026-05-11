import { useCallback, useRef, useState } from 'react'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { useEditorStore } from '@/stores/editorStore'
import { API_BASE } from '@/lib/api'
import type { AgentRunRequest, Annotation, SSEEnvelope } from '@/types/api'

export type StreamStatus = 'idle' | 'running' | 'complete' | 'error'

export function useAgentStream() {
  const [status, setStatus] = useState<StreamStatus>('idle')
  const [thinking, setThinking] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const { setAnnotations } = useEditorStore()

  const trigger = useCallback(
    async (request: AgentRunRequest) => {
      abortRef.current?.abort()
      const ac = new AbortController()
      abortRef.current = ac

      setStatus('running')
      setAnnotations([])

      try {
        await fetchEventSource(`${API_BASE}/agents/run`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(request),
          signal: ac.signal,
          openWhenHidden: true,
          onmessage(msg) {
            if (!msg.data) return
            const envelope = JSON.parse(msg.data) as SSEEnvelope

            switch (envelope.event) {
              case 'agent_thinking':
                setThinking((envelope.payload as { thought: string }).thought)
                break
              case 'review_complete':
                setAnnotations(
                  (envelope.payload as { annotations: Annotation[] }).annotations,
                )
                break
              case 'complete':
                setStatus('complete')
                setThinking(null)
                ac.abort() // prevent fetchEventSource reconnect
                break
              case 'error':
                setStatus('error')
                setThinking(null)
                ac.abort()
                break
            }
          },
          onerror(err) {
            setStatus('error')
            setThinking(null)
            throw err // stop retrying
          },
        })
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          setStatus('error')
        }
      }
    },
    [setAnnotations],
  )

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    setStatus('idle')
    setThinking(null)
  }, [])

  return { trigger, cancel, status, thinking }
}
