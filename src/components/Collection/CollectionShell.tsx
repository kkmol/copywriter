import { useMemo, type ReactNode } from 'react'
import { LayoutTemplate, Layers, GitBranch, Sparkles } from 'lucide-react'
import type { Collection, CollectionType } from '@/types/api'
import { CollectionChatPanel } from './CollectionChatPanel'
import styles from './CollectionShell.module.css'

const TYPE_META: Record<CollectionType, { label: string; Icon: React.FC<{ size?: number }> }> = {
  campaign:  { label: 'Campaign',  Icon: LayoutTemplate },
  servicing: { label: 'Batch',     Icon: Layers },
  oneoff:    { label: 'Variants',  Icon: GitBranch },
}

export interface StatItem {
  value: string
  label: string
}

export interface ActionItem {
  label: string
  icon?: ReactNode
  onClick: () => void
  primary?: boolean
}

interface Props {
  collection: Collection
  type: CollectionType
  stats?: StatItem[]
  actions?: ActionItem[]
  chatOpen: boolean
  onChatToggle: () => void
  children: ReactNode
}

export function CollectionShell({
  collection, type, stats, actions, chatOpen, onChatToggle, children,
}: Props) {
  const meta = TYPE_META[type] || TYPE_META.campaign

  const hasHistory = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(`hl_chat_v1_${collection.id}`) || '[]').length > 0
    } catch { return false }
  }, [collection.id, chatOpen])

  return (
    <div className={styles.shell}>
      {/* ── Collection header ── */}
      <div className={styles.header}>
        <div className={styles.headerTop}>
          {/* Left: type badge + title + goal */}
          <div className={styles.titleGroup}>
            <span className={styles.typeBadge}>
              <meta.Icon size={10} />
              {meta.label}
            </span>
            <h1 className={styles.title}>{collection.name}</h1>
            {collection.goal && (
              <p className={styles.goal}>{collection.goal}</p>
            )}
          </div>

          {/* Right: Ask AI + extra actions */}
          <div className={styles.headerActions}>
            <button
              className={`${styles.askAiBtn} ${chatOpen ? styles.askAiBtnActive : ''}`}
              onClick={onChatToggle}
            >
              <Sparkles size={13} />
              {chatOpen ? 'Close AI' : 'Ask AI'}
              {!chatOpen && hasHistory && <span className={styles.historyDot} />}
            </button>
            {actions?.map((a, i) => (
              <button
                key={i}
                className={`${styles.actionBtn} ${a.primary ? styles.actionBtnPrimary : ''}`}
                onClick={a.onClick}
              >
                {a.icon}
                {a.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stats row */}
        {stats && stats.length > 0 && (
          <div className={styles.statsRow}>
            {stats.map((s, i) => (
              <span key={i} className={styles.statItem}>
                {i > 0 && <span className={styles.statDivider} />}
                <span className={styles.statValue}>{s.value}</span>{' '}{s.label}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ── Body: content + optional chat ── */}
      <div className={styles.body}>
        <div className={styles.content}>{children}</div>
        {chatOpen && (
          <CollectionChatPanel
            collection={collection}
            collectionType={type}
            onClose={onChatToggle}
          />
        )}
      </div>
    </div>
  )
}
