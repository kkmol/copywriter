import { useEffect, useRef, useState } from 'react'
import { ArrowUp, Sparkles, X } from 'lucide-react'
import styles from './SelectionPopover.module.css'

export interface SelectionRect {
  top: number
  bottom: number
  left: number
  right: number
}

export interface RewriteOption {
  style: string
  description: string
  content: string
}

export type PopoverPhase = 'input' | 'loading' | 'results'

interface Props {
  rect: SelectionRect
  phase: PopoverPhase
  selectedText: string
  rewrites?: RewriteOption[]
  onSubmit: (instruction: string) => void
  onUse: (content: string) => void
  onDismiss: () => void
}

const SKELETON_STYLES = ['Direct', 'Warm', 'Bold']

export function SelectionPopover({
  rect,
  phase,
  selectedText,
  rewrites,
  onSubmit,
  onUse,
  onDismiss,
}: Props) {
  const [value, setValue] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (phase === 'input') inputRef.current?.focus()
  }, [phase])

  useEffect(() => {
    function onMouseDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onDismiss()
      }
    }
    document.addEventListener('mousedown', onMouseDown)
    return () => document.removeEventListener('mousedown', onMouseDown)
  }, [onDismiss])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onDismiss()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onDismiss])

  // Expanded height during loading/results — position above or below
  const isExpanded = phase !== 'input'
  const approxH = phase === 'input' ? 44 : 260
  const gap = 8
  const viewH = window.innerHeight
  const top = rect.bottom + approxH + gap > viewH - 16
    ? rect.top - approxH - gap
    : rect.bottom + gap
  const left = Math.min(Math.max(rect.left, 12), window.innerWidth - 460)

  function handleSubmit() {
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
  }

  const preview = selectedText.length > 42
    ? selectedText.slice(0, 42).trimEnd() + '…'
    : selectedText

  return (
    <div
      ref={wrapRef}
      className={`${styles.popover} ${isExpanded ? styles.expanded : ''}`}
      style={{ top, left }}
    >
      {/* ── Input phase ───────────────────────────────────── */}
      {phase === 'input' && (
        <div className={styles.inputRow}>
          <Sparkles size={13} className={styles.sparkle} />
          <input
            ref={inputRef}
            className={styles.input}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSubmit() } }}
            placeholder="Reword, make more formal, add risk warning…"
          />
          <button
            className={`${styles.send} ${value.trim() ? styles.sendActive : ''}`}
            onClick={handleSubmit}
            disabled={!value.trim()}
          >
            <ArrowUp size={12} />
          </button>
        </div>
      )}

      {/* ── Loading phase ─────────────────────────────────── */}
      {phase === 'loading' && (
        <div className={styles.expandedPanel}>
          <div className={styles.panelHeader}>
            <Sparkles size={12} className={styles.sparkle} />
            <span className={styles.panelTitle}>Writing 3 options…</span>
            <span className={styles.panelPreview}>{preview}</span>
          </div>
          <div className={styles.optionList}>
            {SKELETON_STYLES.map((label, i) => (
              <div
                key={label}
                className={styles.skeletonRow}
                style={{ animationDelay: `${i * 100}ms` }}
              >
                <div className={styles.skeletonLabel}>{label}</div>
                <div className={styles.skeletonBars}>
                  <div className={styles.skeletonBar} style={{ width: '92%' }} />
                  <div className={styles.skeletonBar} style={{ width: `${68 + i * 8}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Results phase ─────────────────────────────────── */}
      {phase === 'results' && rewrites && (
        <div className={styles.expandedPanel}>
          <div className={styles.panelHeader}>
            <Sparkles size={12} className={styles.sparkle} />
            <span className={styles.panelTitle}>3 rewrites</span>
            <span className={styles.panelPreview}>{preview}</span>
            <button className={styles.dismiss} onClick={onDismiss}>
              <X size={12} />
            </button>
          </div>
          <div className={styles.optionList}>
            {rewrites.map((r, i) => (
              <div
                key={r.style}
                className={styles.resultRow}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <div className={styles.resultMeta}>
                  <span className={styles.resultStyle}>{r.style}</span>
                  <span className={styles.resultDesc}>{r.description}</span>
                  <button className={styles.useBtn} onClick={() => onUse(r.content)}>
                    Use
                  </button>
                </div>
                <p className={styles.resultContent}>{r.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
