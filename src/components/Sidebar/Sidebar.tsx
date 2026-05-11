import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Plus, PanelLeftClose, PanelLeftOpen, ChevronDown, ChevronRight, Users, User } from 'lucide-react'
import * as LucideIcons from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import { NAV_SCOPES, STATUS_COLORS, itemToRoute, routeToActiveId } from '@/lib/nav'
import type { NavSection as NavSectionType, NavItem as NavItemType, NavScope } from '@/lib/nav'
import { useUIStore } from '@/stores/uiStore'
import styles from './Sidebar.module.css'

type IconComponent = React.FC<LucideProps>

function DynamicIcon({ name, size = 14 }: { name: string; size?: number }) {
  const pascal = name
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('')
  const Icon = (LucideIcons as unknown as Record<string, IconComponent>)[pascal]
  return Icon ? <Icon size={size} /> : null
}

function NavItemRow({ item, isActive, onSelect }: { item: NavItemType; isActive: boolean; onSelect: (id: string) => void }) {
  const color = STATUS_COLORS[item.status]

  return (
    <button
      className={`${styles.navItem} ${isActive ? styles.navItemActive : ''}`}
      onClick={() => onSelect(item.id)}
    >
      <span className={styles.statusDot} style={{ background: color }} />
      <span className={styles.navItemLabel}>{item.label}</span>
      <span className={styles.navItemMeta}>{item.meta}</span>
    </button>
  )
}

function NavSectionBlock({
  section,
  activeId,
  onSelect,
}: {
  section: NavSectionType
  activeId: string | null
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(true)
  const [hovering, setHovering] = useState(false)

  return (
    <div className={styles.section}>
      <div
        className={styles.sectionHeader}
        onMouseEnter={() => setHovering(true)}
        onMouseLeave={() => setHovering(false)}
      >
        <button className={styles.sectionToggle} onClick={() => setOpen((o) => !o)}>
          {open ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
          <span className={styles.sectionLabel}>{section.label}</span>
        </button>
        {hovering && (
          <button className={styles.sectionAdd} title={`New ${section.label.toLowerCase()}`}>
            <Plus size={12} />
          </button>
        )}
      </div>
      {open && (
        <div>
          {section.items.map((item) => (
            <NavItemRow key={item.id} item={item} isActive={activeId === item.id} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  )
}

function ScopeBlock({
  scope,
  activeId,
  onSelect,
}: {
  scope: NavScope
  activeId: string | null
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(true)
  const isTeam = scope.key === 'team'

  return (
    <div className={styles.scope}>
      <button className={styles.scopeHeader} onClick={() => setOpen((o) => !o)}>
        <span className={`${styles.scopeIcon} ${isTeam ? styles.scopeIconTeam : ''}`}>
          {isTeam ? <Users size={9} /> : <User size={9} />}
        </span>
        <span className={`${styles.scopeLabel} ${isTeam ? styles.scopeLabelTeam : ''}`}>
          {scope.label}
        </span>
        {open ? (
          <ChevronDown size={11} className={styles.scopeChevron} />
        ) : (
          <ChevronRight size={11} className={styles.scopeChevron} />
        )}
      </button>
      {open && (
        <div className={styles.scopeContent}>
          {scope.sections.map((section) => (
            <NavSectionBlock key={section.id} section={section} activeId={activeId} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  )
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const setShowSettings = useUIStore((s) => s.setShowSettings)
  const activeId = routeToActiveId(pathname)

  function handleSelect(id: string) {
    navigate(itemToRoute(id))
  }

  return (
    <aside className={`${styles.sidebar} ${collapsed ? styles.collapsed : ''}`}>
      {/* Header */}
      <div className={styles.header}>
        {!collapsed ? (
          <button className={styles.newBtn} onClick={() => navigate('/')}>
            <Plus size={12} />
            New
          </button>
        ) : (
          <button className={styles.newBtnCollapsed} onClick={() => navigate('/')} title="New content">
            <Plus size={16} />
          </button>
        )}
        <button
          className={styles.collapseBtn}
          onClick={() => setCollapsed((c) => !c)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen size={13} /> : <PanelLeftClose size={13} />}
        </button>
      </div>

      {/* Nav */}
      {!collapsed ? (
        <div className={styles.nav}>
          <ScopeBlock
            scope={NAV_SCOPES[0]}
            activeId={activeId}
            onSelect={handleSelect}
          />
          <div className={styles.divider} />
          <ScopeBlock
            scope={NAV_SCOPES[1]}
            activeId={activeId}
            onSelect={handleSelect}
          />
        </div>
      ) : (
        <div className={styles.collapsedNav}>
          {NAV_SCOPES.flatMap((s) => s.sections).map((section) => {
            const hasActive = section.items.some((i) => i.id === activeId)
            return (
              <button
                key={section.id}
                className={`${styles.collapsedIcon} ${hasActive ? styles.collapsedIconActive : ''}`}
                onClick={() => section.items[0] && handleSelect(section.items[0].id)}
                title={section.label}
              >
                <DynamicIcon name={section.icon} size={15} />
              </button>
            )
          })}
        </div>
      )}

      {/* User footer */}
      <div className={`${styles.footer} ${collapsed ? styles.footerCollapsed : ''}`}>
        <button
          className={styles.footerAvatar}
          onClick={() => setShowSettings(true)}
          title="Settings"
        >
          SK
        </button>
        {!collapsed && (
          <div className={styles.footerUser}>
            <div className={styles.footerName}>Sarah K.</div>
            <div className={styles.footerTitle}>Senior copywriter</div>
          </div>
        )}
      </div>
    </aside>
  )
}
