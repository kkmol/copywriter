import { useNavigate, useLocation } from 'react-router-dom'
import { ChevronRight, Send } from 'lucide-react'
import { useUIStore } from '@/stores/uiStore'
import { routeToActiveId, findNavItem, findNavSection } from '@/lib/nav'
import styles from './TopBar.module.css'

function useBreadcrumb() {
  const { pathname } = useLocation()
  const activeId = routeToActiveId(pathname)
  if (!activeId) return null
  const item = findNavItem(activeId)
  const section = findNavSection(activeId)
  if (!item) return null
  return { crumb: section?.label ?? '', label: item.label }
}

export function TopBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const role = useUIStore((s) => s.role)
  const setShowSettings = useUIStore((s) => s.setShowSettings)
  const breadcrumb = useBreadcrumb()
  const isEditorMode = pathname.startsWith('/editor/')

  return (
    <header className={styles.bar}>
      <button className={styles.logo} onClick={() => navigate('/')}>
        <img src="/assets/logo-mark.svg" width={18} height={18} alt="" />
        <span className={styles.logoText}>copywriter</span>
      </button>

      {breadcrumb && (
        <nav className={styles.breadcrumb}>
          <span className={styles.crumbParent}>{breadcrumb.crumb}</span>
          <ChevronRight size={11} className={styles.chevron} />
          <span className={styles.crumbLabel}>{breadcrumb.label}</span>
        </nav>
      )}

      <div className={styles.right}>
        {isEditorMode && role !== 'viewer' && (
          <button className={styles.publish}>
            <Send size={11} />
            Publish
          </button>
        )}
        <button
          className={styles.avatar}
          onClick={() => setShowSettings(true)}
          aria-label="Open settings"
        >
          SK
        </button>
      </div>
    </header>
  )
}
