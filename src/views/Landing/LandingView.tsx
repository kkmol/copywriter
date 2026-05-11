import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowUp, Paperclip, X, FileCheck, ShieldCheck, Pencil, LayoutTemplate, Layers, FileText } from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'
import { STATUS_COLORS, itemToRoute, findNavItem, findNavSection } from '@/lib/nav'
import styles from './LandingView.module.css'

// ─── Types ────────────────────────────────────────────────────────────────────

type IntentKey = 'review' | 'edit' | 'campaign' | 'servicing' | 'write'
type RouteMode = 'oneoff-review' | 'oneoff-edit' | 'oneoff-write' | 'campaign' | 'servicing'

interface IntentConfig {
  mode: RouteMode
  label: string
  Icon: React.FC<LucideProps>
  summary: string
  followUp: string | null
  clarifyOptions: string[]
}

interface Message {
  role: 'user' | 'assistant'
  text: string
  intent?: IntentKey
  showCard?: boolean
  launching?: boolean
}

// ─── Data ─────────────────────────────────────────────────────────────────────

const RECENT_IDS = ['campaign-1', 'oneoff-1', 'servicing-1']

const SECTION_ICONS: Record<string, React.FC<LucideProps>> = {
  'layout-template': LayoutTemplate,
  'file-text': FileText,
  'layers': Layers,
}

const INTENT_CONFIG: Record<IntentKey, IntentConfig> = {
  review: {
    mode: 'oneoff-review',
    label: 'Compliance review',
    Icon: ShieldCheck,
    summary: "I'll scan your content against the FinProms rulebook and brand guidelines, then annotate every issue with suggested fixes.",
    followUp: 'Which rulebook should I prioritise — COBS 4 (promotions), COBS 9 (suitability), or both? And is this for a specific product type?',
    clarifyOptions: ['COBS 4 — financial promotions', 'COBS 9 — suitability', 'Both', 'Not sure — scan everything'],
  },
  edit: {
    mode: 'oneoff-edit',
    label: 'Directed edit',
    Icon: Pencil,
    summary: "I'll apply your instructions to the content directly — rewriting, shortening, reframing, or adjusting tone as needed.",
    followUp: 'Should I preserve the structure and just change the copy, or are you open to restructuring the email if it helps?',
    clarifyOptions: ['Preserve structure', 'Open to restructuring', 'Just the subject line', 'Decide for me'],
  },
  campaign: {
    mode: 'campaign',
    label: 'Campaign',
    Icon: LayoutTemplate,
    summary: "I'll help you plan a multi-email campaign with variants per audience. We'll define segments, then generate tailored copy for each.",
    followUp: 'How many audience segments are you targeting, and do you want to import them from Braze or define them here?',
    clarifyOptions: ['Import from Braze', 'Define manually', 'Just 1 segment for now', 'Not sure yet'],
  },
  servicing: {
    mode: 'servicing',
    label: 'Batch update',
    Icon: Layers,
    summary: "I'll open the batch template manager so you can filter, select, and bulk-update service emails with AI and regulatory checks.",
    followUp: null,
    clarifyOptions: [],
  },
  write: {
    mode: 'oneoff-write',
    label: 'Create from brief',
    Icon: FileText,
    summary: "I'll generate a first draft based on your brief, drawing on your knowledge base and previous campaign performance.",
    followUp: "What channel is this for, and do you have a brief I can read — or shall I ask you a few questions?",
    clarifyOptions: ['Upload a brief', 'Email', 'Push notification', 'SMS', 'Ask me questions'],
  },
}

function classifyIntent(text: string): IntentKey {
  const t = text.toLowerCase()
  if (t.match(/review|check|comply|compliance|fca|cobs|regulation|legal|flag/)) return 'review'
  if (t.match(/campaign|sequence|series|multiple email|multi|journey/)) return 'campaign'
  if (t.match(/batch|all our|172|service|template|update all/)) return 'servicing'
  if (t.match(/edit|make|shorter|longer|rewrite|improve|tone|subject line|compelling/)) return 'edit'
  return 'write'
}

function modeToRoute(mode: RouteMode): string {
  if (mode === 'campaign') return '/campaign/campaign-1'
  if (mode === 'servicing') return '/servicing'
  return '/editor/oneoff-1'
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function TypingDots() {
  return (
    <div className={styles.typingDots}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={styles.dot} style={{ animationDelay: `${i * 0.2}s` }} />
      ))}
    </div>
  )
}

function IntentCard({ intent, onConfirm }: { intent: IntentKey; onConfirm: (mode: RouteMode, clarification: string | null) => void }) {
  const cfg = INTENT_CONFIG[intent]

  return (
    <div className={styles.intentCard}>
      <div className={styles.intentCardHeader}>
        <div className={styles.intentCardIcon}>
          <cfg.Icon size={14} />
        </div>
        <span className={styles.intentCardLabel}>{cfg.label}</span>
      </div>
      <p className={styles.intentCardSummary}>{cfg.summary}</p>
      {cfg.followUp && (
        <p className={styles.intentCardFollowUp}>{cfg.followUp}</p>
      )}
      {cfg.clarifyOptions.length > 0 ? (
        <div className={styles.clarifyOptions}>
          {cfg.clarifyOptions.map((opt) => (
            <button key={opt} className={styles.clarifyOption} onClick={() => onConfirm(cfg.mode, opt)}>
              {opt}
            </button>
          ))}
        </div>
      ) : (
        <button className={styles.launchBtn} onClick={() => onConfirm(cfg.mode, null)}>
          Open batch manager
        </button>
      )}
    </div>
  )
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function LandingView() {
  const navigate = useNavigate()
  const setShowSettings = useUIStore((s) => s.setShowSettings)

  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([])
  const [thinking, setThinking] = useState(false)
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)
  const [dragOver, setDragOver] = useState(false)

  const threadRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }, [messages, thinking])

  const handleSubmit = useCallback(() => {
    const text = input.trim()
    if (!text && !uploadedFile) return

    const userText = uploadedFile ? `${text || 'Please review this file.'} [${uploadedFile.name}]` : text
    setMessages((prev) => [...prev, { role: 'user', text: userText }])
    setInput('')
    setThinking(true)

    const intent = classifyIntent(userText)
    const delay = 1100 + Math.random() * 500

    setTimeout(() => {
      setThinking(false)
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: INTENT_CONFIG[intent].summary, intent, showCard: true },
      ])
    }, delay)
  }, [input, uploadedFile])

  function handleConfirm(mode: RouteMode, clarification: string | null) {
    setMessages((prev) => [...prev, { role: 'user', text: clarification ?? "Let's go" }])
    setThinking(true)
    setTimeout(() => {
      setThinking(false)
      setMessages((prev) => [...prev, { role: 'assistant', text: 'Got it. Starting now…', launching: true }])
      setTimeout(() => navigate(modeToRoute(mode)), 600)
    }, 800)
  }

  const isEmpty = messages.length === 0

  return (
    <div className={styles.page}>
      {/* Minimal header */}
      <header className={styles.header}>
        <div className={styles.headerLogo}>
          <img src="/assets/logo-mark.svg" width={20} height={20} alt="" />
          <span className={styles.headerLogoText}>copywriter</span>
          <span className={styles.headerSub}>· HL Studio</span>
        </div>
        <button className={styles.headerAvatar} onClick={() => setShowSettings(true)} aria-label="Open settings">
          SK
        </button>
      </header>

      {/* Body */}
      <div className={styles.body}>
        {/* Empty-state hero */}
        {isEmpty && (
          <div className={styles.hero}>
            <img src="/assets/logo-mark.svg" width={36} height={36} alt="" className={styles.heroMark} />
            <h1 className={styles.heroHeading}>What are you working on?</h1>
            <p className={styles.heroSub}>
              Describe your task and I'll figure out the best way to help — writing, editing, reviewing, or managing a campaign.
            </p>
          </div>
        )}

        {/* Message thread */}
        {!isEmpty && (
          <div className={styles.thread} ref={threadRef}>
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`${styles.msgRow} ${msg.role === 'user' ? styles.msgRowUser : ''}`}
              >
                <div className={`${styles.msgAvatar} ${msg.role === 'user' ? styles.msgAvatarUser : styles.msgAvatarBot}`}>
                  {msg.role === 'user' ? 'S' : '◐'}
                </div>
                <div className={styles.msgContent}>
                  <div className={`${styles.bubble} ${msg.role === 'user' ? styles.bubbleUser : styles.bubbleBot}`}>
                    {msg.text}
                  </div>
                  {msg.showCard && msg.intent && (
                    <IntentCard intent={msg.intent} onConfirm={handleConfirm} />
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className={styles.msgRow}>
                <div className={`${styles.msgAvatar} ${styles.msgAvatarBot}`}>◐</div>
                <div className={`${styles.bubble} ${styles.bubbleBot}`}>
                  <TypingDots />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Composer */}
        <div className={styles.composerWrap}>
          {uploadedFile && (
            <div className={styles.fileChip}>
              <FileCheck size={13} />
              <span className={styles.fileChipName}>{uploadedFile.name}</span>
              <button className={styles.fileChipRemove} onClick={() => setUploadedFile(null)}>
                <X size={12} />
              </button>
            </div>
          )}
          <div
            className={`${styles.composer} ${dragOver ? styles.composerDrag : ''}`}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragOver(false)
              const f = e.dataTransfer?.files?.[0]
              if (f) setUploadedFile(f)
            }}
          >
            <textarea
              ref={inputRef}
              className={styles.composerInput}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSubmit()
                }
              }}
              placeholder="Describe what you need — or drop a file here…"
              rows={3}
            />
            <div className={styles.composerActions}>
              <label className={styles.attachBtn} title="Attach file">
                <Paperclip size={15} />
                <input
                  type="file"
                  accept=".pdf,.docx,.txt"
                  className={styles.fileInput}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) setUploadedFile(f)
                  }}
                />
              </label>
              <button
                className={`${styles.sendBtn} ${input.trim() || uploadedFile ? styles.sendBtnActive : ''}`}
                onClick={handleSubmit}
                disabled={!input.trim() && !uploadedFile}
              >
                Send
                <ArrowUp size={13} />
              </button>
            </div>
          </div>
          <p className={styles.footer}>Connected to FinProms Rulebook v2.4 · Braze · Figma</p>
        </div>

        {/* Recent work tiles — empty state only */}
        {isEmpty && (
          <div className={styles.tilesWrap}>
            <p className={styles.tilesLabel}>Recent work</p>
            <div className={styles.tilesGrid}>
              {RECENT_IDS.map((id) => {
                const item = findNavItem(id)
                const section = findNavSection(id)
                if (!item || !section) return null
                const Icon = SECTION_ICONS[section.icon]
                const color = STATUS_COLORS[item.status]
                return (
                  <button
                    key={id}
                    className={styles.tile}
                    onClick={() => navigate(itemToRoute(id))}
                  >
                    <div className={styles.tileIcon}>
                      {Icon && <Icon size={14} />}
                    </div>
                    <div className={styles.tileBody}>
                      <span className={styles.tileTitle}>{item.label}</span>
                      <span className={styles.tileMeta}>
                        <span className={styles.tileDot} style={{ background: color }} />
                        {section.label} · {item.meta}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
