import { useLocation } from 'react-router-dom'
import { ShieldCheck, BookOpen, Search, Figma, Terminal } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'
import { useEditorStore } from '@/stores/editorStore'
import { ROLE_META } from '@/lib/roles'
import styles from './StatusBar.module.css'

export function StatusBar() {
  const { pathname } = useLocation()
  const role = useUIStore((s) => s.role)
  const fcaVisible = useUIStore((s) => s.fcaVisible)
  const styleVisible = useUIStore((s) => s.styleVisible)
  const toggleFca = useUIStore((s) => s.toggleFca)
  const toggleStyle = useUIStore((s) => s.toggleStyle)
  const annotations = useEditorStore((s) => s.annotations)
  const resolvedIds = useEditorStore((s) => s.resolvedIds)

  const isEditorMode = pathname.startsWith('/editor/')
  const canReview = isEditorMode && role !== 'viewer'
  const roleMeta = ROLE_META[role]

  const fcaCount = annotations.filter(
    (a) => a.rule_type === 'fca' && !resolvedIds.has(a.id)
  ).length

  return (
    <div className={styles.bar}>
      {/* Left — connection status */}
      <div className={styles.connections}>
        <span className={styles.conn}>
          <span className={styles.dot} />
          Braze
        </span>
        <span className={styles.conn}>
          <span className={styles.dot} />
          Rulebook v2.4
        </span>
        <span className={styles.saved}>· Saved</span>
      </div>

      {/* Centre — review toggles */}
      {canReview && (
        <div className={styles.centre}>
          <button
            className={`${styles.toggle} ${fcaVisible ? styles.toggleFca : ''}`}
            onClick={toggleFca}
          >
            <ShieldCheck size={11} />
            Regulatory
            {fcaVisible && fcaCount > 0 && (
              <span className={styles.badge}>{fcaCount}</span>
            )}
          </button>
          <button
            className={`${styles.toggle} ${styleVisible ? styles.toggleStyle : ''}`}
            onClick={toggleStyle}
          >
            <BookOpen size={11} />
            Style
          </button>
          <div className={styles.separator} />
          <button className={styles.tool} title="Web search">
            <Search size={11} />
            <span>Web search</span>
          </button>
          <button className={styles.tool} title="Figma">
            <Figma size={11} />
            <span>Figma</span>
          </button>
        </div>
      )}

      {/* Right — role + ⌘K */}
      <div className={styles.right}>
        <span className={styles.roleLabel} style={{ color: roleMeta.color }}>
          {roleMeta.label}
        </span>
        <button className={styles.cmdK}>
          <Terminal size={10} />
          <kbd>⌘K</kbd>
        </button>
      </div>
    </div>
  )
}
