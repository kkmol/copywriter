import { useState } from 'react'
import { X, Shield, Search, Bookmark, Mail } from 'lucide-react'
import type { Annotation } from '@/types/api'
import styles from './IssuePanel.module.css'

interface Props {
  annotation: Annotation
  onClose: () => void
  onAccept: (annotationId: string, rewrite: string) => void
}

const TYPE_LABEL: Record<string, string> = {
  fca:         'Regulatory',
  brand:       'Brand ToV',
  team:        'Team Style',
  writer:      'Writer Style',
  readability: 'Readability',
}

const SEVERITY_COLOR: Record<string, string> = {
  high:       '#B0463C',  // critical — red
  medium:     '#C28A3D',  // important — amber
  low:        '#7B68C8',  // good practice — soft purple
  conversion: '#3A7FBF',  // better conversion — blue
  optional:   '#9A9A9A',  // optional — grey
}

const SOURCE_ICON: Record<string, React.ReactNode> = {
  rule:   <Shield size={11} />,
  web:    <Search size={11} />,
  brand:  <Bookmark size={11} />,
  email:  <Mail size={11} />,
}

export function IssuePanel({ annotation, onClose, onAccept }: Props) {
  const [selectedRewrite, setSelectedRewrite] = useState<number | null>(null)
  const color     = SEVERITY_COLOR[annotation.severity] ?? SEVERITY_COLOR.medium
  const typeLabel = TYPE_LABEL[annotation.rule_type] ?? annotation.rule_type
  const title     = annotation.title ?? annotation.explanation

  function handleAccept() {
    if (selectedRewrite === null) return
    onAccept(annotation.id, annotation.rewrites[selectedRewrite])
    setSelectedRewrite(null)
  }

  return (
    <div
      className={styles.panel}
      style={{ borderTopColor: color }}
      data-testid="issue-panel"
    >
      {/* ── Header ── */}
      <div className={styles.header}>
        <div className={styles.meta}>
          <span
            className={styles.badge}
            style={{ color, background: `${color}14` }}
          >
            {typeLabel} · {annotation.rule_id}
          </span>
          <span className={styles.title}>{title}</span>
          {annotation.title && (
            <span className={styles.explanation}>{annotation.explanation}</span>
          )}
        </div>
        <button
          className={styles.close}
          onClick={onClose}
          aria-label="Close"
          data-testid="close-issue-panel"
        >
          <X size={14} />
        </button>
      </div>

      {/* ── Body: rewrites + sources ── */}
      <div className={styles.body}>
        {/* Left: rewrites */}
        <div className={styles.rewrites}>
          <div className={styles.sectionLabel}>Suggested rewrites</div>
          <div className={styles.rewriteList}>
            {annotation.rewrites.map((rewrite, i) => (
              <button
                key={i}
                className={`${styles.rewrite} ${selectedRewrite === i ? styles.rewriteSelected : ''}`}
                style={
                  selectedRewrite === i
                    ? { borderColor: color, background: `${color}0d` }
                    : {}
                }
                onClick={() => setSelectedRewrite(i)}
                data-testid={`rewrite-option-${i}`}
              >
                <span
                  className={styles.rewriteIndex}
                  style={{ color: selectedRewrite === i ? color : undefined }}
                >
                  OPT {i + 1}
                </span>
                {rewrite}
              </button>
            ))}
          </div>

          <div className={styles.actions}>
            <button className={styles.dismiss} onClick={onClose}>
              Dismiss
            </button>
            <button
              className={styles.accept}
              style={selectedRewrite !== null ? { background: color, cursor: 'pointer' } : {}}
              disabled={selectedRewrite === null}
              onClick={handleAccept}
              data-testid="accept-fix"
            >
              Accept fix
            </button>
          </div>
        </div>

        {/* Right: sources */}
        {annotation.sources && annotation.sources.length > 0 && (
          <div className={styles.sources}>
            <div className={styles.sectionLabel}>Sources</div>
            {annotation.sources.map((src, i) => (
              <div key={i} className={styles.sourceCard}>
                <span className={styles.sourceIcon} style={{ color }}>
                  {SOURCE_ICON[src.type] ?? SOURCE_ICON.rule}
                </span>
                <span className={styles.sourceLabel}>{src.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
