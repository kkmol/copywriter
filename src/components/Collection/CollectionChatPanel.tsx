import { useEffect, useRef, useState } from 'react'
import { ArrowUp, PanelRightClose, TrendingUp, ShieldCheck, Sparkles, FileText, Clock, BookOpen, GitBranch, Star, Plus } from 'lucide-react'
import type { Collection, CollectionType, ChatMessage } from '@/types/api'
import { API_BASE } from '@/lib/api'
import styles from './CollectionChatPanel.module.css'

interface QuickAction {
  id: string
  label: string
  icon: React.ReactNode
  prompt: string
}

const QUICK_ACTIONS: Record<string, QuickAction[]> = {
  campaign: [
    { id: 'perf', label: 'Performance analysis', icon: <TrendingUp size={13} />, prompt: 'Analyse the performance of sent emails. What patterns stand out across audiences and subject lines? What should we change for the remaining sends?' },
    { id: 'fca', label: 'Regulatory sweep', icon: <ShieldCheck size={13} />, prompt: 'Check every email and subject line for potential regulatory compliance issues. Be specific — flag anything that could be problematic for a UK regulated financial services context.' },
    { id: 'improve', label: 'Improve draft subject lines', icon: <Sparkles size={13} />, prompt: 'Look at the draft and planned subject lines. Based on what the performance data tells us, how would you rewrite them? Give specific alternatives.' },
    { id: 'brief', label: 'Write campaign brief', icon: <FileText size={13} />, prompt: 'Write a concise campaign brief: goal, audience strategy, timeline, current status, and recommended next steps.' },
  ],
  servicing: [
    { id: 'fca', label: 'Regulatory priority sweep', icon: <ShieldCheck size={13} />, prompt: 'Which categories and templates are most likely to have regulatory compliance issues? Give me a prioritised review list with specific things to check in each.' },
    { id: 'stale', label: 'Find stale templates', icon: <Clock size={13} />, prompt: 'Which templates are most likely out of date? Consider last-edited dates, regulatory categories, and any known regulatory changes in the last year for UK financial services.' },
    { id: 'tone', label: 'Tone audit', icon: <BookOpen size={13} />, prompt: 'What tone and language improvements would have the biggest positive impact on this set of service templates? Give concrete, specific recommendations.' },
    { id: 'summary', label: 'Collection summary', icon: <FileText size={13} />, prompt: 'Summarise the current state of service templates — status breakdown, regulatory health, what needs attention most urgently, and suggested priorities.' },
  ],
  oneoff: [
    { id: 'compare', label: 'Compare variants', icon: <GitBranch size={13} />, prompt: 'Compare the variants in this set. What are the key differences in approach, tone, and what does each one optimise for?' },
    { id: 'recommend', label: 'Recommend the best', icon: <Star size={13} />, prompt: 'Which variant is most likely to perform best for the primary audience, and why? Be specific about the copy choices that make the difference.' },
    { id: 'new', label: 'Suggest a new angle', icon: <Plus size={13} />, prompt: 'Suggest an additional variant angle not already covered. What audience, tone, or messaging approach would complement what I have?' },
    { id: 'fca', label: 'Regulatory check', icon: <ShieldCheck size={13} />, prompt: 'Check all variants for potential regulatory compliance issues in a UK financial services context.' },
  ],
}

interface Props {
  collection: Collection
  collectionType: CollectionType
  onClose: () => void
}

function TypingDots() {
  return (
    <div className={styles.msgRow}>
      <div className={styles.avatar}>HL</div>
      <div className={`${styles.bubble} ${styles.bubbleAssistant}`}>
        <span className={styles.dot} style={{ animationDelay: '0ms' }} />
        <span className={styles.dot} style={{ animationDelay: '180ms' }} />
        <span className={styles.dot} style={{ animationDelay: '360ms' }} />
      </div>
    </div>
  )
}

function Msg({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`${styles.msgRow} ${isUser ? styles.msgRowUser : ''}`}>
      {!isUser && <div className={styles.avatar}>HL</div>}
      <div className={`${styles.bubble} ${isUser ? styles.bubbleUser : styles.bubbleAssistant}`}>
        {msg.content}
      </div>
    </div>
  )
}

export function CollectionChatPanel({ collection, collectionType, onClose }: Props) {
  const storageKey = `hl_chat_v1_${collection.id}`
  const [msgs, setMsgs] = useState<ChatMessage[]>(() => {
    try { return JSON.parse(localStorage.getItem(storageKey) || '[]') } catch { return [] }
  })
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const threadRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const qas = QUICK_ACTIONS[collectionType] || QUICK_ACTIONS.campaign

  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(msgs.slice(-60))) } catch {}
  }, [msgs, storageKey])

  useEffect(() => {
    if (threadRef.current) threadRef.current.scrollTop = threadRef.current.scrollHeight
  }, [msgs, busy])

  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50)
  }, [])

  async function send(text?: string) {
    const t = (text || draft).trim()
    if (!t || busy) return
    setMsgs(prev => [...prev, { role: 'user', content: t }])
    setDraft('')
    setBusy(true)
    try {
      const res = await fetch(`${API_BASE}/collections/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collectionId: collection.id, collectionType, message: t }),
      })
      const data = await res.json() as { content: string }
      setMsgs(prev => [...prev, { role: 'assistant', content: data.content }])
    } catch {
      setMsgs(prev => [...prev, { role: 'assistant', content: 'Something went wrong. Please try again.' }])
    } finally {
      setBusy(false)
    }
  }

  const isEmpty = msgs.length === 0

  return (
    <div className={styles.panel}>
      {/* Header */}
      <div className={styles.panelHeader}>
        <div className={styles.panelLogo}>
          <Sparkles size={14} />
        </div>
        <div className={styles.panelTitleGroup}>
          <div className={styles.panelTitle}>Collection AI</div>
          <div className={styles.panelSubtitle}>
            <span className={styles.statusDot} />
            Memory on · {collectionType}
          </div>
        </div>
        <div className={styles.panelHeaderActions}>
          {!isEmpty && (
            <button className={styles.clearBtn} onClick={() => setMsgs([])}>Clear</button>
          )}
          <button className={styles.closeBtn} onClick={onClose}>
            <PanelRightClose size={16} />
          </button>
        </div>
      </div>

      {/* Thread */}
      <div ref={threadRef} className={styles.thread}>
        {isEmpty ? (
          <div>
            <p className={styles.emptyText}>
              Ask anything about this {collectionType}. I have full context on all emails, variants, audiences, and performance data.
            </p>
            <div className={styles.quickActionList}>
              {qas.map(qa => (
                <button key={qa.id} className={styles.quickActionCard} onClick={() => send(qa.prompt)}>
                  <div className={styles.quickActionIcon}>{qa.icon}</div>
                  {qa.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {msgs.map((m, i) => <Msg key={i} msg={m} />)}
            {busy && <TypingDots />}
          </>
        )}
      </div>

      {/* Composer */}
      <div className={styles.composer}>
        <div className={styles.composerBox}>
          <textarea
            ref={inputRef}
            value={draft}
            onChange={e => setDraft(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
            placeholder={`Ask about this ${collectionType}…`}
            rows={1}
            className={styles.composerInput}
          />
          <button
            className={`${styles.sendBtn} ${draft.trim() && !busy ? styles.sendBtnActive : ''}`}
            onClick={() => send()}
            disabled={!draft.trim() || busy}
          >
            <ArrowUp size={13} />
          </button>
        </div>
        <div className={styles.quickChips}>
          {qas.map(qa => (
            <button key={qa.id} className={styles.chip} onClick={() => send(qa.prompt)}>
              {qa.icon}
              {qa.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
