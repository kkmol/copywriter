import { useState, useEffect } from 'react'
import { CheckCircle, RefreshCw } from 'lucide-react'
import type { Annotation } from '@/types/api'
import styles from './ReviewSidebar.module.css'

interface Props {
  annotations: Annotation[]
  activeId: string | null
  onSelect: (id: string) => void
  onAccept: (id: string, rewrite: string) => void
  onDismiss: (id: string) => void
}

const TIER_ORDER = ['fca', 'brand', 'team', 'writer']

const TIER_LABEL: Record<string, string> = {
  fca:    'Regulatory',
  brand:  'Brand ToV',
  team:   'Team Style',
  writer: 'Writer Style',
}

const SEV_COLOR: Record<string, string> = {
  high:       'var(--sev-critical)',
  medium:     'var(--sev-important)',
  low:        'var(--sev-practice)',
  conversion: 'var(--sev-conversion)',
  optional:   'var(--sev-optional)',
}

const REWRITE_LABELS: Record<string, string[]> = {
  fca:    ['Safe',     'Direct',   'Minimal change'],
  brand:  ['Creative', 'Precise',  'Concise'],
  team:   ['On-brand', 'Precise',  'Concise'],
  writer: ['Bold',     'Balanced', 'Safe'],
}
const DEFAULT_LABELS = ['Creative', 'Precise', 'Concise']

export function ReviewSidebar({ annotations, activeId, onSelect, onAccept, onDismiss }: Props) {
  const [expandedId, setExpandedId]   = useState<string | null>(null)
  const [selected, setSelected]       = useState<Record<string, number>>({})

  useEffect(() => {
    if (activeId) setExpandedId(activeId)
  }, [activeId])

  function toggle(id: string) {
    const next = expandedId === id ? null : id
    setExpandedId(next)
    if (next) onSelect(next)
  }

  function handleAccept(ann: Annotation) {
    const idx = selected[ann.id] ?? 0
    onAccept(ann.id, ann.rewrites[idx])
    setExpandedId(null)
  }

  const grouped = TIER_ORDER
    .map(tier => ({ tier, items: annotations.filter(a => a.rule_type === tier) }))
    .filter(g => g.items.length > 0)

  return (
    <div className={styles.sidebar}>
      <div className={styles.header}>
        <span className={styles.title}>Review</span>
        <span className={styles.count}>{annotations.length} issue{annotations.length !== 1 ? 's' : ''}</span>
      </div>

      <div className={styles.scroll}>
        {grouped.map(({ tier, items }) => (
          <div key={tier} className={styles.group}>
            <div className={styles.groupHeader}>
              <span className={styles.groupDot} style={{ background: SEV_COLOR[items[0].severity] }} />
              <span className={styles.groupLabel}>{TIER_LABEL[tier] ?? tier}</span>
              <span className={styles.groupCount}>{items.length}</span>
            </div>

            {items.map(ann => {
              const isExpanded = expandedId === ann.id
              const color      = SEV_COLOR[ann.severity] ?? SEV_COLOR.medium
              const labels     = REWRITE_LABELS[ann.rule_type] ?? DEFAULT_LABELS
              const selIdx     = selected[ann.id] ?? null

              return (
                <div
                  key={ann.id}
                  className={`${styles.card} ${isExpanded ? styles.cardOpen : ''}`}
                  style={{ borderLeftColor: color }}
                >
                  <button className={styles.cardHead} onClick={() => toggle(ann.id)}>
                    <span className={styles.cardTitle}>{ann.title ?? ann.rule_id}</span>
                    <span className={styles.cardAnchor}>
                      "{ann.anchor_text.length > 52 ? ann.anchor_text.slice(0, 52) + '…' : ann.anchor_text}"
                    </span>
                  </button>

                  {isExpanded && (
                    <div className={styles.cardBody} data-testid="issue-panel">
                      {ann.explanation && (
                        <p className={styles.explanation}>{ann.explanation}</p>
                      )}

                      <div className={styles.rewrites}>
                        {ann.rewrites.map((text, i) => (
                          <button
                            key={i}
                            className={`${styles.rewrite} ${selIdx === i ? styles.rewriteActive : ''}`}
                            style={selIdx === i ? { borderColor: color, background: `${color}12` } : {}}
                            onClick={() => setSelected(prev => ({ ...prev, [ann.id]: i }))}
                            data-testid={`rewrite-option-${i}`}
                          >
                            <span
                              className={styles.rewriteLabel}
                              style={selIdx === i ? { color } : {}}
                            >
                              {labels[i] ?? `Option ${i + 1}`}
                            </span>
                            <span className={styles.rewriteText}>{text}</span>
                          </button>
                        ))}
                      </div>

                      <div className={styles.rewriteFooter}>
                        <button className={styles.regenerate} title="Generate new options">
                          <RefreshCw size={10} />
                          New options
                        </button>
                      </div>

                      <div className={styles.actions}>
                        <button
                          className={styles.dismiss}
                          onClick={() => { onDismiss(ann.id); setExpandedId(null) }}
                        >
                          Dismiss
                        </button>
                        <button
                          className={styles.accept}
                          style={selIdx !== null ? { background: color } : {}}
                          disabled={selIdx === null}
                          onClick={() => handleAccept(ann)}
                          data-testid="accept-fix"
                        >
                          <CheckCircle size={11} />
                          Accept
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
